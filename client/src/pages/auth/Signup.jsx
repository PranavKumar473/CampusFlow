import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import Logo from '../../components/Logo';
import {
  Mail,
  Lock,
  User,
  Loader2,
  ChevronDown,
  Sun,
  Moon,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Check,
  Building,
  Key
} from 'lucide-react';
import axiosInstance from '../../utils/axios';

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN']),
  usn: z.string().optional(),
  isSPC: z.boolean().default(false),
  isCounsellor: z.boolean().default(false),
});

export default function Signup() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const { theme, toggleTheme } = useThemeStore();
  const [error, setError] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [selectedRole, setSelectedRole] = useState('STUDENT');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'STUDENT',
      usn: '',
      isSPC: false,
      isCounsellor: false,
    }
  });

  // Fetch subjects for teacher assignment on load
  useEffect(() => {
    async function loadSubjects() {
      try {
        const res = await axiosInstance.get('/electives/all-subjects');
        setSubjects(res.data.data);
      } catch (err) {
        console.error('Failed to load subjects:', err);
      }
    }
    loadSubjects();
  }, []);

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setValue('role', role);
  };

  const toggleSubject = (subId) => {
    if (selectedSubjects.includes(subId)) {
      setSelectedSubjects(prev => prev.filter(id => id !== subId));
    } else {
      setSelectedSubjects(prev => [...prev, subId]);
    }
  };

  const onSubmit = async (data) => {
    setError('');
    
    // Custom validation for Student USN
    if (data.role === 'STUDENT' && !data.usn) {
      setError('USN is required for student registration.');
      return;
    }

    try {
      const payload = {
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role,
      };

      if (data.role === 'STUDENT') {
        payload.usn = data.usn;
        payload.isSPC = data.isSPC;
      }

      if (data.role === 'TEACHER') {
        payload.isCounsellor = data.isCounsellor;
        payload.subjectIds = selectedSubjects;
      }

      const res = await axiosInstance.post('/auth/signup', payload);

      const { accessToken, user } = res.data.data;
      setSession(accessToken, user);

      // Redirect to respective dashboard
      if (user.role === 'ADMIN') navigate('/admin/dashboard');
      else if (user.role === 'TEACHER') navigate('/teacher/dashboard');
      else if (user.role === 'STUDENT') navigate('/student/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] dark:bg-[#020617] transition-colors duration-300">
      
      {/* LEFT PANEL: Branding */}
      <div className="hidden md:flex md:w-5/12 bg-[#0F172A] relative overflow-hidden flex-col justify-between p-12 text-white">
        <div className="absolute top-0 left-0 w-full h-full bg-dark-gradient -z-10" />
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#4338CA]/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#14B8A6]/20 rounded-full blur-[100px] animate-pulse" />

        <div>
          <Logo size="lg" className="text-white" />
        </div>

        <div className="my-auto space-y-6 max-w-md">
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight text-white">
            Join the MCA <br />
            <span className="text-campus-gradient">Academic Portal.</span>
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            Create an account to access courses, marks, elective registrations, and counsellor features.
          </p>
        </div>

        <div className="text-slate-500 text-xs">
          © {new Date().getFullYear()} CampusFlow System Inc. All rights reserved.
        </div>
      </div>

      {/* RIGHT PANEL: Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative overflow-y-auto bg-[#F8FAFC] dark:bg-[#020617] transition-colors duration-300">
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-[#4338CA]/10 rounded-full blur-[80px] dark:bg-[#4338CA]/5 pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[#14B8A6]/10 rounded-full blur-[80px] dark:bg-[#14B8A6]/5 pointer-events-none" />

        <div className="absolute top-6 right-6 z-10">
          <button
            onClick={toggleTheme}
            className="p-3 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-white/5 rounded-2xl shadow-sm text-slate-500 dark:text-slate-400 hover:text-[#4338CA] dark:hover:text-[#14B8A6] transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>

        <div className="w-full max-w-lg space-y-6 z-10 py-10">
          <div className="glass-card p-8 border border-white/20 dark:border-white/5 shadow-2xl relative">
            <div className="space-y-1.5 mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Create Portal Account
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Fill in the details to setup your academic profile
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              
              {/* Role Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Access Role</label>
                <div className="grid grid-cols-3 gap-2">
                  {['STUDENT', 'TEACHER', 'ADMIN'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleChange(r)}
                      className={`py-3 rounded-xl border text-xs font-bold transition-all ${
                        selectedRole === r
                          ? 'bg-campus-gradient text-white border-transparent shadow-lg'
                          : 'bg-white/40 dark:bg-[#0f172a]/60 border-[#E2E8F0] dark:border-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      {r.charAt(0) + r.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <User className="h-4.5 w-4.5" />
                  </span>
                  <input
                    type="text"
                    {...register('name')}
                    className="glass-input pl-10 text-sm"
                    placeholder="John Doe"
                    required
                  />
                </div>
                {errors.name && (
                  <span className="text-red-500 text-[10px] font-semibold">{errors.name.message}</span>
                )}
              </div>

              {/* USN (Only for Students) */}
              {selectedRole === 'STUDENT' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">University Seat Number (USN)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <Key className="h-4.5 w-4.5" />
                    </span>
                    <input
                      type="text"
                      {...register('usn')}
                      className="glass-input pl-10 text-sm font-mono uppercase"
                      placeholder="1RV25MC001"
                      required
                    />
                  </div>
                  {errors.usn && (
                    <span className="text-red-500 text-[10px] font-semibold">{errors.usn.message}</span>
                  )}
                </div>
              )}

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail className="h-4.5 w-4.5" />
                  </span>
                  <input
                    type="email"
                    {...register('email')}
                    className="glass-input pl-10 text-sm"
                    placeholder="name@rvce.edu.in"
                    required
                  />
                </div>
                {errors.email && (
                  <span className="text-red-500 text-[10px] font-semibold">{errors.email.message}</span>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Lock className="h-4.5 w-4.5" />
                  </span>
                  <input
                    type="password"
                    {...register('password')}
                    className="glass-input pl-10 text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>
                {errors.password && (
                  <span className="text-red-500 text-[10px] font-semibold">{errors.password.message}</span>
                )}
              </div>

              {/* Student Coordinator (SPC) Checkbox */}
              {selectedRole === 'STUDENT' && (
                <label className="flex items-center gap-3 p-3 bg-white/20 dark:bg-slate-900/40 border border-slate-200 dark:border-white/5 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-all select-none">
                  <input
                    type="checkbox"
                    {...register('isSPC')}
                    className="h-4 w-4 text-[#4338CA] focus:ring-indigo-500 border-slate-300 rounded"
                  />
                  <div>
                    <p className="text-xs font-bold">Placement Coordinator (SPC)</p>
                    <p className="text-[10px] text-slate-400">Allows posting upcoming placement drives and announcements.</p>
                  </div>
                </label>
              )}

              {/* Teacher Extra: Subjects & Counsellor */}
              {selectedRole === 'TEACHER' && (
                <div className="space-y-4">
                  {/* Counsellor flag */}
                  <label className="flex items-center gap-3 p-3 bg-white/20 dark:bg-slate-900/40 border border-slate-200 dark:border-white/5 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-all select-none">
                    <input
                      type="checkbox"
                      {...register('isCounsellor')}
                      className="h-4 w-4 text-[#4338CA] focus:ring-indigo-500 border-slate-300 rounded"
                    />
                    <div>
                      <p className="text-xs font-bold">Act as Student Counsellor</p>
                      <p className="text-[10px] text-slate-400">Allows selecting students and logging counselling notes.</p>
                    </div>
                  </label>

                  {/* Subjects Multi-select */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Subjects Taught</label>
                    <div className="max-h-40 overflow-y-auto border border-[#E2E8F0] dark:border-white/5 rounded-xl p-2.5 space-y-1.5 bg-white/20 dark:bg-slate-950/20">
                      {subjects.map(s => {
                        const isSelected = selectedSubjects.includes(s.id);
                        return (
                          <div
                            key={s.id}
                            onClick={() => toggleSubject(s.id)}
                            className={`flex items-center justify-between p-2 rounded-lg cursor-pointer text-xs font-semibold transition-all ${
                              isSelected
                                ? 'bg-[#4338CA]/15 text-[#4338CA] dark:text-[#14B8A6] border border-[#4338CA]/30'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-900/40 border border-transparent'
                            }`}
                          >
                            <span>{s.name} ({s.code})</span>
                            {isSelected && <Check className="h-4 w-4" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 btn-primary flex items-center justify-center gap-2 text-sm font-bold"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-xs">
              <span className="text-slate-400 font-semibold">Already have an account? </span>
              <Link to="/login" className="text-[#4338CA] dark:text-[#14B8A6] font-bold hover:underline">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
