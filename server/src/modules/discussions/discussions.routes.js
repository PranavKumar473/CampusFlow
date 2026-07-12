import { Router } from 'express';
import prisma from '../../config/db.js';
import { authenticate, authorize } from '../../middlewares/auth.js';

const router = Router();

// Helper to extract sender name from user profile
function getSenderInfo(sender) {
  let name = 'Unknown User';
  let avatar = '';

  if (sender.role === 'ADMIN') {
    name = sender.adminProfile?.name || 'Administrator';
    avatar = sender.adminProfile?.profilePhoto || '';
  } else if (sender.role === 'TEACHER') {
    name = sender.teacherProfile?.name || 'Faculty';
    avatar = sender.teacherProfile?.profilePhoto || '';
  } else if (sender.role === 'STUDENT') {
    name = sender.studentProfile?.name || 'Student';
    avatar = sender.studentProfile?.profilePhoto || '';
  }

  return { name, avatar };
}

const senderSelect = {
  id: true,
  email: true,
  role: true,
  adminProfile: { select: { name: true, profilePhoto: true } },
  teacherProfile: { select: { name: true, profilePhoto: true } },
  studentProfile: { select: { name: true, profilePhoto: true } },
};

// ─── POST /api/v1/discussions ───────────────────────────────
// Access: ALL authenticated users (Students, Teachers, Admins)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name, description, departmentId, courseId, groupType, memberIds } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Group name is required.' });

    const group = await prisma.discussionGroup.create({
      data: {
        name,
        description,
        groupType: groupType || 'CUSTOM',
        departmentId: departmentId || null,
        courseId: courseId || null,
        createdById: req.user.id,
      }
    });

    // Add creator as a member
    await prisma.groupMember.create({
      data: { groupId: group.id, userId: req.user.id }
    });

    // Add additional members if provided
    if (memberIds && Array.isArray(memberIds) && memberIds.length > 0) {
      const uniqueIds = [...new Set(memberIds.filter(id => id !== req.user.id))];
      if (uniqueIds.length > 0) {
        await prisma.groupMember.createMany({
          data: uniqueIds.map(userId => ({ groupId: group.id, userId })),
          skipDuplicates: true,
        });
      }
    }

    const fullGroup = await prisma.discussionGroup.findUnique({
      where: { id: group.id },
      include: { department: true, course: true, members: { include: { user: { select: { id: true, email: true, role: true } } } } }
    });

    return res.status(201).json({
      success: true,
      message: 'Discussion group created successfully.',
      data: fullGroup
    });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/discussions/:groupId/members ──────────────
// Add members to an existing group
router.post('/:groupId/members', authenticate, async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { memberIds } = req.body;

    const group = await prisma.discussionGroup.findUnique({ where: { id: groupId } });
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });

    if (!memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
      return res.status(400).json({ success: false, message: 'memberIds array is required.' });
    }

    await prisma.groupMember.createMany({
      data: memberIds.map(userId => ({ groupId, userId })),
      skipDuplicates: true,
    });

    return res.status(200).json({ success: true, message: 'Members added successfully.' });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/discussions/members-pool ───────────────────
