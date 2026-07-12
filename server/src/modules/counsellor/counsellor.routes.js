import { Router } from 'express';
import prisma from '../../config/db.js';
import { authenticate, authorize } from '../../middlewares/auth.js';

const router = Router();

// ─── GET /api/v1/counsellor/students ────────────────────────
// All students with their counsellor info (for counsellors to see who's taken/available)
router.get('/students', authenticate, authorize('TEACHER'), async (req, res, next) => {
  try {
    if (!req.user.teacherProfile?.isCounsellor) {
      return res.status(403).json({ success: false, message: 'You are not registered as a counsellor.' });
    }

    const students = await prisma.student.findMany({
      where: { deletedAt: null },
      include: {
        counsellorAssignment: {
          include: {
            teacher: { select: { id: true, name: true } }
          }
        },
        department: true,
      },
      orderBy: [{ section: 'asc' }, { usn: 'asc' }],
    });

    const formatted = students.map(s => ({
      id: s.id,
      name: s.name,
      usn: s.usn,
      section: s.section,
      department: s.department?.code || 'N/A',
      counsellor: s.counsellorAssignment ? {
        teacherId: s.counsellorAssignment.teacherId,
        teacherName: s.counsellorAssignment.teacher.name,
      } : null,
      isAssignedToMe: s.counsellorAssignment?.teacherId === req.user.teacherProfile.id,
    }));

    return res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/counsellor/assign ────────────────────────
// Counsellor selects students
router.post('/assign', authenticate, authorize('TEACHER'), async (req, res, next) => {
  try {
    if (!req.user.teacherProfile?.isCounsellor) {
      return res.status(403).json({ success: false, message: 'You are not registered as a counsellor.' });
    }

    const { studentIds } = req.body;
    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ success: false, message: 'studentIds array is required.' });
    }

    const teacherId = req.user.teacherProfile.id;

    // Check which students are already assigned to another counsellor
    const alreadyAssigned = await prisma.counsellorAssignment.findMany({
      where: {
        studentId: { in: studentIds },
        teacherId: { not: teacherId },
      }
    });

    if (alreadyAssigned.length > 0) {
      return res.status(400).json({
        success: false,
        message: `${alreadyAssigned.length} student(s) are already assigned to another counsellor.`,
      });
    }

    // Create assignments (upsert to handle re-assignments by same teacher)
    const results = [];
    for (const studentId of studentIds) {
      const assignment = await prisma.counsellorAssignment.upsert({
        where: { studentId },
        create: { teacherId, studentId },
        update: { teacherId },
      });
      results.push(assignment);
    }

    return res.status(200).json({
      success: true,
      message: `${results.length} student(s) assigned successfully.`,
      data: results,
    });
  } catch (error) {
    next(error);
  }
});

// ─── DELETE /api/v1/counsellor/unassign/:studentId ──────────
router.delete('/unassign/:studentId', authenticate, authorize('TEACHER'), async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const teacherId = req.user.teacherProfile.id;

    await prisma.counsellorAssignment.deleteMany({
      where: { studentId, teacherId }
    });

    return res.status(200).json({ success: true, message: 'Student unassigned.' });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/counsellor/my-students ─────────────────────
router.get('/my-students', authenticate, authorize('TEACHER'), async (req, res, next) => {
  try {
    const teacherId = req.user.teacherProfile.id;

    const assignments = await prisma.counsellorAssignment.findMany({
      where: { teacherId },
      include: {
        student: {
          include: { department: true }
        }
      },
      orderBy: { student: { usn: 'asc' } },
    });

    return res.status(200).json({
      success: true,
      data: assignments.map(a => ({
        id: a.student.id,
        name: a.student.name,
        usn: a.student.usn,
        section: a.student.section,
        phone: a.student.phone,
        department: a.student.department?.code || 'N/A',
        assignedAt: a.assignedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
