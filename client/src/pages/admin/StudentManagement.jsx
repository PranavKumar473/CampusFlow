import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import axiosInstance from '../../utils/axios';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Upload,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { SkeletonTable } from '../../components/Skeleton';

const studentSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.').optional().or(z.literal('')),
  usn: z.string().min(3, 'USN must be at least 3 characters.'),
  phone: z.string().optional(),
  personalEmail: z.string().optional(),
  address: z.string().optional(),
  departmentId: z.string().min(1, 'Please select a department.'),
  semester: z.string().transform((v) => parseInt(v, 10)),
  isSPC: z.boolean().default(false),
});

export default function StudentManagement() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  
  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');

  // Fetch departments
  const { data: deptsRes } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await axiosInstance.get('/courses/departments');
      return res.data.data;
    }
  });

  // Fetch students
  const { data: studentsRes, isLoading } = useQuery({
    queryKey: ['students', page, search, departmentFilter, semesterFilter],
    queryFn: async () => {
      const res = await axiosInstance.get('/students', {
        params: {
          page,
          search,
          departmentId: departmentFilter,
          semester: semesterFilter,
          limit: 10
        }
      });
      return res.data;
    }
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      usn: '',
      phone: '',
      personalEmail: '',
      address: '',
      departmentId: '',
      semester: '1',
      isSPC: false,
    }
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => axiosInstance.post('/auth/register', { ...data, role: 'STUDENT' }),
    onSuccess: () => {
      queryClient.invalidateQueries(['students']);
      setModalOpen(false);
      reset();
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Failed to create student.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => axiosInstance.put(`/students/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['students']);
      setModalOpen(false);
      setEditingStudent(null);
      reset();
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Failed to update student.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => axiosInstance.delete(`/students/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['students']);
    }
  });

  const bulkImportMutation = useMutation({
    mutationFn: (data) => axiosInstance.post('/students/bulk-import', { students: data }),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['students']);
      setImportOpen(false);
      setCsvText('');
      alert(res.data.message || 'Bulk import completed.');
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Bulk import failed.');
    }
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingStudent(null);
    reset({
      name: '',
      email: '',
      password: '',
      usn: '',
      phone: '',
      personalEmail: '',
      address: '',
      departmentId: deptsRes?.[0]?.id || '',
      semester: '1',
      isSPC: false,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    reset({
      name: student.name,
      email: student.user?.email || '',
      password: '',
      usn: student.usn,
      phone: student.phone || '',
      personalEmail: student.personalEmail || '',
      address: student.address || '',
      departmentId: student.departmentId || '',
      semester: student.semester.toString(),
      isSPC: student.isSPC,
    });
    setModalOpen(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleFormSubmit = (data) => {
    if (editingStudent) {
      updateMutation.mutate({ id: editingStudent.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleBulkImport = (e) => {
    e.preventDefault();
    if (!csvText.trim()) return;

    // Parse CSV Text: name,email,usn,phone,personalEmail,departmentCode,semester
    const lines = csvText.split('\n').filter(l => l.trim() !== '');
    const header = lines[0].split(',').map(h => h.trim().toLowerCase());
    const parsed = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const studentObj = {};
      header.forEach((h, index) => {
        studentObj[h] = values[index];
      });
      parsed.push(studentObj);
    }

    bulkImportMutation.mutate(parsed);
  };

  const students = studentsRes?.data || [];
  const pagination = studentsRes?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-6">
      
      {/* Title & Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold tracking-tight">Student Registry</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Create, import, and manage student accounts and elective details.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setImportOpen(true)}
            className="px-3.5 py-2 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-900/50"
          >
            <Upload className="h-4 w-4" />
            <span>CSV Import</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="btn-primary py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="glass-card p-4 flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 inset-y-0 my-auto h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search student name, email, or USN..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-205 dark:border-white/5 text-xs outline-none"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <select
            value={departmentFilter}
            onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}
            className="flex-1 sm:flex-initial bg-[#0F172A] border border-white/5 text-xs rounded-xl p-2 text-white font-bold"
          >
            <option value="">All Departments</option>
            {deptsRes?.map(d => (
              <option key={d.id} value={d.id}>{d.code}</option>
            ))}
          </select>

          <select
            value={semesterFilter}
            onChange={(e) => { setSemesterFilter(e.target.value); setPage(1); }}
            className="flex-1 sm:flex-initial bg-[#0F172A] border border-white/5 text-xs rounded-xl p-2 text-white font-bold"
          >
            <option value="">All Semesters</option>
            {['1', '2', '3', '4'].map(sem => (
              <option key={sem} value={sem}>Sem {sem}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Student Table */}
      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <SkeletonTable rows={5} cols={6} />
          </div>
        ) : students.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Student Info</th>
                  <th>USN</th>
                  <th>Section</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>SPC?</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-950/20">
                    <td>
                      <div>
                        <p className="font-bold text-xs">{student.name}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{student.user?.email}</p>
                      </div>
                    </td>
                    <td className="font-mono text-xs font-bold">{student.usn}</td>
                    <td className="font-semibold">Section {student.section}</td>
                    <td>{student.department?.code || 'N/A'}</td>
                    <td>Semester {student.semester}</td>
                    <td>
                      {student.isSPC ? (
                        <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold px-2 py-0.5 rounded-full uppercase">SPC Coordinator</span>
                      ) : (
                        <span className="text-[8px] text-slate-500">No</span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(student)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 rounded-lg"
                        >
                          <Edit2 className="h-3.5 w-3.5 text-slate-500" />
                        </button>
                        <button
                          onClick={() => handleDelete(student.id)}
                          className="p-1.5 bg-red-500/10 hover:bg-red-500/20 rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-20 text-slate-400 text-sm">No student records mapped yet.</div>
        )}

        {/* Pagination controls */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/40 flex items-center justify-between">
            <span className="text-xs text-slate-400 font-bold">Page {page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                disabled={page === pagination.totalPages}
                onClick={() => setPage(prev => Math.min(prev + 1, pagination.totalPages))}
                className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Save Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-2 border-b border-slate-850">
              <h3 className="font-bold text-lg flex items-center gap-1.5">
                <Sparkles className="h-5 w-5 text-brand-500" />
                <span>{editingStudent ? 'Edit Student Details' : 'Add New Student'}</span>
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 hover:bg-slate-800 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-3.5">
              
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Full Name</label>
                <input type="text" {...register('name')} placeholder="Pranav Kumar" className="glass-input text-xs py-2" required />
                {errors.name && <p className="text-red-500 text-[10px]">{errors.name.message}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Email Address</label>
                <input type="email" {...register('email')} placeholder="student.pranav@rvce.edu.in" className="glass-input text-xs py-2" required />
                {errors.email && <p className="text-red-500 text-[10px]">{errors.email.message}</p>}
              </div>

              {!editingStudent && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Password</label>
                  <input type="password" {...register('password')} placeholder="password123" className="glass-input text-xs py-2" required />
                  {errors.password && <p className="text-red-500 text-[10px]">{errors.password.message}</p>}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">USN</label>
                <input type="text" {...register('usn')} placeholder="1RV25MC001" className="glass-input text-xs py-2 uppercase font-mono" required />
                {errors.usn && <p className="text-red-500 text-[10px]">{errors.usn.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Department</label>
                  <select {...register('departmentId')} className="glass-input text-xs py-2">
                    {deptsRes?.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Semester</label>
                  <select {...register('semester')} className="glass-input text-xs py-2">
                    {['1', '2', '3', '4'].map(sem => (
                      <option key={sem} value={sem}>Sem {sem}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Phone</label>
                  <input type="text" {...register('phone')} placeholder="+91 XXXXX XXXXX" className="glass-input text-xs py-2" />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Personal Email</label>
                  <input type="email" {...register('personalEmail')} placeholder="personal@gmail.com" className="glass-input text-xs py-2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Home Address</label>
                <input type="text" {...register('address')} placeholder="123 Hostels, Bangalore" className="glass-input text-xs py-2" />
              </div>

              <label className="flex items-center gap-2 p-2 bg-white/5 border border-white/5 rounded-xl cursor-pointer hover:bg-white/10 transition-all select-none">
                <input type="checkbox" {...register('isSPC')} className="h-4 w-4 text-[#4338CA] focus:ring-indigo-500 rounded" />
                <span className="text-xs font-bold">Assign Student Placement Coordinator (SPC) Role</span>
              </label>

              <button
                type="submit"
                disabled={createMutation.isLoading || updateMutation.isLoading}
                className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-1.5"
              >
                {(createMutation.isLoading || updateMutation.isLoading) && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Student Record</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-lg flex items-center gap-1.5">
                <Upload className="h-5 w-5 text-brand-500" />
                <span>Bulk Import CSV</span>
              </h3>
              <button onClick={() => setImportOpen(false)} className="p-1 hover:bg-slate-800 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleBulkImport} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">CSV Formatted Text</label>
                <p className="text-[10px] text-slate-500">Headers: <code className="bg-slate-800 px-1 py-0.5 rounded text-slate-300">name,email,usn,phone,personalEmail,departmentCode,semester</code></p>
                <textarea
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="name,email,usn,phone,personalEmail,departmentCode,semester&#10;John Doe,john@rvce.edu.in,1RV25MC099,+91 99999 99999,personal@gmail.com,MCA,2"
                  rows={6}
                  required
                  className="w-full bg-[#0F172A] border border-white/10 rounded-xl p-3 text-xs font-mono text-white outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={bulkImportMutation.isLoading}
                className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-1.5"
              >
                {bulkImportMutation.isLoading && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
                <span>Import Student Records</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
