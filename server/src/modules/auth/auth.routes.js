import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/db.js';
import { generateAccessToken, generateRefreshToken, sendRefreshTokenCookie, clearRefreshTokenCookie } from '../../utils/token.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { authLimiter } from '../../middlewares/security.js';
import { sendEmail } from '../../utils/email.js';

const router = Router();

// Helper to parse cookies manually
function parseCookies(req) {
  const list = {};
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return list;

  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    list[parts.shift().trim()] = decodeURI(parts.join('='));
  });
  return list;
}

// Helper: get profile for user with includes
async function getUserWithProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId, deletedAt: null },
    include: {
      adminProfile: true,
      teacherProfile: {
        include: {
          department: true,
          teacherSubjects: { include: { subject: true } },
          counsellorStudents: { include: { student: true } },
        }
      },
      studentProfile: {
        include: {
          department: true,
          electiveEnrollments: { include: { subject: true } },
          counsellorAssignment: { include: { teacher: true } },
        }
      },
    }
  });
  return user;
}

function extractProfile(user) {
  if (!user) return null;
  let profile = null;
  if (user.role === 'ADMIN') profile = user.adminProfile;
  if (user.role === 'TEACHER') profile = user.teacherProfile;
  if (user.role === 'STUDENT') profile = user.studentProfile;
  return profile;
}

// Helper: derive section from USN
function deriveSectionFromUSN(usn) {
  const match = usn.match(/(\d+)$/);
  if (!match) return 'A';
  const num = parseInt(match[1], 10);
  return num > 60 ? 'B' : 'A';
}

