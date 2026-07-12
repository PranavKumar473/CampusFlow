import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../../config/db.js';
import { authenticate, authorize } from '../../middlewares/auth.js';

const router = Router();

// @route   GET /api/v1/teachers
router.get('/', authenticate, authorize('ADMIN', 'TEACHER'), async (req, res, next) => {
  try {
    const teachers = await prisma.teacher.findMany({
      where: { deletedAt: null },
      include: {
        department: true,
        user: { select: { email: true } },
        teacherSubjects: { include: { subject: true } }
      },
      orderBy: { name: 'asc' }
    });

    return res.status(200).json({
      success: true,
      data: teachers
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/v1/teachers/:id
// Access:  ADMIN, TEACHER (own profile)
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, personalEmail, isCounsellor, departmentId, profilePhoto, subjectIds } = req.body;

    const teacher = await prisma.teacher.findFirst({ where: { id, deletedAt: null } });
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher profile not found.' });

    const isOwner = req.user.role === 'TEACHER' && req.user.teacherProfile?.id === id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Forbidden: You cannot modify this profile.' });
    }

    const updateData = {};
    if (name !== undefined && isAdmin) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (personalEmail !== undefined) updateData.personalEmail = personalEmail;
    if (isCounsellor !== undefined && isAdmin) updateData.isCounsellor = isCounsellor;
    if (departmentId !== undefined && isAdmin) updateData.departmentId = departmentId;
    if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto;

    const updated = await prisma.teacher.update({
      where: { id },
      data: updateData,
      include: { department: true }
    });

    // Update teacher subjects if provided and user is admin
    if (subjectIds && Array.isArray(subjectIds) && isAdmin) {
      // Clear old and insert new
      await prisma.teacherSubject.deleteMany({ where: { teacherId: id } });
      await prisma.teacherSubject.createMany({
        data: subjectIds.map(sid => ({ teacherId: id, subjectId: sid }))
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Teacher details updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/v1/teachers/:id (Soft Delete)
// Access:  ADMIN
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const teacher = await prisma.teacher.findFirst({ where: { id, deletedAt: null } });
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher profile not found.' });

    await prisma.$transaction([
      prisma.teacher.update({
        where: { id },
        data: { deletedAt: new Date() }
      }),
      prisma.user.update({
        where: { id: teacher.userId },
        data: { deletedAt: new Date(), isBlocked: true }
      })
    ]);

    return res.status(200).json({
      success: true,
      message: 'Teacher profile soft deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
