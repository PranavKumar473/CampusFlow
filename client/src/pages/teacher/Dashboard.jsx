import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../utils/axios';
import { useAuthStore } from '../../store/authStore';
import { BookOpen, Users, ClipboardCheck, Clock, FileSpreadsheet, Loader2, Lock, Unlock, Eye } from 'lucide-react';
import { Skeleton, SkeletonCardGrid, SkeletonTable } from '../../components/Skeleton';

export default function TeacherDashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const teacherId = user.profile?.id;

  // View Enrolled Students Modal
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [viewStudentsModal, setViewStudentsModal] = useState(false);

  // Fetch teacher schedules
  const { data: schedules, isLoading } = useQuery({
    queryKey: ['teacherSchedules', teacherId],
    queryFn: async () => {
      const res = await axiosInstance.get('/courses/schedules', { params: { teacherId } });
      return res.data.data;
    }
  });

  // Fetch teacher subjects directly from profile or fetch electives to manage unlocking
  const { data: electivesRes, refetch: refetchElectives } = useQuery({
    queryKey: ['electives'],
    queryFn: async () => {
      const res = await axiosInstance.get('/electives');
      return res.data.data;
    }
  });

  // Fetch enrolled students for a subject
  const { data: enrolledStudents, isLoading: studentsLoading } = useQuery({
    queryKey: ['electiveStudents', selectedSubject?.id],
    enabled: !!selectedSubject,
    queryFn: async () => {
      const res = await axiosInstance.get(`/electives/${selectedSubject.id}/students`);
      return res.data.data;
    }
  });

  // Unlock mutation
  const unlockMutation = useMutation({
    mutationFn: (subjectId) => axiosInstance.post('/electives/unlock', { subjectId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['electives']);
      alert(res.data.message || 'Subject unlocked successfully!');
    }
  });

  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning ☀️';
    if (hour >= 12 && hour < 17) return 'Good Afternoon 🌤️';
    if (hour >= 17 && hour < 21) return 'Good Evening 🌅';
    return 'Good Night 🌙';
  };

  const handleUnlock = (subjectId) => {
    unlockMutation.mutate(subjectId);
  };

  const handleViewStudents = (sub) => {
    setSelectedSubject(sub);
    setViewStudentsModal(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="relative overflow-hidden rounded-3xl bg-dark-gradient text-white p-8 shadow-xl border border-white/5">
          <div className="relative z-10 space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">{getGreeting()} 👋</h1>
            <p className="text-slate-300 text-sm max-w-md">Welcome back, {user.profile?.name || 'Professor'}. Manage schedules, verify grade inputs, and generate class reports.</p>
          </div>
        </div>
        <SkeletonCardGrid count={4} />
        <div className="glass-card p-6">
          <Skeleton className="h-5 w-1/4 mb-6" />
          <SkeletonTable rows={4} cols={5} />
        </div>
      </div>
    );
  }

  // Workload details
  const totalClasses = schedules?.length || 0;
  const uniqueCourses = [...new Set(schedules?.map(s => s.courseId))].length;

  const cards = [
    { title: 'Assigned Classes', value: totalClasses, icon: BookOpen, color: 'text-[#4338CA] bg-[#4338CA]/10' },
    { title: 'Total Student Scope', value: uniqueCourses * 60 || 60, icon: Users, color: 'text-[#14B8A6] bg-[#14B8A6]/10' },
    { title: 'Counselling Count', value: user.profile?.counsellorStudents?.length || 0, icon: ClipboardCheck, color: 'text-[#38BDF8] bg-[#38BDF8]/10' },
    { title: 'Classes Today', value: totalClasses > 0 ? 2 : 0, icon: Clock, color: 'text-emerald-500 bg-emerald-500/10' }
  ];

  // Get subjects taught by this teacher from profile
  const teacherSubjects = user.profile?.teacherSubjects || [];

  return (
    <div className="space-y-8">
      {/* Top Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-dark-gradient text-white p-8 shadow-xl border border-white/5">
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#14B8A6]/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#4338CA]/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">{getGreeting()} 👋</h1>
          <p className="text-slate-300 text-sm max-w-md">Welcome back, {user.profile?.name || 'Professor'}. Manage schedules, verify grade inputs, and generate class reports.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="glass-card flex items-center justify-between p-6 hover:scale-[1.02] transition-transform duration-300">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold tracking-wider uppercase">{card.title}</span>
                <p className="text-3xl font-display font-bold">{card.value}</p>
              </div>
              <div className={`p-3.5 rounded-2xl ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Schedule Timetable */}
        <div className="glass-card p-6 lg:col-span-2">
          <h3 className="font-bold text-lg mb-6">Weekly Lecture Timetable</h3>
          
          {schedules && schedules.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Subject Code</th>
                    <th>Course Name</th>
                    <th>Lecture Slot</th>
                    <th>Lecture Room</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map(slot => (
                    <tr key={slot.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-950/20">
                      <td className="font-bold text-[#4338CA] dark:text-[#14B8A6]">{slot.dayOfWeek}</td>
                      <td className="font-semibold">{slot.course?.code}</td>
                      <td>{slot.course?.name}</td>
                      <td className="font-mono text-xs text-slate-400">{slot.startTime} - {slot.endTime}</td>
                      <td className="font-semibold">{slot.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center py-10 text-slate-400 text-sm">No courses or lectures mapped for this faculty account.</p>
          )}
        </div>

        {/* Subjects & Electives Management */}
        <div className="glass-card p-6 lg:col-span-1 space-y-4">
          <h3 className="font-bold text-lg">My Subject Portfolios</h3>
          <div className="space-y-3">
            {teacherSubjects.length > 0 ? (
              teacherSubjects.map(({ subject }) => {
                // Find matching unlocked status from electives query
                let isUnlocked = subject.isUnlocked;
                if (electivesRes && subject.isElective) {
                  const grp = Object.keys(electivesRes).find(g => electivesRes[g].some(s => s.id === subject.id));
                  const matchedSub = electivesRes[grp]?.find(s => s.id === subject.id);
                  if (matchedSub) isUnlocked = matchedSub.isUnlocked;
                }

                return (
                  <div key={subject.id} className="p-4 bg-white/5 border border-white/5 rounded-2xl space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-xs">{subject.name}</p>
                        <span className="text-[9px] bg-slate-800 text-slate-400 font-mono font-bold px-1.5 py-0.5 rounded mt-0.5 inline-block">
                          {subject.code}
                        </span>
                      </div>
                      {subject.isElective && (
                        <span className="text-[8px] bg-purple-500/10 text-purple-400 border border-purple-500/20 font-bold px-1.5 py-0.5 rounded-full uppercase">
                          Elective
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      {subject.isElective ? (
                        <>
                          <button
                            onClick={() => handleViewStudents(subject)}
                            className="px-2.5 py-1.5 bg-[#4338CA]/10 hover:bg-[#4338CA]/20 text-[#4338CA] dark:text-[#14B8A6] rounded-lg text-[10px] font-bold flex items-center gap-1"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Enrolled</span>
                          </button>
                          {isUnlocked ? (
                            <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
                              <Unlock className="h-3 w-3" /> Unlocked
                            </span>
                          ) : (
                            <button
                              onClick={() => handleUnlock(subject.id)}
                              className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg text-[10px] font-bold flex items-center gap-1"
                            >
                              <Lock className="h-3 w-3" />
                              <span>Unlock Enrollment</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-[9px] text-slate-400 italic">Core MCA Subject</span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center py-10 text-xs text-slate-400">No subject portfolios assigned.</p>
            )}
          </div>
        </div>
      </div>

      {/* View Enrolled Students Modal */}
      {viewStudentsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-base">
                Enrolled Students: {selectedSubject?.name}
              </h3>
              <button onClick={() => setViewStudentsModal(false)} className="p-1 hover:bg-slate-800 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {studentsLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                </div>
              ) : enrolledStudents?.length > 0 ? (
                enrolledStudents.map(std => (
                  <div key={std.studentId} className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold">{std.name}</p>
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">USN: {std.usn} | Section: {std.section}</p>
                    </div>
                    <span className="text-[8px] bg-slate-850 text-slate-400 font-mono font-bold px-1.5 py-0.5 rounded">
                      MCA
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center py-10 text-xs text-slate-400 italic">No students enrolled yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
