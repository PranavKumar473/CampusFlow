import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../utils/axios';
import { useAuthStore } from '../../store/authStore';
import { BookOpen, CheckCircle2, Lock, Loader2, RefreshCw } from 'lucide-react';
import { Skeleton } from '../../components/Skeleton';

export default function Electives() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const studentId = user?.profile?.id;

  // Fetch all electives grouped
  const { data: electives, isLoading: electivesLoading } = useQuery({
    queryKey: ['electives'],
    queryFn: async () => {
      const res = await axiosInstance.get('/electives');
      return res.data.data;
    }
  });

  // Fetch student's current enrollments
  const { data: enrollments, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ['myElectiveEnrollments'],
    queryFn: async () => {
      const res = await axiosInstance.get('/electives/my-enrollments');
      return res.data.data;
    }
  });

  // Enroll mutation
  const enrollMutation = useMutation({
    mutationFn: (data) => axiosInstance.post('/electives/enroll', { subjectId: data.subjectId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['electives']);
      queryClient.invalidateQueries(['myElectiveEnrollments']);
      alert(res.data.message || 'Successfully enrolled in elective!');
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Failed to enroll.');
    }
  });

  // Drop mutation
  const dropMutation = useMutation({
    mutationFn: (subjectId) => axiosInstance.delete(`/electives/drop/${subjectId}`),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['electives']);
      queryClient.invalidateQueries(['myElectiveEnrollments']);
      alert(res.data.message || 'Elective dropped.');
    }
  });

  const handleEnroll = (subjectId) => {
    enrollMutation.mutate({ subjectId });
  };

  const handleDrop = (subjectId) => {
    if (window.confirm('Are you sure you want to drop this elective?')) {
      dropMutation.mutate(subjectId);
    }
  };

  const isEnrolled = (subjectId) => enrollments?.some(e => e.subjectId === subjectId);
  const getEnrollmentForGroup = (groupName) => enrollments?.find(e => e.electiveGroup === groupName);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-3xl font-display font-extrabold tracking-tight">Elective Selection</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Choose elective tracks for the current semester. Select one subject per elective group.</p>
      </div>

      {electivesLoading || enrollmentsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="glass-card p-6 space-y-4">
              <Skeleton className="h-6 w-1/3" />
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : electives && Object.keys(electives).length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.keys(electives).map((groupName) => {
            const groupSubjects = electives[groupName];
            const currentEnrollment = getEnrollmentForGroup(groupName);

            return (
              <div key={groupName} className="glass-card p-6 space-y-5">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800/80">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-[#4338CA] dark:text-[#14B8A6]" />
                    <span>{groupName}</span>
                  </h3>
                  {currentEnrollment && (
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold px-2.5 py-1 rounded-full uppercase">
                      Selected
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  {groupSubjects.map((sub) => {
                    const enrolled = isEnrolled(sub.id);
                    const disabled = !!currentEnrollment && !enrolled;

                    return (
                      <div
                        key={sub.id}
                        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                          enrolled
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : !sub.isUnlocked
                              ? 'bg-slate-150/40 dark:bg-slate-950/20 border-transparent opacity-60'
                              : disabled
                                ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/5 opacity-50'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/5 hover:border-[#4338CA]/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{sub.name}</span>
                            <span className="text-[9px] bg-slate-100 dark:bg-slate-800 font-mono text-slate-400 font-bold px-1.5 py-0.5 rounded">
                              {sub.code}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-medium">Taught by: {sub.teacherNames.join(', ') || 'N/A'}</p>
                          <p className="text-[9px] text-slate-400">Total Enrolled: {sub.enrollmentCount}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          {enrolled ? (
                            <button
                              onClick={() => handleDrop(sub.id)}
                              className="px-3.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg text-xs font-bold"
                            >
                              Drop Elective
                            </button>
                          ) : !sub.isUnlocked ? (
                            <span className="text-[10px] text-slate-400 flex items-center gap-1 font-bold">
                              <Lock className="h-3 w-3" /> Locked
                            </span>
                          ) : (
                            <button
                              onClick={() => handleEnroll(sub.id)}
                              disabled={disabled || enrollMutation.isLoading}
                              className="px-3.5 py-1.5 btn-primary rounded-lg text-xs font-bold disabled:opacity-50"
                            >
                              Enroll
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 text-slate-400">
          No elective subjects registered for this semester.
        </div>
      )}

      {/* MCA Sheet Confirmation */}
      {enrollments && enrollments.length > 0 && (
        <div className="glass-card p-6 space-y-3">
          <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-1.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <span>Registration Confirmation Sheet</span>
          </h3>
          <div className="text-xs space-y-2 max-w-md bg-white/20 dark:bg-slate-950/20 p-4 border border-white/5 rounded-2xl font-mono">
            <p><strong>Student Name:</strong> {user?.profile?.name}</p>
            <p><strong>USN:</strong> {user?.profile?.usn}</p>
            <p><strong>Section:</strong> {user?.profile?.section}</p>
            <div className="border-t border-slate-700/30 my-2 pt-2 space-y-1">
              {enrollments.map(e => (
                <p key={e.id}>✓ {e.electiveGroup}: {e.subjectName} ({e.subjectCode})</p>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
