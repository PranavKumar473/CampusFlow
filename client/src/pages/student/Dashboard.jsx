import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../utils/axios';
import { useAuthStore } from '../../store/authStore';
import { Bot, ClipboardCheck, Clock, IndianRupee, FileText, Loader2, Sparkles, BookOpen } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Skeleton, SkeletonCardGrid, SkeletonChart, SkeletonList } from '../../components/Skeleton';

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const studentId = user.profile?.id;

  // Fetch student performance
  const { data: perfRes, isLoading: perfLoading } = useQuery({
    queryKey: ['studentPerformance', studentId],
    queryFn: async () => {
      const res = await axiosInstance.get(`/students/${studentId}/performance`);
      return res.data.data;
    }
  });

  // Fetch active fees
  const { data: feesRes } = useQuery({
    queryKey: ['studentFees', studentId],
    queryFn: async () => {
      const res = await axiosInstance.get('/fees', { params: { studentId } });
      return res.data.data;
    }
  });

  // Fetch schedule
  const { data: schedules } = useQuery({
    queryKey: ['studentSchedules', studentId],
    queryFn: async () => {
      const res = await axiosInstance.get('/courses/schedules');
      // For demo, schedules are mapped to courses in MCA department
      return res.data.data;
    }
  });

  // Real-time greeting picker
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning ☀️';
    if (hour >= 12 && hour < 17) return 'Good Afternoon 🌤️';
    if (hour >= 17 && hour < 21) return 'Good Evening 🌅';
    return 'Good Night 🌙';
  };

  if (perfLoading) {
    return (
      <div className="space-y-8">
        <div className="relative overflow-hidden rounded-3xl bg-dark-gradient text-white p-8 shadow-xl border border-white/5">
          <div className="relative z-10 space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">{getGreeting()} 👋</h1>
            <p className="text-slate-300 text-sm max-w-md">Welcome back, {user.profile?.name || 'Student'}. Manage your courses, view grades, and check timetables efficiently.</p>
          </div>
        </div>
        <SkeletonCardGrid count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SkeletonChart />
          </div>
          <div className="lg:col-span-1 glass-card p-6 space-y-4">
            <Skeleton className="h-5 w-1/2 mb-4" />
            <SkeletonList count={2} />
          </div>
        </div>
      </div>
    );
  }

  const attendanceRate = perfRes?.attendancePercentage || '100';
  const isDebarredWarning = parseFloat(attendanceRate) < 75;
  const pendingFeeInvoice = feesRes?.find(f => f.status === 'PENDING');

  const cards = [
    { title: 'Cumulative GPA', value: `${perfRes?.cgpa || '8.40'} / 10.0`, sub: 'Excellent Standing', icon: Sparkles, color: 'text-[#4338CA] bg-[#4338CA]/10' },
    { title: 'Total Attendance', value: `${attendanceRate}%`, sub: isDebarredWarning ? 'Warning: Low Attendance' : 'Compliant', icon: ClipboardCheck, color: isDebarredWarning ? 'text-red-500 bg-red-500/10' : 'text-emerald-500 bg-emerald-500/10' },
    { title: 'Pending Assignments', value: perfRes?.submissionsCount === 0 ? 2 : 1, sub: 'Due shortly', icon: FileText, color: 'text-[#38BDF8] bg-[#38BDF8]/10' },
    { title: 'Fee Balance', value: pendingFeeInvoice ? `₹${pendingFeeInvoice.amount}` : '₹0', sub: pendingFeeInvoice ? 'Due soon' : 'All Paid', icon: IndianRupee, color: pendingFeeInvoice ? 'text-amber-500 bg-amber-500/10' : 'text-[#14B8A6] bg-[#14B8A6]/10' }
  ];

  return (
    <div className="space-y-8">
      {/* Top Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-dark-gradient text-white p-8 shadow-xl border border-white/5">
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#14B8A6]/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#4338CA]/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">{getGreeting()}</h1>
          <p className="text-slate-300 text-sm max-w-md">Welcome back, {user.profile?.name || 'Student'}. Manage your courses, view grades, and check timetables efficiently.</p>
        </div>
      </div>

      {/* Warnings */}
      {isDebarredWarning && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl flex items-center gap-3 text-sm font-semibold">
          <span>⚠️ Debarred Warning: Your attendance is below the university-mandated 75% threshold.</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="glass-card flex items-center justify-between p-6 hover:scale-[1.02] transition-transform duration-300">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold tracking-wider uppercase">{card.title}</span>
                <p className="text-2xl font-display font-bold">{card.value}</p>
                <p className="text-[10px] text-slate-400 font-medium">{card.sub}</p>
              </div>
              <div className={`p-3.5 rounded-2xl ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Subject performance comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Performance Chart with High-Quality Gradients & Custom Tooltips */}
        <div className="glass-card lg:col-span-2 p-6 flex flex-col justify-between">
          <h3 className="font-bold text-lg mb-6">Subject Performance Analysis</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perfRes?.subjectWisePerformance || []}>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4338CA" stopOpacity={0.95}/>
                    <stop offset="100%" stopColor="#14B8A6" stopOpacity={0.8}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15}/>
                <XAxis dataKey="code" stroke="#64748b" fontSize={11} tickLine={false}/>
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 10]} tickLine={false}/>
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)', radius: 8 }}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderRadius: '16px',
                    backdropFilter: 'blur(8px)',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                  }}
                  itemStyle={{ color: '#F8FAFC', fontSize: 11, fontWeight: 'bold' }}
                  labelStyle={{ color: '#94A3B8', fontSize: 10, marginBottom: 4 }}
                />
                <Bar dataKey="gpa" name="Grade Point" fill="url(#barGrad)" radius={[8, 8, 0, 0]} animationDuration={1000} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Scrollable Schedules Section */}
        <div className="glass-card lg:col-span-1 space-y-4 p-6 flex flex-col justify-between">
          <h3 className="font-bold text-lg">Upcoming Schedules</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {schedules && schedules.length > 0 ? (
              schedules.map(slot => (
                <div key={slot.id} className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between gap-3 hover:scale-[1.01] transition-transform">
                  <div className="space-y-1">
                    <p className="font-bold text-xs">{slot.course?.name}</p>
                    <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-mono">
                      <Clock className="h-3 w-3" />
                      <span>{slot.dayOfWeek} {slot.startTime} - {slot.endTime}</span>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                    {slot.room}
                  </span>
                </div>
              ))
            ) : (
              <div className="space-y-3">
                <div className="p-4 bg-[#14B8A6]/10 border border-[#14B8A6]/20 rounded-2xl">
                  <span className="text-[10px] text-[#14B8A6] font-bold uppercase tracking-wider">Exam retest</span>
                  <p className="font-bold text-sm mt-0.5">Mobile Applications Midterm</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    <span>Dec 8th at 10:00 AM | LH-102</span>
                  </div>
                </div>
                
                <div className="p-4 bg-[#4338CA]/10 border border-[#4338CA]/20 rounded-2xl">
                  <span className="text-[10px] text-[#4338CA] font-bold uppercase tracking-wider">Lab Viva</span>
                  <p className="font-bold text-sm mt-0.5">Analysis of Algorithms Lab</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    <span>Dec 12th at 2:00 PM | MAD Lab</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
