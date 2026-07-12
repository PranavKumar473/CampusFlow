import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding CampusFlow database...');

  // Clean existing data (order matters for FK constraints)
  await prisma.messageDeletion.deleteMany({});
  await prisma.discussionMessage.deleteMany({});
  await prisma.groupMember.deleteMany({});
  await prisma.discussionGroup.deleteMany({});
  await prisma.pushSubscription.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.notice.deleteMany({});
  await prisma.placementApplication.deleteMany({});
  await prisma.placement.deleteMany({});
  await prisma.fee.deleteMany({});
  await prisma.assignmentSubmission.deleteMany({});
  await prisma.assignment.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.classSchedule.deleteMany({});
  await prisma.electiveEnrollment.deleteMany({});
  await prisma.counsellorAssignment.deleteMany({});
  await prisma.teacherSubject.deleteMany({});
  await prisma.course.deleteMany({});
  await prisma.subject.deleteMany({});
  await prisma.student.deleteMany({});
  await prisma.teacher.deleteMany({});
  await prisma.admin.deleteMany({});
  await prisma.department.deleteMany({});
  await prisma.user.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  // ─── 1. Department ────────────────────────────────────────
  const mca = await prisma.department.create({
    data: { name: 'Master of Computer Applications', code: 'MCA' }
  });
  console.log('✅ Created MCA Department');

  // ─── 2. Subjects ──────────────────────────────────────────
  const subjects = {};
  const subjectData = [
    { name: 'Mobile Application Development', code: 'MCA-MAD', isElective: false },
    { name: 'Analysis and Design of Algorithms', code: 'MCA-ADA', isElective: false },
    { name: 'Cloud Computing', code: 'MCA-CC', isElective: true, electiveGroup: 'Elective 1' },
    { name: 'Business Intelligence & Virtualization', code: 'MCA-BIV', isElective: true, electiveGroup: 'Elective 1' },
    { name: 'IoT', code: 'MCA-IOT', isElective: true, electiveGroup: 'Elective 1' },
    { name: 'Data Analytics', code: 'MCA-DA', isElective: true, electiveGroup: 'Elective 1' },
    { name: 'Generative AI', code: 'MCA-GAI', isElective: true, electiveGroup: 'Elective 2' },
    { name: 'Cyber Security', code: 'MCA-CS', isElective: true, electiveGroup: 'Elective 2' },
    { name: 'Enterprise Resource Planning', code: 'MCA-ERP', isElective: true, electiveGroup: 'Elective 2' },
    { name: 'Software Testing', code: 'MCA-ST', isElective: true, electiveGroup: 'Elective 2' },
  ];

  for (const s of subjectData) {
    subjects[s.code] = await prisma.subject.create({ data: s });
  }
  console.log('✅ Created 10 Subjects (2 core + 8 electives)');

  // ─── 3. Courses (for timetable/attendance/assignment linking) ───
  const madCourse = await prisma.course.create({
    data: { name: 'Mobile Application Development', code: 'MCA-MAD-C', credits: 4, departmentId: mca.id, semester: 2 }
  });
  const adaCourse = await prisma.course.create({
    data: { name: 'Analysis and Design of Algorithms', code: 'MCA-ADA-C', credits: 4, departmentId: mca.id, semester: 2 }
  });
  const ccCourse = await prisma.course.create({
    data: { name: 'Cloud Computing', code: 'MCA-CC-C', credits: 3, departmentId: mca.id, semester: 2 }
  });
  const gaiCourse = await prisma.course.create({
    data: { name: 'Generative AI', code: 'MCA-GAI-C', credits: 3, departmentId: mca.id, semester: 2 }
  });
  console.log('✅ Created Courses');

  // ─── 4. Admin User ────────────────────────────────────────
  const adminUser = await prisma.user.create({
    data: { email: 'admin@rvce.edu.in', passwordHash, role: 'ADMIN' }
  });
  await prisma.admin.create({
    data: { userId: adminUser.id, name: 'Dr. Rajesh Kumar', phone: '9988776655' }
  });
  console.log('✅ Created Admin');

  // ─── 5. Teachers ──────────────────────────────────────────
  // Teacher 1: MAD teacher + Counsellor
  const teacherUser1 = await prisma.user.create({
    data: { email: 'teacher.mad@rvce.edu.in', passwordHash, role: 'TEACHER' }
  });
  const teacher1 = await prisma.teacher.create({
    data: {
      userId: teacherUser1.id,
      name: 'Prof. Anitha S.',
      phone: '8877665544',
      isCounsellor: true,
      departmentId: mca.id,
    }
  });
  await prisma.teacherSubject.create({
    data: { teacherId: teacher1.id, subjectId: subjects['MCA-MAD'].id, section: 'A' }
  });

  // Teacher 2: ADA + Cloud teacher + Counsellor
  const teacherUser2 = await prisma.user.create({
    data: { email: 'teacher.ada@rvce.edu.in', passwordHash, role: 'TEACHER' }
  });
  const teacher2 = await prisma.teacher.create({
    data: {
      userId: teacherUser2.id,
      name: 'Dr. Venkatesh R.',
      phone: '7766554433',
      isCounsellor: true,
      departmentId: mca.id,
    }
  });
  await prisma.teacherSubject.createMany({
    data: [
      { teacherId: teacher2.id, subjectId: subjects['MCA-ADA'].id, section: 'A' },
      { teacherId: teacher2.id, subjectId: subjects['MCA-CC'].id, section: 'A' },
    ]
  });

  // Teacher 3: Gen AI + Cyber Security
  const teacherUser3 = await prisma.user.create({
    data: { email: 'teacher.gai@rvce.edu.in', passwordHash, role: 'TEACHER' }
  });
  const teacher3 = await prisma.teacher.create({
    data: {
      userId: teacherUser3.id,
      name: 'Prof. Meera Nair',
      phone: '9988112233',
      isCounsellor: false,
      departmentId: mca.id,
    }
  });
  await prisma.teacherSubject.createMany({
    data: [
      { teacherId: teacher3.id, subjectId: subjects['MCA-GAI'].id, section: 'A' },
      { teacherId: teacher3.id, subjectId: subjects['MCA-CS'].id, section: 'B' },
    ]
  });
  console.log('✅ Created 3 Teachers with subject assignments');

  // ─── 6. Students ──────────────────────────────────────────
  // Student 1: Regular, Section A
  const studentUser1 = await prisma.user.create({
    data: { email: 'student.pranav@rvce.edu.in', passwordHash, role: 'STUDENT' }
  });
  const student1 = await prisma.student.create({
    data: {
      userId: studentUser1.id,
      name: 'Pranav Kumar',
      usn: '1RV25MC001',
      phone: '9876543210',
      address: 'Hostel Block A, RVCE',
      section: 'A',
      isSPC: false,
      departmentId: mca.id,
      semester: 2,
    }
  });

  // Student 2: SPC, Section A
  const studentUser2 = await prisma.user.create({
    data: { email: 'student.aisha@rvce.edu.in', passwordHash, role: 'STUDENT' }
  });
  const student2 = await prisma.student.create({
    data: {
      userId: studentUser2.id,
      name: 'Aisha Khan',
      usn: '1RV25MC015',
      phone: '9876543211',
      address: 'Hostel Block B, RVCE',
      section: 'A',
      isSPC: true,
      departmentId: mca.id,
      semester: 2,
    }
  });

  // Student 3: Section B
  const studentUser3 = await prisma.user.create({
    data: { email: 'student.rohit@rvce.edu.in', passwordHash, role: 'STUDENT' }
  });
  const student3 = await prisma.student.create({
    data: {
      userId: studentUser3.id,
      name: 'Rohit Sharma',
      usn: '1RV25MC065',
      phone: '9876543212',
      section: 'B',
      departmentId: mca.id,
      semester: 2,
    }
  });

  // Student 4: Section B
  const studentUser4 = await prisma.user.create({
    data: { email: 'student.priya@rvce.edu.in', passwordHash, role: 'STUDENT' }
  });
  const student4 = await prisma.student.create({
    data: {
      userId: studentUser4.id,
      name: 'Priya Desai',
      usn: '1RV25MC080',
      phone: '9876543213',
      section: 'B',
      departmentId: mca.id,
      semester: 2,
    }
  });
  console.log('✅ Created 4 Students (2 Sec A, 2 Sec B, 1 SPC)');

  // ─── 7. Counsellor Assignments ────────────────────────────
  await prisma.counsellorAssignment.create({
    data: { teacherId: teacher1.id, studentId: student1.id }
  });
  await prisma.counsellorAssignment.create({
    data: { teacherId: teacher1.id, studentId: student2.id }
  });
  await prisma.counsellorAssignment.create({
    data: { teacherId: teacher2.id, studentId: student3.id }
  });
  console.log('✅ Created Counsellor Assignments');

  // ─── 8. Elective Enrollments ──────────────────────────────
  // Unlock Cloud Computing and Gen AI
  await prisma.subject.update({ where: { id: subjects['MCA-CC'].id }, data: { isUnlocked: true } });
  await prisma.subject.update({ where: { id: subjects['MCA-GAI'].id }, data: { isUnlocked: true } });

  await prisma.electiveEnrollment.createMany({
    data: [
      { studentId: student1.id, subjectId: subjects['MCA-CC'].id },
      { studentId: student1.id, subjectId: subjects['MCA-GAI'].id },
      { studentId: student2.id, subjectId: subjects['MCA-CC'].id },
      { studentId: student2.id, subjectId: subjects['MCA-GAI'].id },
      { studentId: student3.id, subjectId: subjects['MCA-CC'].id },
      { studentId: student3.id, subjectId: subjects['MCA-CS'].id },
    ]
  });
  console.log('✅ Created Elective Enrollments');

  // ─── 9. Class Schedules ───────────────────────────────────
  const scheduleData = [
    { courseId: madCourse.id, teacherId: teacher1.id, dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00', room: 'LH-201' },
    { courseId: madCourse.id, teacherId: teacher1.id, dayOfWeek: 'Wednesday', startTime: '09:00', endTime: '10:00', room: 'LH-201' },
    { courseId: adaCourse.id, teacherId: teacher2.id, dayOfWeek: 'Monday', startTime: '10:00', endTime: '11:00', room: 'LH-202' },
    { courseId: adaCourse.id, teacherId: teacher2.id, dayOfWeek: 'Thursday', startTime: '10:00', endTime: '11:00', room: 'LH-202' },
    { courseId: ccCourse.id, teacherId: teacher2.id, dayOfWeek: 'Tuesday', startTime: '11:00', endTime: '12:00', room: 'Lab-3' },
    { courseId: gaiCourse.id, teacherId: teacher3.id, dayOfWeek: 'Friday', startTime: '14:00', endTime: '16:00', room: 'AI Lab' },
  ];
  await prisma.classSchedule.createMany({ data: scheduleData });
  console.log('✅ Created Class Schedules');

  // ─── 10. Attendance Records ───────────────────────────────
  const today = new Date();
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const dayBefore = new Date(today); dayBefore.setDate(today.getDate() - 2);

  await prisma.attendance.createMany({
    data: [
      { studentId: student1.id, courseId: madCourse.id, date: yesterday, status: 'PRESENT', markedById: teacher1.id },
      { studentId: student1.id, courseId: adaCourse.id, date: yesterday, status: 'PRESENT', markedById: teacher2.id },
      { studentId: student1.id, courseId: madCourse.id, date: dayBefore, status: 'PRESENT', markedById: teacher1.id },
      { studentId: student2.id, courseId: madCourse.id, date: yesterday, status: 'PRESENT', markedById: teacher1.id },
      { studentId: student2.id, courseId: adaCourse.id, date: yesterday, status: 'ABSENT', markedById: teacher2.id },
      { studentId: student3.id, courseId: adaCourse.id, date: yesterday, status: 'LATE', markedById: teacher2.id },
    ]
  });
  console.log('✅ Created Attendance Records');

  // ─── 11. Assignments ──────────────────────────────────────
  const assignment1 = await prisma.assignment.create({
    data: {
      title: 'Flutter Calculator App',
      description: 'Build a simple calculator using Flutter widgets.',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      courseId: madCourse.id,
      teacherId: teacher1.id,
    }
  });
  const assignment2 = await prisma.assignment.create({
    data: {
      title: 'Sorting Algorithms Comparison',
      description: 'Implement and compare time complexity of QuickSort, MergeSort, and HeapSort.',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      courseId: adaCourse.id,
      teacherId: teacher2.id,
    }
  });
  console.log('✅ Created Assignments');

  // ─── 12. Fees ─────────────────────────────────────────────
  await prisma.fee.createMany({
    data: [
      { studentId: student1.id, amount: 125000, dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), status: 'PENDING' },
      { studentId: student1.id, amount: 125000, dueDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), status: 'PAID', paidAt: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000) },
      { studentId: student2.id, amount: 125000, dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), status: 'PENDING' },
    ]
  });
  console.log('✅ Created Fee Records');

  // ─── 13. Placements (posted by SPC) ───────────────────────
  await prisma.placement.create({
    data: {
      company: 'Google',
      role: 'Software Engineer (SDE-1)',
      salaryPackage: '₹40 LPA',
      requirements: 'Strong DSA, System Design, Java/Python proficiency',
      eligibilityCriteria: 'CGPA >= 8.0, No active backlogs',
      deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      status: 'UPCOMING',
      postedById: studentUser2.id,
    }
  });
  await prisma.placement.create({
    data: {
      company: 'Microsoft',
      role: 'Cloud Solutions Architect',
      salaryPackage: '₹35 LPA',
      requirements: 'Azure/AWS experience, distributed systems knowledge',
      eligibilityCriteria: 'CGPA >= 7.5',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: 'UPCOMING',
      postedById: studentUser2.id,
    }
  });
  await prisma.placement.create({
    data: {
      company: 'Infosys',
      role: 'Systems Engineer',
      salaryPackage: '₹6.5 LPA',
      requirements: 'Good communication, programming basics',
      eligibilityCriteria: 'CGPA >= 6.0',
      deadline: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      status: 'COMPLETED',
      postedById: studentUser2.id,
    }
  });
  console.log('✅ Created Placement Listings');

  // ─── 14. Notices ──────────────────────────────────────────
  await prisma.notice.createMany({
    data: [
      {
        title: 'MCA Semester 2 Mid-Term Exams',
        content: 'Mid-term examinations for MCA Semester 2 will begin from August 1st. Please check the timetable on the college portal.',
        category: 'EXAM',
        postedById: adminUser.id,
      },
      {
        title: 'Independence Day Holiday',
        content: 'The college will remain closed on August 15th on account of Independence Day.',
        category: 'HOLIDAY',
        postedById: adminUser.id,
      },
      {
        title: 'Google On-Campus Placement Drive',
        content: 'Google will be conducting an on-campus recruitment drive on August 10th. Eligible students are requested to register on the placement portal.',
        category: 'PLACEMENT',
        postedById: adminUser.id,
      },
    ]
  });
  console.log('✅ Created Notices');

  // ─── 15. Discussion Groups ────────────────────────────────
  const group1 = await prisma.discussionGroup.create({
    data: {
      name: 'MCA Section A — General',
      description: 'General discussion room for Section A students.',
      groupType: 'SECTION_A',
      departmentId: mca.id,
      createdById: teacherUser1.id,
    }
  });
  await prisma.groupMember.createMany({
    data: [
      { groupId: group1.id, userId: teacherUser1.id },
      { groupId: group1.id, userId: studentUser1.id },
      { groupId: group1.id, userId: studentUser2.id },
    ]
  });

  const group2 = await prisma.discussionGroup.create({
    data: {
      name: 'Cloud Computing — Elective',
      description: 'Discussion for Cloud Computing elective students.',
      groupType: 'ELECTIVE',
      departmentId: mca.id,
      createdById: teacherUser2.id,
    }
  });
  await prisma.groupMember.createMany({
    data: [
      { groupId: group2.id, userId: teacherUser2.id },
      { groupId: group2.id, userId: studentUser1.id },
      { groupId: group2.id, userId: studentUser2.id },
      { groupId: group2.id, userId: studentUser3.id },
    ]
  });

  // Add some messages
  await prisma.discussionMessage.createMany({
    data: [
      { groupId: group1.id, senderId: teacherUser1.id, content: 'Welcome to the Section A discussion group! Feel free to ask any doubts here.' },
      { groupId: group1.id, senderId: studentUser1.id, content: 'Thank you ma\'am! Can you share the MAD lab manual?' },
      { groupId: group1.id, senderId: teacherUser1.id, content: 'Sure, I\'ll upload it by tomorrow.' },
      { groupId: group2.id, senderId: teacherUser2.id, content: 'Cloud Computing elective group is active. Let\'s discuss AWS vs Azure.' },
      { groupId: group2.id, senderId: studentUser1.id, content: 'I prefer AWS for its broader service catalog!' },
    ]
  });
  console.log('✅ Created Discussion Groups with Messages');

  // ─── 16. Notifications ────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      { userId: studentUser1.id, title: 'Assignment Due', message: 'Flutter Calculator App assignment is due in 7 days.', type: 'WARNING' },
      { userId: studentUser1.id, title: 'Fee Reminder', message: 'Your semester fee of ₹1,25,000 is pending.', type: 'INFO' },
      { userId: studentUser2.id, title: 'SPC Update', message: 'You have been assigned as Student Placement Coordinator.', type: 'SUCCESS' },
    ]
  });
  console.log('✅ Created Notifications');

  console.log('\n🎉 Seeding complete! All data has been created successfully.');
  console.log('\n📋 Login Credentials (all use password: password123):');
  console.log('   Admin:   admin@rvce.edu.in');
  console.log('   Teacher: teacher.mad@rvce.edu.in (MAD, Counsellor)');
  console.log('   Teacher: teacher.ada@rvce.edu.in (ADA + Cloud)');
  console.log('   Teacher: teacher.gai@rvce.edu.in (Gen AI + Cyber)');
  console.log('   Student: student.pranav@rvce.edu.in (Sec A)');
  console.log('   Student: student.aisha@rvce.edu.in (Sec A, SPC)');
  console.log('   Student: student.rohit@rvce.edu.in (Sec B)');
  console.log('   Student: student.priya@rvce.edu.in (Sec B)');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
