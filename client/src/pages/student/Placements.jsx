import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../utils/axios';
import { useAuthStore } from '../../store/authStore';
import { Briefcase, FileText, Upload, Calendar, X, Loader2, CheckCircle2, Plus, Edit, Trash, Users, Link as LinkIcon } from 'lucide-react';
import { Skeleton } from '../../components/Skeleton';

export default function Placements() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  
  // Placements is only visible to Student (which can be SPC) or Admin
  const isStudent = user?.role === 'STUDENT';
  const isSPC = isStudent && user?.profile?.isSPC;
  const isAdmin = user?.role === 'ADMIN';
  const canManage = isAdmin || isSPC;
  const studentId = user?.profile?.id;

  const [applyModal, setApplyModal] = useState(false);
  const [selectedPlacement, setSelectedPlacement] = useState(null);
  const [resumeUrl, setResumeUrl] = useState('');

  // Manage Placement Modal (Create/Edit)
  const [manageModal, setManageModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formPlacementId, setFormPlacementId] = useState(null);
  const [formValues, setFormValues] = useState({
    company: '',
    role: '',
    salaryPackage: '',
    requirements: '',
    eligibilityCriteria: '',
    deadline: '',
    status: 'UPCOMING',
    mediaUrlInput: ''
  });

  // View Applications Modal (SPC/Admin Only)
  const [viewAppsModal, setViewAppsModal] = useState(false);
  const [appsPlacementId, setAppsPlacementId] = useState(null);

  // Fetch placements
  const { data: placements, isLoading: placementsLoading } = useQuery({
    queryKey: ['placements'],
    queryFn: async () => {
      const res = await axiosInstance.get('/placements');
      return res.data.data;
    }
  });

  // Fetch applications for a specific placement (Only loaded when viewing modal)
  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: ['applications', appsPlacementId],
    enabled: !!appsPlacementId,
    queryFn: async () => {
      const res = await axiosInstance.get(`/placements/applications/${appsPlacementId}`);
      return res.data.data;
    }
  });

  // Fetch student performance to check CGPA eligibility
  const { data: perfRes } = useQuery({
    queryKey: ['studentPerformance', studentId],
    enabled: isStudent && !!studentId,
    queryFn: async () => {
      const res = await axiosInstance.get(`/students/${studentId}/performance`);
      return res.data.data;
    }
  });

  // Mutations
  const applyMutation = useMutation({
    mutationFn: (data) => axiosInstance.post(`/placements/${selectedPlacement.id}/apply`, { resumeUrl: data.resumeUrl }),
    onSuccess: () => {
      queryClient.invalidateQueries(['placements']);
      setApplyModal(false);
      setResumeUrl('');
      setSelectedPlacement(null);
    }
  });

  const createMutation = useMutation({
    mutationFn: (data) => axiosInstance.post('/placements', data),
    onSuccess: () => {
      queryClient.invalidateQueries(['placements']);
      setManageModal(false);
      resetForm();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => axiosInstance.put(`/placements/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['placements']);
      setManageModal(false);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => axiosInstance.delete(`/placements/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['placements']);
    }
  });

  const updateAppStatusMutation = useMutation({
    mutationFn: ({ id, status }) => axiosInstance.put(`/placements/applications/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['applications', appsPlacementId]);
      queryClient.invalidateQueries(['placements']);
    }
  });

  // Handlers
  const handleOpenApply = (job) => {
    setSelectedPlacement(job);
    setApplyModal(true);
  };

  const handlePostApplication = (e) => {
    e.preventDefault();
    if (!resumeUrl.trim()) return;
    applyMutation.mutate({ resumeUrl });
  };

  const resetForm = () => {
    setFormValues({
      company: '',
      role: '',
      salaryPackage: '',
      requirements: '',
      eligibilityCriteria: '',
      deadline: '',
      status: 'UPCOMING',
      mediaUrlInput: ''
    });
    setFormPlacementId(null);
    setIsEditMode(false);
  };

  const handleOpenCreate = () => {
    resetForm();
    setManageModal(true);
  };

  const handleOpenEdit = (job) => {
    setFormPlacementId(job.id);
    setIsEditMode(true);
    setFormValues({
      company: job.company,
      role: job.role,
      salaryPackage: job.salaryPackage,
      requirements: job.requirements,
      eligibilityCriteria: job.eligibilityCriteria,
      deadline: job.deadline.split('T')[0],
      status: job.status,
      mediaUrlInput: job.mediaUrls?.[0] || ''
    });
    setManageModal(true);
  };

  const handleSavePlacement = (e) => {
    e.preventDefault();
    const data = {
      company: formValues.company,
      role: formValues.role,
      salaryPackage: formValues.salaryPackage,
      requirements: formValues.requirements,
      eligibilityCriteria: formValues.eligibilityCriteria,
      deadline: formValues.deadline,
      status: formValues.status,
      mediaUrls: formValues.mediaUrlInput.trim() ? [formValues.mediaUrlInput.trim()] : []
    };

    if (isEditMode) {
      updateMutation.mutate({ id: formPlacementId, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this placement drive?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleOpenApplications = (jobId) => {
    setAppsPlacementId(jobId);
    setViewAppsModal(true);
  };

  // Compare CGPA eligibility
  const checkEligibility = (criteriaString) => {
    if (!perfRes) return true; // Default eligible
    const match = criteriaString.match(/CGPA\s*>=\s*([0-9.]+)/i);
    if (!match) return true;

    const threshold = parseFloat(match[1]);
    const studentCgpa = parseFloat(perfRes.cgpa);
    return studentCgpa >= threshold;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'UPCOMING':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'ONGOING':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title / Action bar */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-extrabold tracking-tight">Placement Cell</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Browse recruitment drives, candiate eligibility, and drive updates.</p>
        </div>
        {canManage && (
          <button
            onClick={handleOpenCreate}
            className="btn-primary py-2.5 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Post New Drive</span>
          </button>
        )}
      </div>

      {/* Drives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {placementsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card p-6 flex flex-col justify-between h-48 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-5 w-3/4 mt-2" />
                <Skeleton className="h-4 w-12" />
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-slate-100 dark:border-slate-800/85">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-7 w-20" />
              </div>
            </div>
          ))
        ) : placements?.length > 0 ? (
          placements.map((job) => {
            const hasApplied = isStudent && job.applications?.length > 0;
            const app = hasApplied ? job.applications[0] : null;
            const eligible = isStudent ? checkEligibility(job.eligibilityCriteria) : true;

            return (
              <div key={job.id} className="glass-card flex flex-col justify-between p-6 relative hover:scale-[1.01] transition-all duration-300">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-[#4338CA] dark:text-[#14B8A6]" /> {job.company}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[9px] px-2 py-0.5 font-bold rounded-full uppercase ${getStatusBadge(job.status)}`}>
                        {job.status}
                      </span>
                      {isStudent && (
                        <span className={`text-[9px] px-2 py-0.5 font-bold border rounded-full uppercase ${
                          app?.status === 'PLACED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : (
                            hasApplied ? 'bg-[#4338CA]/10 text-[#4338CA] border-[#4338CA]/20 dark:bg-[#14B8A6]/10 dark:text-[#14B8A6]' : (
                              eligible ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
                            )
                          )
                        }`}>
                          {hasApplied ? `Applied: ${app.status}` : (eligible ? 'Eligible' : 'Not Eligible')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{job.role}</h3>
                    <p className="text-sm font-semibold text-[#14B8A6]">{job.salaryPackage}</p>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                    <p><strong className="text-slate-700 dark:text-slate-300">Requirements:</strong> {job.requirements}</p>
                    <p><strong className="text-slate-700 dark:text-slate-300">Eligibility:</strong> {job.eligibilityCriteria}</p>
                    {job.mediaUrls?.[0] && (
                      <p className="flex items-center gap-1 mt-1 font-semibold text-[#4338CA] dark:text-[#14B8A6] hover:underline">
                        <LinkIcon className="h-3 w-3" />
                        <a href={job.mediaUrls[0]} target="_blank" rel="noopener noreferrer">View JD Document / Poster</a>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 mt-6 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Closes: {new Date(job.deadline).toLocaleDateString()}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {canManage && (
                      <>
                        <button
                          onClick={() => handleOpenApplications(job.id)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold flex items-center gap-1"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>Applicants</span>
                        </button>
                        <button
                          onClick={() => handleOpenEdit(job)}
                          className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 rounded-lg"
                        >
                          <Edit className="h-3.5 w-3.5 text-slate-500" />
                        </button>
                        <button
                          onClick={() => handleDelete(job.id)}
                          className="p-2 bg-red-500/10 hover:bg-red-500/20 rounded-lg"
                        >
                          <Trash className="h-3.5 w-3.5 text-red-500" />
                        </button>
                      </>
                    )}

                    {isStudent && !hasApplied && eligible && (
                      <button
                        onClick={() => handleOpenApply(job)}
                        className="btn-primary text-[11px] px-4 py-2 flex items-center gap-1 font-bold"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Apply Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-2 text-center py-20 text-slate-400">
            No active placement drives currently open.
          </div>
        )}
      </div>

      {/* Apply Placement Modal */}
      {applyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-sm glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Upload className="h-5 w-5 text-brand-500" /> Apply Recruitment
              </h3>
              <button onClick={() => setApplyModal(false)} className="p-1 hover:bg-slate-800 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handlePostApplication} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Mock Resume Link / Cloudinary PDF URL</label>
                <input
                  type="text"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/demo/image/upload/resume.pdf"
                  required
                  className="glass-input text-xs font-mono"
                />
              </div>
              
              <button
                type="submit"
                disabled={applyMutation.isLoading}
                className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-2"
              >
                {applyMutation.isLoading && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
                <span>Send Application</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Manage Placement Modal (Create/Edit) */}
      {manageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-2 border-b border-slate-850">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-brand-500" />
                <span>{isEditMode ? 'Edit Placement Posting' : 'Post Recruitment Drive'}</span>
              </h3>
              <button onClick={() => setManageModal(false)} className="p-1 hover:bg-slate-800 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleSavePlacement} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Company Name</label>
                <input
                  type="text"
                  value={formValues.company}
                  onChange={(e) => setFormValues(prev => ({ ...prev, company: e.target.value }))}
                  placeholder="Google"
                  required
                  className="glass-input text-xs py-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Job Title / Role</label>
                <input
                  type="text"
                  value={formValues.role}
                  onChange={(e) => setFormValues(prev => ({ ...prev, role: e.target.value }))}
                  placeholder="Software Engineer (SDE-1)"
                  required
                  className="glass-input text-xs py-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Salary Package</label>
                <input
                  type="text"
                  value={formValues.salaryPackage}
                  onChange={(e) => setFormValues(prev => ({ ...prev, salaryPackage: e.target.value }))}
                  placeholder="₹35 LPA"
                  required
                  className="glass-input text-xs py-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Job Requirements</label>
                <textarea
                  value={formValues.requirements}
                  onChange={(e) => setFormValues(prev => ({ ...prev, requirements: e.target.value }))}
                  placeholder="Strong DSA, programming skills..."
                  required
                  rows={2}
                  className="glass-input text-xs py-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Eligibility Criteria</label>
                <input
                  type="text"
                  value={formValues.eligibilityCriteria}
                  onChange={(e) => setFormValues(prev => ({ ...prev, eligibilityCriteria: e.target.value }))}
                  placeholder="CGPA >= 8.0, No active backlogs"
                  required
                  className="glass-input text-xs py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Deadline</label>
                  <input
                    type="date"
                    value={formValues.deadline}
                    onChange={(e) => setFormValues(prev => ({ ...prev, deadline: e.target.value }))}
                    required
                    className="glass-input text-xs py-2"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Status</label>
                  <select
                    value={formValues.status}
                    onChange={(e) => setFormValues(prev => ({ ...prev, status: e.target.value }))}
                    className="glass-input text-xs py-2"
                  >
                    <option value="UPCOMING">Upcoming</option>
                    <option value="ONGOING">Ongoing</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Media/Poster Attachment URL</label>
                <input
                  type="text"
                  value={formValues.mediaUrlInput}
                  onChange={(e) => setFormValues(prev => ({ ...prev, mediaUrlInput: e.target.value }))}
                  placeholder="https://drive.google.com/file/d/..."
                  className="glass-input text-xs py-2"
                />
              </div>

              <button
                type="submit"
                disabled={createMutation.isLoading || updateMutation.isLoading}
                className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-1.5"
              >
                {(createMutation.isLoading || updateMutation.isLoading) && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
                <span>Save Drive Posting</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View Applicants Modal (SPC/Admin Only) */}
      {viewAppsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-brand-500" />
                <span>Job Applicants</span>
              </h3>
              <button onClick={() => setViewAppsModal(false)} className="p-1 hover:bg-slate-800 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            
            <div className="space-y-3">
              {appsLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                </div>
              ) : applications?.length > 0 ? (
                applications.map(app => (
                  <div key={app.id} className="p-4 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">{app.student.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">USN: {app.student.usn} | Phone: {app.student.phone || 'N/A'}</p>
                      {app.resumeUrl && (
                        <p className="text-[10px] text-brand-500 font-semibold flex items-center gap-0.5 mt-1 hover:underline">
                          <FileText className="h-3 w-3" />
                          <a href={app.resumeUrl} target="_blank" rel="noopener noreferrer">Open Student Resume</a>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={app.status}
                        onChange={(e) => updateAppStatusMutation.mutate({ id: app.id, status: e.target.value })}
                        className="bg-[#0F172A] border border-white/10 text-[10px] py-1 px-2.5 rounded-lg text-white font-bold"
                      >
                        <option value="APPLIED">Applied</option>
                        <option value="SHORTLISTED">Shortlisted</option>
                        <option value="REJECTED">Rejected</option>
                        <option value="PLACED">Placed</option>
                      </select>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-10 text-xs text-slate-400 italic">No applications received yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
