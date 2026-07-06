/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, UserRole } from './types';
import StudentDashboard from './components/StudentDashboard';
import ProfessorDashboard from './components/ProfessorDashboard';
import AdminDashboard from './components/AdminDashboard';
import { LogOut, BookOpen, User as UserIcon, LogIn, Sparkles, Laptop, ShieldCheck } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [emailInput, setEmailInput] = useState('student@interpret.edu');
  const [passwordInput, setPasswordInput] = useState('student123');
  const [isRegistering, setIsRegistering] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('student');
  const [loginError, setLoginError] = useState('');
  const [regError, setRegError] = useState('');

  // Auto load active user session if exists
  useEffect(() => {
    const saved = localStorage.getItem('interpret_session_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch (err) {
        localStorage.removeItem('interpret_session_user');
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!emailInput) {
      setLoginError('Please enter your account email.');
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput }),
      });

      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem('interpret_session_user', JSON.stringify(data.user));
      } else {
        const errorData = await res.json();
        setLoginError(errorData.error || 'Login failed.');
      }
    } catch (err) {
      console.error('Login request failed:', err);
      setLoginError('Could not connect to interpretation server.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regName || !regEmail) {
      setRegError('Please supply all required fields.');
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          role: regRole,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem('interpret_session_user', JSON.stringify(data.user));
        // Reset registration fields
        setRegName('');
        setRegEmail('');
        setIsRegistering(false);
      } else {
        const errorData = await res.json();
        setRegError(errorData.error || 'Registering failed.');
      }
    } catch (err) {
      console.error('Registration failed:', err);
      setRegError('Failed to record enrollment on the server.');
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('interpret_session_user');
  };

  // Demo helper accounts shortcut quick logins
  const triggerQuickLogin = (email: string) => {
    setEmailInput(email);
    setPasswordInput('admin123'); // stand-in
    
    // Auto-trigger login
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Quick login failed');
      })
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('interpret_session_user', JSON.stringify(data.user));
      })
      .catch((err) => console.error(err));
  };

  return (
    <div id="main-application-frame" className="min-h-screen bg-[#F3F4F6] flex flex-col font-sans select-none antialiased">
      
      {/* Dynamic Dev Demo credentials tip strip */}
      {!user && (
        <div className="bg-[#1E293B] border-b border-slate-800 text-slate-300 text-xs py-3 px-4 text-center font-medium shadow-sm flex flex-col md:flex-row items-center justify-center gap-3">
          <span className="flex items-center gap-2">
            <Sparkles size={14} className="text-blue-400 animate-pulse" />
            <span><strong className="text-white font-semibold">Interactive Development Build:</strong> Switch instantly between pre-seeded test accounts to preview dashboards:</span>
          </span>
          <div className="flex flex-wrap justify-center gap-1.5 font-mono">
            <button
              onClick={() => triggerQuickLogin('student@interpret.edu')}
              className="bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-blue-400 hover:text-white px-2.5 py-1 rounded transition border border-slate-700 text-xs font-bold"
            >
              Log in Student Panel
            </button>
            <button
              onClick={() => triggerQuickLogin('professor@interpret.edu')}
              className="bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-blue-400 hover:text-white px-2.5 py-1 rounded transition border border-slate-700 text-xs font-bold"
            >
              Log in Professor Panel
            </button>
            <button
              onClick={() => triggerQuickLogin('admin@interpret.edu')}
              className="bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-blue-400 hover:text-white px-2.5 py-1 rounded transition border border-slate-700 text-xs font-bold"
            >
              Log in Admin Panel
            </button>
          </div>
        </div>
      )}

      {/* Main Header navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 select-text shadow-xs">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-none">InterpretHub</h1>
              <span className="text-[10px] text-slate-500 font-mono font-bold tracking-wider uppercase">Conference Interpreting Hub</span>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 bg-slate-100 rounded-lg border border-slate-200">
                <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 text-xs shrink-0 font-bold overflow-hidden border border-slate-300">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id || user.name}`} alt="Avatar" className="w-full h-full object-cover" />
                </div>
                <div className="text-left leading-none">
                  <span className="text-xs font-bold text-slate-800 block">{user.name}</span>
                  <span className="text-[9px] font-mono font-bold text-blue-600 uppercase tracking-widest">{user.role}</span>
                </div>
              </div>

              {/* Log out option */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-650 hover:text-red-650 border border-slate-200 hover:border-red-200 bg-white hover:bg-red-50/20 py-2 px-3.5 rounded-lg transition"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {user ? (
          <div className="flex-1 select-text">
            {/* Direct Dashboard Router depending on login role */}
            {user.role === 'student' && <StudentDashboard user={user} />}
            {user.role === 'professor' && <ProfessorDashboard user={user} />}
            {user.role === 'admin' && <AdminDashboard currentUser={user} />}
          </div>
        ) : (
          /* REGISTRATION AND LOGIN GATE COMPONENT */
          <div className="flex-1 flex items-center justify-center p-6 py-20 bg-[#F3F4F6] select-text">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-sm w-full shadow-md space-y-6 animate-scale-in">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-sm">
                  <Laptop size={24} />
                </div>
                
                {isRegistering ? (
                  <>
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create Academic Account</h2>
                    <p className="text-xs text-slate-500 mt-1.5">Enroll as student or professor to access the interpreting arena.</p>
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Academic Sign In</h2>
                    <p className="text-xs text-slate-500 mt-1.5">Secure academic gateway verification. Use quick log in shortcut above.</p>
                  </>
                )}
              </div>

              {/* RENDER LOGIN */}
              {!isRegistering ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  {loginError && (
                    <div className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-xl font-medium">
                      {loginError}
                    </div>
                  )}

                  {/* Persona Switcher Quick Toggles inside Login Card */}
                  <div className="space-y-1.5" id="login-role-switcher">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Set Target Academic Role Profile</label>
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setEmailInput('student@interpret.edu');
                          setPasswordInput('student123');
                        }}
                        className={`text-[10px] py-1.5 rounded-lg font-bold transition text-center cursor-pointer ${
                          emailInput === 'student@interpret.edu'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
                        }`}
                      >
                        Student
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmailInput('professor@interpret.edu');
                          setPasswordInput('professor123');
                        }}
                        className={`text-[10px] py-1.5 rounded-lg font-bold transition text-center cursor-pointer ${
                          emailInput === 'professor@interpret.edu'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
                        }`}
                      >
                        Professor
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmailInput('admin@interpret.edu');
                          setPasswordInput('admin123');
                        }}
                        className={`text-[10px] py-1.5 rounded-lg font-bold transition text-center cursor-pointer ${
                          emailInput === 'admin@interpret.edu'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
                        }`}
                      >
                        Admin
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Academic Directory Email</label>
                    <input
                      id="login-email-input"
                      type="email"
                      required
                      placeholder="e.g. student@interpret.edu"
                      className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-slate-50 text-slate-800"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Account Password</label>
                    <input
                      id="login-password-input"
                      type="password"
                      required
                      placeholder="••••••••"
                      className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-slate-50/50 text-slate-400"
                      value={passwordInput}
                      disabled
                    />
                    <span className="text-[10px] text-slate-400 italic mt-1 block">Account validation operates on directory pass codes.</span>
                  </div>

                  <button
                    id="btn-login-submit"
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition shadow-xs flex items-center justify-center gap-2"
                  >
                    <LogIn size={16} />
                    Sign In
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => { setIsRegistering(true); setLoginError(''); }}
                      className="text-xs text-blue-600 hover:text-blue-700 font-bold transition font-mono"
                    >
                      New Student? Create Academic Account
                    </button>
                  </div>
                </form>
              ) : (
                /* RENDER REGISTRATION */
                <form onSubmit={handleRegister} className="space-y-4">
                  {regError && (
                    <div className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-xl font-medium">
                      {regError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wildest block">Human Full Name</label>
                    <input
                      id="register-name-input"
                      type="text"
                      required
                      placeholder="e.g. Clara Oswald"
                      className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-slate-50"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wildest block">Academic E-mail</label>
                    <input
                      id="register-email-input"
                      type="email"
                      required
                      placeholder="e.g. coswald@interpret.edu"
                      className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-slate-50"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wildest block">Assigned Role Category</label>
                    <select
                      id="register-role-select"
                      className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 bg-white"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as UserRole)}
                    >
                      <option value="student">Student (Practicing Translation)</option>
                      <option value="professor">Professor (Syllabus uploads & reviews)</option>
                    </select>
                  </div>

                  <button
                    id="btn-register-submit"
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition shadow-xs flex items-center justify-center gap-2"
                  >
                    <ShieldCheck size={16} />
                    Register Account
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => { setIsRegistering(false); setRegError(''); }}
                      className="text-xs text-blue-600 hover:text-blue-700 font-bold transition font-mono"
                    >
                      Back to Secure Sign In
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-400 select-text font-mono">
        &copy; {new Date().getFullYear()} InterpretHub Platform. All rights reserved.
      </footer>
    </div>
  );
}
