import { Router } from 'express';
import prisma from '../../config/db.js';
import { authenticate, authorize } from '../../middlewares/auth.js';

const router = Router();

// ─── GET /api/v1/electives ──────────────────────────────────
// List all elective subjects grouped by electiveGroup
router.get('/', authenticate, async (req, res, next) => {
  try {
    const subjects = await prisma.subject.findMany({
      where: { isElective: true },
      include: {
        teacherSubjects: {
          include: {
            teacher: { select: { id: true, name: true } }
          }
        },
        electiveEnrollments: true,
      },
      orderBy: { electiveGroup: 'asc' },
    });

    // Group by electiveGroup
    const grouped = {};
    for (const s of subjects) {
      const group = s.electiveGroup || 'Uncategorized';
      if (!grouped[group]) grouped[group] = [];
      grouped[group].push({
        id: s.id,
        name: s.name,
        code: s.code,
        isUnlocked: s.isUnlocked,
        electiveGroup: s.electiveGroup,
        teacherNames: s.teacherSubjects.map(ts => ts.teacher.name),
        enrollmentCount: s.electiveEnrollments.length,
      });
    }

    return res.status(200).json({ success: true, data: grouped });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/electives/all-subjects ─────────────────────
// List ALL subjects (core + elective) for teacher signup
router.get('/all-subjects', async (req, res, next) => {
  try {
    const subjects = await prisma.subject.findMany({
      orderBy: { name: 'asc' },
    });

    return res.status(200).json({ success: true, data: subjects });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/electives/unlock ──────────────────────────
// Teacher unlocks their subject for enrollment
router.post('/unlock', authenticate, authorize('TEACHER'), async (req, res, next) => {
  try {
    const { subjectId } = req.body;
    if (!subjectId) return res.status(400).json({ success: false, message: 'subjectId is required.' });

    // Verify teacher teaches this subject
    const teacherSubject = await prisma.teacherSubject.findFirst({
      where: { teacherId: req.user.teacherProfile.id, subjectId }
    });

    if (!teacherSubject) {
      return res.status(403).json({ success: false, message: 'You do not teach this subject.' });
    }

    await prisma.subject.update({
      where: { id: subjectId },
      data: { isUnlocked: true }
    });

    return res.status(200).json({ success: true, message: 'Elective subject unlocked for enrollment.' });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/electives/enroll ──────────────────────────
// Student enrolls in an elective
router.post('/enroll', authenticate, authorize('STUDENT'), async (req, res, next) => {
  try {
    const { subjectId } = req.body;
    if (!subjectId) return res.status(400).json({ success: false, message: 'subjectId is required.' });

    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
    if (!subject.isElective) return res.status(400).json({ success: false, message: 'This is not an elective subject.' });
    if (!subject.isUnlocked) return res.status(400).json({ success: false, message: 'This elective is not yet unlocked for enrollment.' });

    const studentId = req.user.studentProfile.id;

    // Check if student already enrolled in another subject from the same elective group
    const existingInGroup = await prisma.electiveEnrollment.findFirst({
      where: {
        studentId,
        subject: { electiveGroup: subject.electiveGroup }
      }
    });

    if (existingInGroup) {
      return res.status(400).json({
        success: false,
        message: `You are already enrolled in an elective from "${subject.electiveGroup}". Drop it first to switch.`
      });
    }

    const enrollment = await prisma.electiveEnrollment.create({
      data: { studentId, subjectId },
      include: { subject: true }
    });

    return res.status(201).json({ success: true, message: 'Enrolled successfully.', data: enrollment });
  } catch (error) {
    next(error);
  }
});

// ─── DELETE /api/v1/electives/drop/:subjectId ───────────────
router.delete('/drop/:subjectId', authenticate, authorize('STUDENT'), async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const studentId = req.user.studentProfile.id;

    await prisma.electiveEnrollment.deleteMany({
      where: { studentId, subjectId }
    });

    return res.status(200).json({ success: true, message: 'Elective dropped.' });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/electives/my-enrollments ───────────────────
router.get('/my-enrollments', authenticate, authorize('STUDENT'), async (req, res, next) => {
  try {
    const studentId = req.user.studentProfile.id;

    const enrollments = await prisma.electiveEnrollment.findMany({
      where: { studentId },
      include: {
        subject: {
          include: {
            teacherSubjects: {
              include: { teacher: { select: { name: true } } }
            }
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      data: enrollments.map(e => ({
        id: e.id,
        subjectId: e.subjectId,
        subjectName: e.subject.name,
        subjectCode: e.subject.code,
        electiveGroup: e.subject.electiveGroup,
        teacherNames: e.subject.teacherSubjects.map(ts => ts.teacher.name),
        enrolledAt: e.enrolledAt,
      }))
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/v1/electives/:subjectId/students ──────────────
// Teacher views enrolled students for a subject
router.get('/:subjectId/students', authenticate, authorize('TEACHER', 'ADMIN'), async (req, res, next) => {
  try {
    const { subjectId } = req.params;

    const enrollments = await prisma.electiveEnrollment.findMany({
      where: { subjectId },
      include: {
        student: { select: { id: true, name: true, usn: true, section: true } }
      },
      orderBy: { student: { usn: 'asc' } },
    });

    return res.status(200).json({
      success: true,
      data: enrollments.map(e => ({
        studentId: e.studentId,
        name: e.student.name,
        usn: e.student.usn,
        section: e.student.section,
        enrolledAt: e.enrolledAt,
      }))
    });
  } catch (error) {
    next(error);
  }
});

export default router;