// ─── POST /api/v1/auth/signup ────────────────────────────────
router.post('/signup', authLimiter, async (req, res, next) => {
  try {
    const { name, email, password, role, usn, isSPC, isCounsellor, subjectIds } = req.body;

    // Validations
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required.' });
    }

    if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role. Must be STUDENT, TEACHER, or ADMIN.' });
    }

    if (role === 'STUDENT' && !usn) {
      return res.status(400).json({ success: false, message: 'USN is required for student registration.' });
    }

    // Check unique email
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    // Check unique USN for students
    if (role === 'STUDENT') {
      const existingStudent = await prisma.student.findUnique({ where: { usn } });
      if (existingStudent) {
        return res.status(400).json({ success: false, message: 'A student with this USN already exists.' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Get default MCA department
    const department = await prisma.department.findFirst({ where: { code: 'MCA' } });

    const newUser = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: { email, passwordHash: hashedPassword, role }
      });

      if (role === 'ADMIN') {
        await tx.admin.create({
          data: { userId: u.id, name }
        });
      } else if (role === 'TEACHER') {
        const teacher = await tx.teacher.create({
          data: {
            userId: u.id,
            name,
            isCounsellor: isCounsellor || false,
            departmentId: department?.id || null,
          }
        });

        // Create teacher-subject associations
        if (subjectIds && Array.isArray(subjectIds) && subjectIds.length > 0) {
          const teacherSubjectData = subjectIds.map(sid => ({
            teacherId: teacher.id,
            subjectId: sid,
          }));
          await tx.teacherSubject.createMany({ data: teacherSubjectData });
        }
      } else if (role === 'STUDENT') {
        const section = deriveSectionFromUSN(usn);
        await tx.student.create({
          data: {
            userId: u.id,
            name,
            usn,
            section,
            isSPC: isSPC || false,
            departmentId: department?.id || null,
            semester: 2,
          }
        });
      }

      return u;
    });

    // Fetch the full user with profile
    const fullUser = await getUserWithProfile(newUser.id);
    const accessToken = generateAccessToken(fullUser);
    const refreshToken = generateRefreshToken(fullUser);
    sendRefreshTokenCookie(res, refreshToken);

    return res.status(201).json({
      success: true,
      message: `${role} account created successfully.`,
      data: {
        accessToken,
        user: {
          id: fullUser.id,
          email: fullUser.email,
          role: fullUser.role,
          profile: extractProfile(fullUser),
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/auth/login ────────────────────────────────
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    const user = await getUserWithProfile(email);
    // getUserWithProfile uses id, so we need to find by email first
    const userByEmail = await prisma.user.findUnique({
      where: { email },
      include: {
        adminProfile: true,
        teacherProfile: {
          include: {
            department: true,
            teacherSubjects: { include: { subject: true } },
            counsellorStudents: { include: { student: true } },
          }
        },
        studentProfile: {
          include: {
            department: true,
            electiveEnrollments: { include: { subject: true } },
            counsellorAssignment: { include: { teacher: true } },
          }
        },
      }
    });

    if (!userByEmail || userByEmail.deletedAt) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    // Check account locking
    if (userByEmail.isBlocked) {
      return res.status(403).json({ success: false, message: 'Account is blocked.' });
    }

    if (userByEmail.lockUntil && userByEmail.lockUntil > new Date()) {
      return res.status(403).json({
        success: false,
        message: `Account temporarily locked. Try again after ${userByEmail.lockUntil.toLocaleTimeString()}`
      });
    }

    const isMatch = await bcrypt.compare(password, userByEmail.passwordHash);

    if (!isMatch) {
      // Increment login attempts
      const attempts = userByEmail.loginAttempts + 1;
      let lockUntil = null;

      if (attempts >= 5) {
        lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes lock
      }

      await prisma.user.update({
        where: { id: userByEmail.id },
        data: { loginAttempts: attempts, lockUntil }
      });

      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    // Reset login attempts on successful login
    await prisma.user.update({
      where: { id: userByEmail.id },
      data: { loginAttempts: 0, lockUntil: null }
    });

    // Generate tokens
    const accessToken = generateAccessToken(userByEmail);
    const refreshToken = generateRefreshToken(userByEmail);
    sendRefreshTokenCookie(res, refreshToken);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        user: {
          id: userByEmail.id,
          email: userByEmail.email,
          role: userByEmail.role,
          profile: extractProfile(userByEmail),
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/auth/refresh ──────────────────────────────
router.post('/refresh', async (req, res, next) => {
  try {
    const cookies = parseCookies(req);
    const refreshToken = cookies.refreshToken || req.body.refreshToken || req.headers['x-refresh-token'];

    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'No refresh token, access denied.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId, deletedAt: null },
      include: {
        adminProfile: true,
        teacherProfile: {
          include: {
            department: true,
            teacherSubjects: { include: { subject: true } },
            counsellorStudents: { include: { student: true } },
          }
        },
        studentProfile: {
          include: {
            department: true,
            electiveEnrollments: { include: { subject: true } },
            counsellorAssignment: { include: { teacher: true } },
          }
        },
      }
    });

    if (!user || user.isBlocked) {
      return res.status(401).json({ success: false, message: 'User unauthorized.' });
    }

    // Rotate tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    sendRefreshTokenCookie(res, newRefreshToken);

    return res.status(200).json({
      success: true,
      data: {
        accessToken: newAccessToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          profile: extractProfile(user),
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/auth/logout ───────────────────────────────
router.post('/logout', (req, res) => {
  clearRefreshTokenCookie(res);
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
});

// ─── POST /api/v1/auth/register (Admin-only account creation) ──
router.post('/register', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { email, password, role, name, phone, departmentId, usn, isSPC, isCounsellor, subjectIds } = req.body;

    if (!email || !password || !role || !name) {
      return res.status(400).json({ success: false, message: 'Missing required credentials.' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email address already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: { email, passwordHash: hashedPassword, role }
      });

      if (role === 'ADMIN') {
        await tx.admin.create({
          data: { userId: u.id, name, phone }
        });
      } else if (role === 'TEACHER') {
        const teacher = await tx.teacher.create({
          data: {
            userId: u.id,
            name,
            phone,
            isCounsellor: isCounsellor || false,
            departmentId,
          }
        });
        if (subjectIds && Array.isArray(subjectIds) && subjectIds.length > 0) {
          await tx.teacherSubject.createMany({
            data: subjectIds.map(sid => ({ teacherId: teacher.id, subjectId: sid }))
          });
        }
      } else if (role === 'STUDENT') {
        if (!usn) throw new Error('USN is required for a student.');
        const section = deriveSectionFromUSN(usn);
        await tx.student.create({
          data: {
            userId: u.id,
            name,
            usn,
            phone,
            section,
            isSPC: isSPC || false,
            departmentId,
          }
        });
      }

      return u;
    });

    return res.status(201).json({
      success: true,
      message: `${role} account registered successfully.`,
      data: { userId: newUser.id, email: newUser.email, role: newUser.role }
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

// ─── POST /api/v1/auth/forgot-password ──────────────────────
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Please enter your email.' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(200).json({ success: true, message: 'If that email exists, a password reset link has been dispatched.' });
    }

    const resetToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request - CampusFlow ERP',
      text: `Hello,\n\nYou requested a password reset. Click this link to reset it (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
      html: `<p>Hello,</p><p>You requested a password reset. Click the button below to reset it (valid for 1 hour):</p><p><a href="${resetUrl}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a></p>`
    });

    return res.status(200).json({ success: true, message: 'If that email exists, a password reset link has been dispatched.' });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/auth/reset-password ───────────────────────
router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ success: false, message: 'Token and new password are required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: decoded.userId },
      data: { passwordHash, loginAttempts: 0, lockUntil: null }
    });

    return res.status(200).json({ success: true, message: 'Password has been updated successfully.' });
  } catch (error) {
    next(error);
  }
});

// ─── POST /api/v1/auth/subscribe (Push Notifications) ───────
router.post('/subscribe', authenticate, async (req, res, next) => {
  try {
    const { subscription } = req.body;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ success: false, message: 'Invalid push subscription payload.' });
    }

    const sub = await prisma.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      update: {
        userId: req.user.id,
        p256dh: subscription.keys?.p256dh || '',
        auth: subscription.keys?.auth || '',
      },
      create: {
        userId: req.user.id,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys?.p256dh || '',
        auth: subscription.keys?.auth || '',
      }
    });

    return res.status(200).json({ success: true, message: 'Web Push subscription registered.', data: sub });
  } catch (error) {
    next(error);
  }
});

export default router;
