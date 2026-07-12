import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../utils/axios';
import { useAuthStore } from '../../store/authStore';
import { Users, UserCheck, ShieldAlert, Loader2, Check, Search, X } from 'lucide-react';

export default function CounsellorPanel() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const teacherProfile = user?.profile;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Fetch all students with counsellor status
  const { data: students, isLoading } = useQuery({
    queryKey: ['counsellorStudents'],
    queryFn: async () => {
      const res = await axiosInstance.get('/counsellor/students');
      return res.data.data;
    }
  });

  // Assign students mutation
  const assignMutation = useMutation({
    mutationFn: (data) => axiosInstance.post('/counsellor/assign', { studentIds: data.studentIds }),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['counsellorStudents']);
      queryClient.invalidateQueries(['counsellorMyStudents']);
      setSelectedStudentIds([]);
      alert(res.data.message || 'Students assigned successfully!');
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Failed to assign students.');
    }
  });

  // Unassign student mutation
  const unassignMutation = useMutation({
    mutationFn: (studentId) => axiosInstance.delete(`/counsellor/unassign/${studentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['counsellorStudents']);
      queryClient.invalidateQueries(['counsellorMyStudents']);
    }
  });

  if (!teacherProfile?.isCounsellor) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center bg-red-500/5 border border-red-500/10 rounded-3xl">
        <ShieldAlert className="h-12 w-12 text-red-500 mb-4 animate-bounce" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Access Denied</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
          You are not registered as a student counsellor. Please contact the administrator to enable this feature for your profile.
        </p>
      </div>
    );
  }

  const handleSelectStudent = (studentId) => {
    if (selectedStudentIds.includes(studentId)) {
      setSelectedStudentIds(prev => prev.filter(id => id !== studentId));
    } else {
      setSelectedStudentIds(prev => [...prev, studentId]);
    }
  };

  const handleAssignSelected = () => {
    if (selectedStudentIds.length === 0) return;
    assignMutation.mutate({ studentIds: selectedStudentIds });
  };

  const handleUnassign = (studentId) => {
    if (window.confirm('Are you sure you want to release this student from counselling?')) {
      unassignMutation.mutate(studentId);
    }
  };

  // Filter students based on search query
  const filteredStudents = students?.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.usn.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div>
        <h1 className="text-3xl font-display font-extrabold tracking-tight">Counselling Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Select and manage MCA students assigned to you for counselling tracks.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Selection Area */}
        <div className="lg:col-span-2 glass-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <h3 className="font-bold text-base flex items-center gap-1.5">
              <Users className="h-5 w-5 text-[#4338CA] dark:text-[#14B8A6]" />
              <span>MCA Students Registry</span>
            </h3>
            
            {/* Search */}
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 inset-y-0 my-auto h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or USN..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 text-xs outline-none focus:border-brand-500 transition-all"
              />
            </div>
          </div>

          {/* Student Grid / List */}
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : filteredStudents?.length > 0 ? (
              filteredStudents.map((std) => {
                const isTaken = !!std.counsellor && !std.isAssignedToMe;
                const isSelected = selectedStudentIds.includes(std.id);

                return (
                  <div
                    key={std.id}
                    onClick={() => !isTaken && handleSelectStudent(std.id)}
                    className={`p-3 border rounded-xl flex items-center justify-between gap-4 transition-all duration-350 select-none ${
                      std.isAssignedToMe
                        ? 'bg-emerald-500/10 border-emerald-500/35 cursor-default'
                        : isTaken
                          ? 'opacity-40 bg-slate-100/50 dark:bg-slate-900/10 border-slate-200/50 dark:border-slate-800/40 cursor-not-allowed'
                          : isSelected
                            ? 'bg-[#4338CA]/15 border-[#4338CA] cursor-pointer'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/5 hover:border-[#4338CA]/40 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg text-xs font-bold ${
                        std.isAssignedToMe ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}>
                        Sec {std.section}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{std.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{std.usn}</p>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-2">
                      {std.isAssignedToMe ? (
                        <>
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/20">Assigned to Me</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUnassign(std.id);
                            }}
                            className="text-[10px] text-red-500 font-bold hover:underline"
                          >
                            Release
                          </button>
                        </>
                      ) : isTaken ? (
                        <span className="text-[9px] text-slate-400 font-bold">Counsellor: {std.counsellor.teacherName}</span>
                      ) : (
                        <div className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#4338CA] border-transparent text-white' : 'border-slate-350'
                        }`}>
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center py-20 text-xs text-slate-400 italic">No matching students found.</p>
            )}
          </div>

          {/* Action Footer */}
          {selectedStudentIds.length > 0 && (
            <div className="flex items-center justify-between p-3.5 bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-slate-200 dark:border-white/5 animate-fade-in">
              <span className="text-xs text-slate-400 font-bold">Selected {selectedStudentIds.length} student(s)</span>
              <button
                onClick={handleAssignSelected}
                disabled={assignMutation.isLoading}
                className="btn-primary py-2 px-5 text-xs font-bold flex items-center gap-1.5"
              >
                {assignMutation.isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Assign to Me</span>
              </button>
            </div>
          )}
        </div>

        {/* Counselling Summary Sidebar */}
        <div className="lg:col-span-1 glass-card p-6 space-y-4">
          <h3 className="font-display font-bold text-base flex items-center gap-1.5">
            <UserCheck className="h-5 w-5 text-emerald-500" />
            <span>My Counselees</span>
          </h3>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {students?.filter(s => s.isAssignedToMe).length > 0 ? (
              students.filter(s => s.isAssignedToMe).map(s => (
                <div key={s.id} className="p-3 bg-white/5 border border-white/5 rounded-xl space-y-1.5">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-bold">{s.name}</p>
                    <span className="text-[9px] bg-[#4338CA]/10 text-[#4338CA] dark:text-[#14B8A6] px-1.5 py-0.5 rounded font-mono font-bold">{s.usn}</span>
                  </div>
                  <p className="text-[10px] text-slate-400">Section {s.section} | Department: {s.department}</p>
                </div>
              ))
            ) : (
              <p className="text-[11px] text-slate-400 italic py-10 text-center">No students currently assigned to you.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