// Get all users available to add to discussion groups
router.get('/members-pool', authenticate, async (req, res, next) => {
  try {
    const { section, subjectId } = req.query;

    let where = { deletedAt: null, role: { in: ['STUDENT', 'TEACHER'] } };

    // If filtering by section
    if (section) {
      const students = await prisma.student.findMany({
        where: { section, deletedAt: null },
        include: { user: { select: { id: true, email: true, role: true } } }
      });
      const teachers = await prisma.teacher.findMany({
        where: { deletedAt: null },
        include: { user: { select: { id: true, email: true, role: true } } }
      });

      return res.status(200).json({
        success: true,
        data: {
          students: students.map(s => ({ userId: s.user.id, name: s.name, usn: s.usn, section: s.section, role: 'STUDENT' })),
          teachers: teachers.map(t => ({ userId: t.user.id, name: t.name, role: 'TEACHER' })),
        }
      });
    }

    // If filtering by elective subject
    if (subjectId) {
      const enrollments = await prisma.electiveEnrollment.findMany({
        where: { subjectId },
        include: { student: { include: { user: { select: { id: true, email: true, role: true } } } } }
      });

      return res.status(200).json({
        success: true,
        data: {
          students: enrollments.map(e => ({ userId: e.student.user.id, name: e.student.name, usn: e.student.usn, section: e.student.section, role: 'STUDENT' })),
          teachers: [],
        }
      });
    }

    // Default: return all students and teachers
    const students = await prisma.student.findMany({
      where: { deletedAt: null },
      include: { user: { select: { id: true, email: true, role: true } } }
    });
    const teachers = await prisma.teacher.findMany({
      where: { deletedAt: null },
      include: { user: { select: { id: true, email: true, role: true } } }
    });

    return res.status(200).json({
      success: true,
      data: {
        students: students.map(s => ({ userId: s.user.id, name: s.name, usn: s.usn, section: s.section, role: 'STUDENT' })),
        teachers: teachers.map(t => ({ userId: t.user.id, name: t.name, role: 'TEACHER' })),
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/discussions ────────────────────────────────
router.get('/', authenticate, async (req, res, next) => {
  try {
    const role = req.user.role;
    let groups = [];

    if (role === 'ADMIN') {
      groups = await prisma.discussionGroup.findMany({
        include: { department: true, course: true, members: true },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      // For students and teachers, show groups where they are a member OR groups in their department
      const memberGroups = await prisma.groupMember.findMany({
        where: { userId: req.user.id },
        select: { groupId: true }
      });
      const memberGroupIds = memberGroups.map(g => g.groupId);

      let deptId = null;
      if (role === 'TEACHER') deptId = req.user.teacherProfile?.departmentId;
      if (role === 'STUDENT') deptId = req.user.studentProfile?.departmentId;

      groups = await prisma.discussionGroup.findMany({
        where: {
          OR: [
            { id: { in: memberGroupIds } },
            { departmentId: deptId },
            { createdById: req.user.id },
          ].filter(Boolean)
        },
        include: { department: true, course: true, members: true },
        orderBy: { createdAt: 'desc' }
      });
    }

    return res.status(200).json({ success: true, data: groups });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/discussions/:id/messages ───────────────────
router.get('/:id/messages', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const group = await prisma.discussionGroup.findUnique({ where: { id } });
    if (!group) return res.status(404).json({ success: false, message: 'Discussion group not found.' });

    const messages = await prisma.discussionMessage.findMany({
      where: { groupId: id },
      include: {
        sender: { select: senderSelect },
        deletions: { where: { userId: req.user.id } },
      },
      orderBy: { createdAt: 'asc' }
    });

    // Filter out messages deleted for this user, format the rest
    const formattedMessages = messages
      .filter(msg => msg.deletions.length === 0) // skip "deleted for me"
      .map(msg => {
        const { name: senderName, avatar } = getSenderInfo(msg.sender);

        return {
          id: msg.id,
          content: msg.deletedForEveryone ? 'This message was deleted' : msg.content,
          mediaUrl: msg.deletedForEveryone ? null : msg.mediaUrl,
          mediaType: msg.mediaType,
          isEdited: msg.isEdited,
          isDeleted: msg.deletedForEveryone,
          createdAt: msg.createdAt,
          sender: {
            id: msg.sender.id,
            name: senderName,
            role: msg.sender.role,
            email: msg.sender.email,
            avatar,
          }
        };
      });

    return res.status(200).json({ success: true, data: formattedMessages });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/discussions/:id/messages ──────────────────
router.post('/:id/messages', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, mediaUrl, mediaType } = req.body;

    if ((!content || !content.trim()) && !mediaUrl) {
      return res.status(400).json({ success: false, message: 'Message content or media is required.' });
    }

    const group = await prisma.discussionGroup.findUnique({ where: { id } });
    if (!group) return res.status(404).json({ success: false, message: 'Discussion group not found.' });

    const message = await prisma.discussionMessage.create({
      data: {
        groupId: id,
        senderId: req.user.id,
        content: content?.trim() || '',
        mediaUrl: mediaUrl || null,
        mediaType: mediaType || 'TEXT',
      },
      include: { sender: { select: senderSelect } }
    });

    const { name: senderName, avatar } = getSenderInfo(message.sender);

    return res.status(201).json({
      success: true,
      data: {
        id: message.id,
        content: message.content,
        mediaUrl: message.mediaUrl,
        mediaType: message.mediaType,
        isEdited: false,
        isDeleted: false,
        createdAt: message.createdAt,
        sender: {
          id: message.sender.id,
          name: senderName,
          role: message.sender.role,
          email: message.sender.email,
          avatar,
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── PUT /api/v1/discussions/:groupId/messages/:messageId ───
// Edit a message (only by sender)
router.put('/:groupId/messages/:messageId', authenticate, async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    const message = await prisma.discussionMessage.findUnique({ where: { id: messageId } });
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });
    if (message.senderId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own messages.' });
    }

    const updated = await prisma.discussionMessage.update({
      where: { id: messageId },
      data: { content: content.trim(), isEdited: true }
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

// ─── DELETE /api/v1/discussions/:groupId/messages/:messageId ─
// Delete for everyone (only by sender)
router.delete('/:groupId/messages/:messageId', authenticate, async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const message = await prisma.discussionMessage.findUnique({ where: { id: messageId } });
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });
    if (message.senderId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only delete your own messages.' });
    }

    await prisma.discussionMessage.update({
      where: { id: messageId },
      data: { deletedForEveryone: true, content: '' }
    });

    return res.status(200).json({ success: true, message: 'Message deleted for everyone.' });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/discussions/:groupId/messages/:messageId/delete-for-me ─
router.post('/:groupId/messages/:messageId/delete-for-me', authenticate, async (req, res, next) => {
  try {
    const { messageId } = req.params;

    await prisma.messageDeletion.upsert({
      where: { messageId_userId: { messageId, userId: req.user.id } },
      create: { messageId, userId: req.user.id },
      update: {},
    });

    return res.status(200).json({ success: true, message: 'Message hidden for you.' });
  } catch (error) {
    next(error);
  }
});

export default router;
