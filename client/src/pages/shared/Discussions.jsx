import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import axiosInstance from '../../utils/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Plus, Send, X, Users, BookOpen, Loader2, Edit2, Trash2, ShieldAlert, Paperclip, MoreVertical, CheckCircle2 } from 'lucide-react';

export default function Discussions() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const chatEndRef = useRef(null);

  const [activeGroupId, setActiveGroupId] = useState('');
  const [createModal, setCreateModal] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '', description: '', departmentId: '', courseId: '', groupType: 'CUSTOM', memberIds: [] });
  const [typedMessage, setTypedMessage] = useState('');

  // Media upload fields (mock for demo or link prompt)
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState('TEXT');
  const [showMediaInput, setShowMediaInput] = useState(false);

  // Message Editing state
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedText, setEditedText] = useState('');

  // Member Pool state (for selective/section/elective member additions)
  const [memberPool, setMemberPool] = useState({ students: [], teachers: [] });
  const [filterSection, setFilterSection] = useState('');
  const [filterSubject, setFilterSubject] = useState('');

  // Load member pool based on filters
  const loadMemberPool = async () => {
    try {
      const params = {};
      if (filterSection) params.section = filterSection;
      if (filterSubject) params.subjectId = filterSubject;
      const res = await axiosInstance.get('/discussions/members-pool', { params });
      setMemberPool(res.data.data);
    } catch (err) {
      console.error('Failed to load member pool:', err);
    }
  };

  useEffect(() => {
    if (createModal) {
      loadMemberPool();
    }
  }, [createModal, filterSection, filterSubject]);

  // Fetch departments & courses for link dropdowns
  const { data: depts } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await axiosInstance.get('/courses/departments');
      return res.data.data;
    }
  });

  const { data: courses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const res = await axiosInstance.get('/courses');
      return res.data.data;
    }
  });

  const { data: subjects } = useQuery({
    queryKey: ['electiveSubjects'],
    queryFn: async () => {
      const res = await axiosInstance.get('/electives');
      // Electives query returns grouped electives. Let's flatten them.
      const raw = res.data.data;
      const flat = [];
      Object.keys(raw).forEach(grpName => {
        flat.push(...raw[grpName]);
      });
      return flat;
    }
  });

  // Fetch groups eligible for this user
  const { data: groups, isLoading: groupsLoading } = useQuery({
    queryKey: ['discussionGroups'],
    queryFn: async () => {
      const res = await axiosInstance.get('/discussions');
      return res.data.data;
    }
  });

  // Automatically select first group on load
  useEffect(() => {
    if (groups && groups.length > 0 && !activeGroupId) {
      setActiveGroupId(groups[0].id);
    }
  }, [groups, activeGroupId]);

  // Fetch messages inside selected group
  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ['discussionMessages', activeGroupId],
    enabled: !!activeGroupId,
    refetchInterval: 3000, // Poll database every 3 seconds for new chat entries
    queryFn: async () => {
      const res = await axiosInstance.get(`/discussions/${activeGroupId}/messages`);
      return res.data.data;
    }
  });

  // Scroll to bottom when messages list updates
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Mutations
  const createGroupMutation = useMutation({
    mutationFn: (data) => axiosInstance.post('/discussions', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['discussionGroups']);
      setCreateModal(false);
      setNewGroup({ name: '', description: '', departmentId: '', courseId: '', groupType: 'CUSTOM', memberIds: [] });
      setFilterSection('');
      setFilterSubject('');
      setActiveGroupId(res.data.data.id);
    }
  });

  const sendMessageMutation = useMutation({
    mutationFn: (data) => axiosInstance.post(`/discussions/${activeGroupId}/messages`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['discussionMessages', activeGroupId]);
      setTypedMessage('');
      setMediaUrl('');
      setMediaType('TEXT');
      setShowMediaInput(false);
    }
  });

  const editMessageMutation = useMutation({
    mutationFn: ({ messageId, content }) => axiosInstance.put(`/discussions/${activeGroupId}/messages/${messageId}`, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries(['discussionMessages', activeGroupId]);
      setEditingMessageId(null);
      setEditedText('');
    }
  });

  const deleteForEveryoneMutation = useMutation({
    mutationFn: (messageId) => axiosInstance.delete(`/discussions/${activeGroupId}/messages/${messageId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['discussionMessages', activeGroupId]);
    }
  });

  const deleteForMeMutation = useMutation({
    mutationFn: (messageId) => axiosInstance.post(`/discussions/${activeGroupId}/messages/${messageId}/delete-for-me`),
    onSuccess: () => {
      queryClient.invalidateQueries(['discussionMessages', activeGroupId]);
    }
  });

  const activeGroup = groups?.find(g => g.id === activeGroupId);

  const handleOpenCreate = () => {
    setNewGroup({ name: '', description: '', departmentId: '', courseId: '', groupType: 'CUSTOM', memberIds: [] });
    setCreateModal(true);
  };

  const handleCreateGroup = (e) => {
    e.preventDefault();
    if (!newGroup.name.trim()) return;
    createGroupMutation.mutate(newGroup);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if ((!typedMessage.trim() && !mediaUrl.trim()) || !activeGroupId) return;

    sendMessageMutation.mutate({
      content: typedMessage.trim(),
      mediaUrl: mediaUrl.trim() || null,
      mediaType: mediaUrl.trim() ? mediaType : 'TEXT'
    });
  };

  const handleToggleMember = (userId) => {
    setNewGroup(prev => {
      const exists = prev.memberIds.includes(userId);
      const updated = exists ? prev.memberIds.filter(id => id !== userId) : [...prev.memberIds, userId];
      return { ...prev, memberIds: updated };
    });
  };

  const handleSelectAllStudents = () => {
    const allIds = memberPool.students.map(s => s.userId);
    setNewGroup(prev => ({
      ...prev,
      memberIds: [...new Set([...prev.memberIds, ...allIds])]
    }));
  };

  const handleClearAllSelected = () => {
    setNewGroup(prev => ({ ...prev, memberIds: [] }));
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-500/10 text-red-400 border border-red-500/20';
      case 'TEACHER': return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
      default: return 'bg-[#4338CA]/10 text-[#4338CA] dark:text-[#14B8A6] border border-[#4338CA]/20';
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6 overflow-hidden">
      
      {/* 1. Left List of Groups */}
      <div className="w-80 glass-panel rounded-2xl flex flex-col overflow-hidden border border-slate-200/50 dark:border-slate-800/40">
        <div className="p-4 border-b border-slate-200/50 dark:border-slate-800/40 flex items-center justify-between">
          <h2 className="font-display font-bold text-base flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-brand-500" />
            <span>Discussion Rooms</span>
          </h2>
          <button
            onClick={handleOpenCreate}
            className="p-1.5 bg-brand-500 text-white rounded-lg hover:bg-[#4338CA] transition-all"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Groups scrollable lists */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {groupsLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
            </div>
          ) : groups?.length > 0 ? (
            groups.map(g => {
              const isSelected = g.id === activeGroupId;
              return (
                <div
                  key={g.id}
                  onClick={() => {
                    setActiveGroupId(g.id);
                    setTypedMessage('');
                    setEditingMessageId(null);
                    setShowMediaInput(false);
                  }}
                  className={`p-3 rounded-xl cursor-pointer transition-all flex items-start gap-3 ${
                    isSelected
                      ? 'bg-[#4338CA]/15 border border-[#4338CA]/30'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-900/60 border border-transparent'
                  }`}
                >
                  <div className="p-2 bg-brand-500/10 text-brand-500 rounded-lg">
                    <Users className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs truncate">{g.name}</h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{g.description || 'No description.'}</p>
                    <div className="flex items-center gap-1 mt-1.5">
                      <span className="text-[8px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded-full font-bold uppercase">
                        {g.groupType}
                      </span>
                      {g.course && (
                        <span className="text-[8px] px-1.5 py-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-full font-bold">
                          {g.course.code}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center py-10 text-xs text-slate-500">No rooms active.</p>
          )}
        </div>
      </div>

      {/* 2. Right Chat Feed */}
      <div className="flex-1 glass-card p-0 flex flex-col overflow-hidden border-glow">
        {activeGroup ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header info */}
            <div className="p-4 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">{activeGroup.name}</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">{activeGroup.description || 'Discussion board.'}</p>
              </div>
              <div className="flex items-center gap-1.5 text-[9px] text-brand-400 font-bold bg-brand-500/10 px-2 py-0.5 rounded-full border border-brand-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-ping"></span>
                <span>LIVE SYNCING</span>
              </div>
            </div>

            {/* Messages feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/10 dark:bg-slate-950/20 mesh-gradient">
              {messagesLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                </div>
              ) : messages?.length > 0 ? (
                messages.map(msg => {
                  const isMe = msg.sender.id === user.id;
                  const isEditing = editingMessageId === msg.id;

                  return (
                    <div key={msg.id} className={`flex gap-3 max-w-[80%] relative group ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
                      <img
                        src={msg.sender.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${msg.sender.email}`}
                        alt="Avatar"
                        className="h-8 w-8 rounded-lg bg-brand-100 border border-brand-500/20"
                      />
                      
                      <div className="space-y-1 text-left">
                        <div className={`flex items-center gap-1.5 ${isMe ? 'justify-end' : ''}`}>
                          <span className="font-bold text-[11px]">{msg.sender.name}</span>
                          <span className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase ${getRoleBadge(msg.sender.role)}`}>
                            {msg.sender.role}
                          </span>
                          <span className="text-[8px] text-slate-500">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {msg.isEdited && <span className="text-[8px] text-slate-500 italic">(edited)</span>}
                        </div>

                        <div className={`p-3 rounded-2xl text-xs leading-relaxed relative ${
                          isMe
                            ? 'bg-[#4338CA] text-white rounded-tr-none shadow-md shadow-indigo-500/10'
                            : 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-tl-none shadow-sm'
                        } ${msg.isDeleted ? 'italic text-slate-400 bg-slate-100/50 dark:bg-slate-950/20' : ''}`}>
                          
                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                value={editedText}
                                onChange={(e) => setEditedText(e.target.value)}
                                className="w-full bg-[#0F172A] text-white border border-white/10 rounded-lg p-2 text-xs outline-none"
                                rows={2}
                              />
                              <div className="flex gap-2 justify-end">
                                <button
                                  onClick={() => setEditingMessageId(null)}
                                  className="text-[10px] text-slate-400 font-bold hover:underline"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => editMessageMutation.mutate({ messageId: msg.id, content: editedText })}
                                  className="text-[10px] text-white font-bold hover:underline"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p>{msg.content}</p>

                              {/* Render media attachments */}
                              {msg.mediaUrl && (
                                <div className="mt-2.5 max-w-sm rounded-lg overflow-hidden border border-white/5 bg-slate-950/20">
                                  {msg.mediaType === 'IMAGE' && (
                                    <img src={msg.mediaUrl} alt="Attached Media" className="max-h-48 w-full object-cover" />
                                  )}
                                  {msg.mediaType === 'AUDIO' && (
                                    <audio src={msg.mediaUrl} controls className="w-full p-1" />
                                  )}
                                  {msg.mediaType === 'FILE' && (
                                    <a
                                      href={msg.mediaUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 p-2 text-[10px] text-[#4338CA] dark:text-[#14B8A6] hover:underline font-bold"
                                    >
                                      <Paperclip className="h-4 w-4" />
                                      <span>Download Attachment File</span>
                                    </a>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* Dropdown Menu Trigger on Hover */}
                      {!msg.isDeleted && !isEditing && (
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-0 -right-8 h-full flex items-center">
                          <div className="relative">
                            <button
                              onClick={() => {
                                const action = window.prompt("Type 'edit' to modify, 'delete-me' to delete for you, or 'delete-all' to delete for everyone:");
                                if (action === 'edit' && isMe) {
                                  setEditingMessageId(msg.id);
                                  setEditedText(msg.content);
                                } else if (action === 'delete-all' && isMe) {
                                  deleteForEveryoneMutation.mutate(msg.id);
                                } else if (action === 'delete-me') {
                                  deleteForMeMutation.mutate(msg.id);
                                }
                              }}
                              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg"
                            >
                              <MoreVertical className="h-3.5 w-3.5 text-slate-400" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-20 text-slate-500 text-xs italic">
                  Be the first to post a doubt or ask a question!
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Media URL Input panel */}
            {showMediaInput && (
              <div className="p-3 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 space-y-2">
                <div className="flex gap-2">
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value)}
                    className="bg-[#0F172A] border border-white/10 text-xs rounded-xl p-2 text-white font-bold"
                  >
                    <option value="IMAGE">Image</option>
                    <option value="AUDIO">Audio</option>
                    <option value="FILE">Document / File</option>
                  </select>
                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://cloudinary.com/demo.jpg"
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 text-xs outline-none"
                  />
                  <button onClick={() => setShowMediaInput(false)} className="p-2 hover:bg-slate-250 dark:hover:bg-slate-850 rounded-lg">
                    <X className="h-4.5 w-4.5 text-slate-400" />
                  </button>
                </div>
              </div>
            )}

            {/* Input Send form */}
            <form onSubmit={handleSend} className="p-3 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMediaInput(!showMediaInput)}
                className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl transition-all"
              >
                <Paperclip className="h-4.5 w-4.5 text-slate-500" />
              </button>

              <input
                type="text"
                value={typedMessage}
                onChange={(e) => setTypedMessage(e.target.value)}
                placeholder="Type a doubt or clarify questions..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 outline-none text-xs"
              />
              <button
                type="submit"
                disabled={(!typedMessage.trim() && !mediaUrl.trim()) || sendMessageMutation.isLoading}
                className="p-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-all disabled:opacity-50"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
            <MessageSquare className="h-12 w-12 mb-3 text-slate-400" />
            <p className="text-sm font-semibold">No active room selected</p>
            <p className="text-xs text-slate-400">Choose a discussion group from the panel on the left to start chatting.</p>
          </div>
        )}
      </div>

      {/* 3. Create Group Modal */}
      {createModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg glass-panel rounded-2xl border border-white/20 shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-brand-500" /> Create doubt Group
              </h3>
              <button onClick={() => setCreateModal(false)} className="p-1 hover:bg-slate-800 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Group Name</label>
                  <input
                    type="text"
                    value={newGroup.name}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="MAD Project doubt Board"
                    required
                    className="glass-input text-xs py-2"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Group Type</label>
                  <select
                    value={newGroup.groupType}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, groupType: e.target.value }))}
                    className="glass-input text-xs py-2"
                  >
                    <option value="CUSTOM">Custom Group</option>
                    <option value="SECTION_A">Section A</option>
                    <option value="SECTION_B">Section B</option>
                    <option value="ELECTIVE">Elective Group</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Description</label>
                <input
                  type="text"
                  value={newGroup.description}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Post doubts here."
                  className="glass-input text-xs py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Link Department</label>
                  <select
                    value={newGroup.departmentId}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, departmentId: e.target.value }))}
                    className="glass-input text-xs py-2"
                  >
                    <option value="">No Department Link</option>
                    {depts?.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Link Course</label>
                  <select
                    value={newGroup.courseId}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, courseId: e.target.value }))}
                    className="glass-input text-xs py-2"
                  >
                    <option value="">No Course Link</option>
                    {courses?.map(c => (
                      <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Members Selection Panel */}
              <div className="space-y-2 border-t border-slate-800 pt-3">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                    <span>Select Group Members</span>
                    <span className="text-[10px] text-brand-500 font-bold">{newGroup.memberIds.length} Selected</span>
                  </label>
                  
                  {/* Filters */}
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={filterSection}
                      onChange={(e) => {
                        setFilterSection(e.target.value);
                        setFilterSubject('');
                      }}
                      className="glass-input text-[10px] py-1.5"
                    >
                      <option value="">Filter by Section</option>
                      <option value="A">Section A</option>
                      <option value="B">Section B</option>
                    </select>

                    <select
                      value={filterSubject}
                      onChange={(e) => {
                        setFilterSubject(e.target.value);
                        setFilterSection('');
                      }}
                      className="glass-input text-[10px] py-1.5"
                    >
                      <option value="">Filter by Elective</option>
                      {subjects?.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Member pool list */}
                <div className="max-h-40 overflow-y-auto border border-white/5 rounded-xl p-2 bg-slate-950/20 space-y-1">
                  <div className="flex justify-between items-center mb-1.5 border-b border-white/5 pb-1">
                    <button
                      type="button"
                      onClick={handleSelectAllStudents}
                      className="text-[9px] text-[#4338CA] dark:text-[#14B8A6] font-bold hover:underline"
                    >
                      Select All Students
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAllSelected}
                      className="text-[9px] text-red-500 font-bold hover:underline"
                    >
                      Clear Selection
                    </button>
                  </div>

                  {memberPool.students.map(s => {
                    const isSelected = newGroup.memberIds.includes(s.userId);
                    return (
                      <div
                        key={s.userId}
                        onClick={() => handleToggleMember(s.userId)}
                        className={`flex items-center justify-between p-1.5 rounded text-[10px] cursor-pointer ${
                          isSelected ? 'bg-indigo-500/10 text-white font-bold' : 'hover:bg-white/5'
                        }`}
                      >
                        <span>{s.name} ({s.usn || 'STUDENT'}) - Sec {s.section}</span>
                        {isSelected && <span className="text-[8px] bg-[#14B8A6] text-slate-950 px-1 rounded font-bold">In Group</span>}
                      </div>
                    );
                  })}
                  {memberPool.teachers.map(t => {
                    const isSelected = newGroup.memberIds.includes(t.userId);
                    return (
                      <div
                        key={t.userId}
                        onClick={() => handleToggleMember(t.userId)}
                        className={`flex items-center justify-between p-1.5 rounded text-[10px] cursor-pointer ${
                          isSelected ? 'bg-indigo-500/10 text-white font-bold' : 'hover:bg-white/5'
                        }`}
                      >
                        <span>Prof. {t.name} (TEACHER)</span>
                        {isSelected && <span className="text-[8px] bg-[#14B8A6] text-slate-950 px-1 rounded font-bold">In Group</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={createGroupMutation.isLoading || !newGroup.name.trim()}
                className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-1.5"
              >
                {createGroupMutation.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Create Room</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
