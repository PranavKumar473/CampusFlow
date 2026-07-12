import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../utils/axios';
import { useAuthStore } from '../../store/authStore';
import { User, Phone, Mail, GraduationCap, CheckCircle, Loader2, Camera } from 'lucide-react';

export default function Profile() {
  const queryClient = useQueryClient();
  const { user, setSession } = useAuthStore();
  const role = user?.role;
  const profileId = user?.profile?.id;

  const [editMode, setEditMode] = useState(false);
  const [phoneVal, setPhoneVal] = useState(user?.profile?.phone || '');
  const [emailVal, setEmailVal] = useState(user?.profile?.personalEmail || '');
  const [photoVal, setPhotoVal] = useState(user?.profile?.profilePhoto || '');

  // Fetch student profile details (includes electives and counsellor)
  const { data: studentProfile, isLoading: studentLoading } = useQuery({
    queryKey: ['studentProfile', profileId],
    enabled: role === 'STUDENT' && !!profileId,
    queryFn: async () => {
      const res = await axiosInstance.get(`/students/${profileId}`);
      return res.data.data;
    }
  });

  // Fetch teacher profile details
  const { data: teacherProfile, isLoading: teacherLoading } = useQuery({
    queryKey: ['teacherProfile', profileId],
    enabled: role === 'TEACHER' && !!profileId,
    queryFn: async () => {
      const res = await axiosInstance.get(`/teachers/${profileId}`);
      return res.data.data;
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data) => {
      const endpoint = role === 'STUDENT' ? `/students/${profileId}` : `/teachers/${profileId}`;
      return axiosInstance.put(endpoint, data);
    },
    onSuccess: (res) => {
      // Invalidate queries
      queryClient.invalidateQueries(['studentProfile', profileId]);
      queryClient.invalidateQueries(['teacherProfile', profileId]);
      
      // Update local session profile
      const updatedProfile = res.data.data;
      const updatedUser = { ...user, profile: { ...user.profile, ...updatedProfile } };
      // Refresh authStore state
      setSession(useAuthStore.getState().accessToken, updatedUser);

      setEditMode(false);
      alert('Profile updated successfully!');
    }
  });

  const handleSave = (e) => {
    e.preventDefault();
    updateMutation.mutate({
      phone: phoneVal,
      personalEmail: emailVal,
      profilePhoto: photoVal,
    });
  };

  const getRoleLabel = () => {
    if (role === 'ADMIN') return 'Portal Administrator';
    if (role === 'TEACHER') return 'MCA Faculty Member';
    return 'MCA Student';
  };

  const p = role === 'STUDENT' ? studentProfile : (role === 'TEACHER' ? teacherProfile : user?.profile);
  const loading = studentLoading || teacherLoading;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-3xl font-display font-extrabold tracking-tight">Account Profile</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Manage your contact information, credentials, and academic tracks.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : p ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Avatar Panel */}
          <div className="md:col-span-1 glass-card p-6 flex flex-col items-center justify-between text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-campus-gradient" />
            <div className="space-y-4 w-full">
              <div className="relative h-24 w-24 mx-auto rounded-2xl overflow-hidden border-2 border-indigo-500/20 bg-slate-900/10">
                <img
                  src={p.profilePhoto || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.email}`}
                  alt="Avatar"
                  className="h-full w-full object-cover"
                />
                {editMode && (
                  <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center cursor-pointer">
                    <Camera className="h-5 w-5 text-white" />
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-base">{p.name}</h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-wide uppercase mt-0.5">
                  {getRoleLabel()}
                </p>
              </div>

              <div className="space-y-1 py-3 border-t border-b border-slate-100 dark:border-slate-800/80 text-left text-xs">
                <p className="text-slate-400 font-medium">Institution:</p>
                <p className="font-bold text-slate-800 dark:text-slate-200">RV College of Engineering</p>
              </div>
            </div>

            <div className="text-[9px] text-slate-500 mt-6 font-semibold">
              Member since {new Date(p.createdAt || Date.now()).toLocaleDateString()}
            </div>
          </div>

          {/* Right Details Panel */}
          <div className="md:col-span-2 glass-card p-6 space-y-6">
            <h3 className="font-bold text-base border-b border-slate-100 dark:border-slate-800/80 pb-2">
              Profile details
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Read Only Details */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Account Role</label>
                  <input
                    type="text"
                    value={role}
                    disabled
                    className="w-full px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/40 text-xs font-bold text-slate-500 select-none outline-none"
                  />
                </div>

                {role === 'STUDENT' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">University Seat Number (USN)</label>
                    <input
                      type="text"
                      value={p.usn}
                      disabled
                      className="w-full px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/40 text-xs font-mono font-bold text-slate-500 select-none outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Official Email Address</label>
                  <input
                    type="text"
                    value={user.email}
                    disabled
                    className="w-full px-3 py-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/40 text-xs font-bold text-slate-500 select-none outline-none"
                  />
                </div>

                {/* Editable Details */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mobile Number</label>
                  <input
                    type="text"
                    value={phoneVal}
                    onChange={(e) => setPhoneVal(e.target.value)}
                    disabled={!editMode}
                    placeholder="+91 XXXXX XXXXX"
                    className="glass-input text-xs py-2 disabled:bg-slate-100/50 dark:disabled:bg-slate-900/40 disabled:text-slate-500 disabled:border-transparent"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Personal Contact Email</label>
                  <input
                    type="email"
                    value={emailVal}
                    onChange={(e) => setEmailVal(e.target.value)}
                    disabled={!editMode}
                    placeholder="my-personal@email.com"
                    className="glass-input text-xs py-2 disabled:bg-slate-100/50 dark:disabled:bg-slate-900/40 disabled:text-slate-500 disabled:border-transparent"
                  />
                </div>

                {editMode && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Avatar Photo Link</label>
                    <input
                      type="text"
                      value={photoVal}
                      onChange={(e) => setPhotoVal(e.target.value)}
                      placeholder="https://res.cloudinary.com/avatar.jpg"
                      className="glass-input text-xs py-2"
                    />
                  </div>
                )}

              </div>

              {/* Student specific: Counsellor & Electives */}
              {role === 'STUDENT' && (
                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">Counselling & Elective Mappings</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3 bg-white/5 border border-white/5 rounded-xl">
                      <p className="text-[9px] text-slate-500 font-bold uppercase">Assigned Counsellor</p>
                      <p className="text-xs font-bold mt-1 text-slate-800 dark:text-slate-200">
                        {p.counsellorAssignment?.teacher?.name || 'No counsellor assigned yet'}
                      </p>
                      {p.counsellorAssignment?.teacher?.phone && (
                        <p className="text-[9px] text-slate-400 mt-0.5">Phone: {p.counsellorAssignment.teacher.phone}</p>
                      )}
                    </div>

                    <div className="p-3 bg-white/5 border border-white/5 rounded-xl">
                      <p className="text-[9px] text-slate-500 font-bold uppercase">Enrolled Electives</p>
                      <div className="mt-1 space-y-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                        {p.electiveEnrollments?.length > 0 ? (
                          p.electiveEnrollments.map(e => (
                            <p key={e.id}>✓ {e.subject?.name} ({e.subject?.code})</p>
                          ))
                        ) : (
                          <p className="text-slate-400 italic">No electives enrolled</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Teacher specific: Subjects */}
              {role === 'TEACHER' && p.teacherSubjects?.length > 0 && (
                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">Lecture Assignments</h4>
                  <div className="flex flex-wrap gap-2">
                    {p.teacherSubjects.map(({ subject, section }) => (
                      <span key={subject.id} className="text-[10px] bg-[#4338CA]/10 text-[#4338CA] dark:text-[#14B8A6] font-bold px-2.5 py-1 rounded-lg border border-[#4338CA]/20">
                        {subject.name} (Sec {section || 'A/B'})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-800/80">
                {editMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditMode(false)}
                      className="px-4 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updateMutation.isLoading}
                      className="btn-primary px-5 py-2 text-xs font-bold flex items-center gap-1"
                    >
                      {updateMutation.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Save Changes</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className="btn-primary px-5 py-2 text-xs font-bold"
                  >
                    Edit Profile
                  </button>
                )}
              </div>
            </form>
          </div>

        </div>
      ) : (
        <p className="text-center py-20 text-slate-400">Profile profile not found.</p>
      )}

    </div>
  );
}
