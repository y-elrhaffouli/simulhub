/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserCheck, Trash2, Edit3, ShieldAlert, Plus, Users, Library, BarChart3, Lock, Trash } from 'lucide-react';
import { User, Material, Course } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';

interface AdminDashboardProps {
  currentUser: User;
}

export default function AdminDashboard({ currentUser }: AdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeTab, setActiveTab ] = useState<'users' | 'library' | 'reports'>('users');

  // Form States for user creation/editing
  const [showUserModal, setShowUserModal] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formName, setFormName] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formRole, setFormRole] = useState<'student' | 'professor' | 'admin'>('student');
  const [formActive, setFormActive] = useState<boolean>(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      // 1. Fetch Users
      const usersRes = await fetch('/api/admin/users');
      if (usersRes.ok) {
        setUsers(await usersRes.json());
      }
      // 2. Fetch Materials
      const matRes = await fetch('/api/materials');
      if (matRes.ok) {
        setMaterials(await matRes.json());
      }
      // 3. Fetch Courses
      const coursesRes = await fetch('/api/courses');
      if (coursesRes.ok) {
        setCourses(await coursesRes.json());
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmail || !formName) return;

    try {
      const url = editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users';
      const method = editingUser ? 'PUT' : 'POST';
      
      const payload = {
        name: formName,
        email: formEmail,
        role: formRole,
        active: formActive,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowUserModal(false);
        setEditingUser(null);
        setFormName('');
        setFormEmail('');
        fetchAdminData();
      } else {
        const errData = await res.json();
        alert(`Error: ${errData.error}`);
      }
    } catch (err) {
      console.error('User save failed:', err);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser.id) {
      alert('Cannot delete the currently logged-in primary administrator session.');
      return;
    }
    if (!confirm('Are you absolutely sure you want to delete this user profile? This cannot be undone.')) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchAdminData();
      }
    } catch (err) {
      console.error('Failed to delete user profile:', err);
    }
  };

  // Strictly enforce Admin delete material permissions:
  // "Professors cannot delete training materials; only admins have this permission"
  const handleDeleteMaterial = async (matId: string) => {
    if (!confirm('Are you sure you want to permanently delete this practice prompt from the master database?')) return;

    try {
      const res = await fetch(`/api/materials/${matId}?role=admin`, { method: 'DELETE' });
      if (res.ok) {
        fetchAdminData();
      }
    } catch (err) {
      console.error('Failed to delete material prompt:', err);
    }
  };

  // Reports data parsing
  const roleDistribution = [
    { name: 'Students', value: users.filter((u) => u.role === 'student').length },
    { name: 'Professors', value: users.filter((u) => u.role === 'professor').length },
    { name: 'Admins', value: users.filter((u) => u.role === 'admin').length },
  ];

  const materialTypeDistribution = [
    { name: 'Audios', value: materials.filter((m) => m.type === 'audio').length },
    { name: 'Sight Texts', value: materials.filter((m) => m.type === 'text').length },
  ];

  const difficultyDistribution = [
    { name: 'Beginner', value: materials.filter((m) => m.difficulty === 'beginner').length },
    { name: 'Intermediate', value: materials.filter((m) => m.difficulty === 'intermediate').length },
    { name: 'Advanced', value: materials.filter((m) => m.difficulty === 'advanced').length },
  ];

  const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

  return (
    <div id="admin-dashboard" className="max-w-7xl mx-auto px-4 py-8 select-text">
      {/* Admin Greetings Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-850">
        <div>
          <span className="text-amber-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
            <Lock size={12} />
            System Administration Console
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-1">Platform Master Panel</h2>
          <p className="text-slate-400 mt-1.5 text-sm max-w-lg">
            Manage user accounts, assign roles, inspect system health metrics, and audit the central conference speech materials database.
          </p>
        </div>

        {/* Mini stats */}
        <div className="grid grid-cols-3 gap-6 bg-slate-950 p-4 rounded-xl border border-slate-800 shrink-0">
          <div className="text-center">
            <span className="block text-xl font-mono font-bold text-amber-400">{users.length}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Total Users</span>
          </div>
          <div className="text-center border-l border-slate-800 pl-4">
            <span className="block text-xl font-mono font-bold text-emerald-400">{materials.length}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Prompts</span>
          </div>
          <div className="text-center border-l border-slate-800 pl-4">
            <span className="block text-xl font-mono font-bold text-indigo-400">{courses.length}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Classes</span>
          </div>
        </div>
      </div>

      {/* Tabs Menu Navigation */}
      <div className="flex border-b border-slate-205 mb-6 gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'users'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <Users size={16} />
          <span>User Accout CRM ({users.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('library')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'library'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <Library size={16} />
          <span>Central Speeches Database ({materials.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'reports'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <BarChart3 size={16} />
          <span>Usage Statistics</span>
        </button>
      </div>

      {/* 1. USER ACCOUNT CRM PANEL */}
      {activeTab === 'users' && (
        <div id="users-crm-tab" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900">User Account Management Directory</h3>
              <p className="text-xs text-slate-500 mt-1">Audit profile status, registered emails, and assign organizational credentials.</p>
            </div>
            
            <button
              id="btn-open-create-user"
              onClick={() => {
                setEditingUser(null);
                setFormName('');
                setFormEmail('');
                setFormRole('student');
                setFormActive(true);
                setShowUserModal(true);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-705 text-white font-bold py-2.5 px-4 rounded-xl transition shadow-sm"
            >
              <Plus size={16} />
              Provision Account
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-mono text-[10px] font-bold uppercase tracking-wider border-b border-slate-205">
                  <th className="p-4">User Details</th>
                  <th className="p-4">Assigned Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Created At</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-sm">
                {users.map((usr) => (
                  <tr key={usr.id} className="hover:bg-slate-50/50 transition">
                    <td className="p-4">
                      <div className="font-bold text-slate-905">{usr.name} {usr.id === currentUser.id && '(You)'}</div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">{usr.email}</div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono capitalize border ${
                        usr.role === 'admin' ? 'bg-amber-50 text-amber-805 border-amber-200' :
                        usr.role === 'professor' ? 'bg-blue-50 text-blue-705 border-blue-200' :
                        'bg-slate-100 text-slate-705 border-slate-200'
                      }`}>
                        {usr.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`flex items-center gap-1.5 text-xs font-semibold ${
                        usr.active ? 'text-emerald-700' : 'text-slate-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${usr.active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {usr.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-mono text-slate-500">
                      {usr.createdAt ? new Date(usr.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2.5">
                        <button
                          id={`btn-edit-user-${usr.id}`}
                          onClick={() => {
                            setEditingUser(usr);
                            setFormName(usr.name);
                            setFormEmail(usr.email);
                            setFormRole(usr.role);
                            setFormActive(usr.active);
                            setShowUserModal(true);
                          }}
                          className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded transition"
                          title="Edit Profile"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          id={`btn-delete-user-${usr.id}`}
                          onClick={() => handleDeleteUser(usr.id)}
                          className={`p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded transition ${
                            usr.id === currentUser.id ? 'opacity-30 cursor-not-allowed' : ''
                          }`}
                          disabled={usr.id === currentUser.id}
                          title="Delete User"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. MASTER SPEECH LIBRARY (AUDITS DELETIONS ON MASTER DB) */}
      {activeTab === 'library' && (
        <div id="master-library-tab" className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Master Prompt Audit Table</h3>
            <p className="text-xs text-slate-500 mt-1">Audit and maintain absolute control of speech training prompt objects. Only Administrators have absolute deleting authority.</p>
          </div>

          <div className="bg-white border border-slate-205 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-mono text-[10px] font-bold uppercase tracking-wider border-b border-slate-205">
                  <th className="p-4">Material Details</th>
                  <th className="p-4">Course Assignment</th>
                  <th className="p-4">Syllabus Metadata</th>
                  <th className="p-4 text-right">Master Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-sm">
                {materials.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/50 transition">
                    <td className="p-4">
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase font-mono bg-slate-100 text-slate-700 font-black mb-1 inline-block">
                        {m.type}
                      </span>
                      <div className="font-bold text-slate-900">{m.title}</div>
                      <p className="text-xs text-slate-505 truncate max-w-xs mt-0.5">{m.description}</p>
                    </td>
                    <td className="p-4 font-semibold text-slate-700">
                      {m.courseTitle}
                    </td>
                    <td className="p-4">
                      <div className="text-xs">Theme: <span className="font-semibold text-slate-800">{m.topic}</span></div>
                      <div className="text-xs mt-0.5">Lg Pair: <span className="font-mono text-blue-600 font-bold">{m.languagePair}</span></div>
                      <div className="text-xs mt-0.5">Tier: <span className="font-semibold capitalize">{m.difficulty}</span></div>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        id={`btn-admin-delete-material-${m.id}`}
                        onClick={() => handleDeleteMaterial(m.id)}
                        className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-650 rounded-lg transition inline-flex items-center gap-1.5 text-xs font-bold select-none cursor-pointer"
                        title="Delete Permanently"
                      >
                        <Trash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. REPORT / METRICS PANEL */}
      {activeTab === 'reports' && (
        <div id="analytics-reports-tab" className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-905">System Distribution Reports</h3>
            <p className="text-xs text-slate-500 mt-1">Review statistical breakdowns of database distribution fields compiled dynamically via analytics modules.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pie Chart Roles */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm h-80 flex flex-col justify-between">
              <h4 className="text-xs font-bold text-slate-750 uppercase tracking-widest border-b pb-2 mb-2">User Roles Breakdown</h4>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={roleDistribution} cx="50%" cy="50%" innerRadius={48} outerRadius={68} paddingAngle={4} dataKey="value">
                      {roleDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Chart Materials */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm h-80 flex flex-col justify-between">
              <h4 className="text-xs font-bold text-slate-750 uppercase tracking-widest border-b pb-2 mb-2">Prompt Formats</h4>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={materialTypeDistribution} cx="50%" cy="50%" innerRadius={48} outerRadius={68} paddingAngle={4} dataKey="value">
                      {materialTypeDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[(index + 1) % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Chart Difficulties */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm h-80 flex flex-col justify-between">
              <h4 className="text-xs font-bold text-slate-750 uppercase tracking-widest border-b pb-2 mb-2">Material Difficulty Tiers</h4>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={difficultyDistribution} cx="50%" cy="50%" innerRadius={48} outerRadius={68} paddingAngle={4} dataKey="value">
                      {difficultyDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[(index + 2) % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        </div>
      )}


      {/* FORM MODAL DIALOG - PROVISION ACCOUNTS */}
      {showUserModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveUser} className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 animate-scale-in">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="text-lg font-bold text-slate-900">
                {editingUser ? 'Amend Account Credentials' : 'Provision Organizational Account'}
              </h4>
              <button 
                type="button" 
                onClick={() => { setShowUserModal(false); setEditingUser(null); }} 
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Human Name</label>
                <input
                  id="modal-user-name"
                  type="text" required placeholder="e.g. Mateo Chen"
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-slate-50 text-slate-800"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Syllabus E-mail</label>
                <input
                  id="modal-user-email"
                  type="email" required placeholder="e.g. mchen@interpret.edu"
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-slate-50 text-slate-800"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Access Permissions & Role</label>
                <select
                  id="modal-user-role"
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-white text-slate-800"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as any)}
                >
                  <option value="student">Student (Practitioner Dashboard)</option>
                  <option value="professor">Professor (Syllabus & Grading Dashboard)</option>
                  <option value="admin">Admin (Console Console Controller)</option>
                </select>
              </div>

              <div className="flex items-center gap-2.5 pt-1.5 select-none cursor-pointer">
                <input
                  id="modal-user-active"
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="modal-user-active" className="text-xs font-bold text-slate-700 uppercase tracking-wider cursor-pointer">
                  Authorise active state immediately
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button" 
                onClick={() => { setShowUserModal(false); setEditingUser(null); }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-lg transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-save-user"
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-705 text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                {editingUser ? 'Save Updates' : 'Publish Credentials'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
