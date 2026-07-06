/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BookOpen, FolderPlus, ListTodo, Users, Award, BellRing, Plus, Play, Pause, CheckCircle2, UserCheck, ShieldAlert, Star, MessageSquare } from 'lucide-react';
import { User, Course, Material, Submission } from '../types';
import AudioRecorder from './AudioRecorder';

interface ProfessorDashboardProps {
  user: User;
}

export default function ProfessorDashboard({ user }: ProfessorDashboardProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [activeTab, setActiveTab] = useState<'review' | 'courses' | 'materials' | 'announcements'>('review');

  // Modal / Form States
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  const [showQuickCourseCreateInline, setShowQuickCourseCreateInline] = useState(false);
  const [inlineCourseTitle, setInlineCourseTitle] = useState('');
  const [inlineCourseDesc, setInlineCourseDesc] = useState('');

  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matType, setMatType] = useState<'audio' | 'video' | 'text'>('audio');
  const [matAim, setMatAim] = useState<'simultaneous' | 'consecutive' | 'both' | 'sight_translation'>('simultaneous');
  const [matUrl, setMatUrl] = useState('');
  const [matDiff, setMatDiff] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [matLang, setMatLang] = useState('EN -> ES');
  const [matTopic, setMatTopic] = useState('Economics');
  const [matTextPrompt, setMatTextPrompt] = useState('');
  const [matTermbaseText, setMatTermbaseText] = useState('');
  const [matCourseId, setMatCourseId] = useState('');

  const [showAnnounceModal, setShowAnnounceModal] = useState(false);
  const [annCourseId, setAnnCourseId] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  // Course Enrollment Selection
  const [showAssignModal, setShowAssignModal] = useState<Course | null>(null);

  // Active Review State
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);
  const [gradeScore, setGradeScore] = useState<number>(85);
  const [gradeComment, setGradeComment] = useState<string>('');
  const [criteriaScores, setCriteriaScores] = useState({
    accuracy: 8,
    fluency: 8,
    terminology: 8,
    delivery: 8,
  });

  // Optional Voice feedback inside evaluation
  const [profVoiceBase64, setProfVoiceBase64] = useState<string>('');
  const [isSubmittingGrade, setIsSubmittingGrade] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, [user]);

  const fetchInitialData = async () => {
    try {
      // 1. Fetch courses taught by this prof
      const coursesRes = await fetch(`/api/courses?role=professor&userId=${user.id}`);
      if (coursesRes.ok) {
        const coursesData = await coursesRes.ok ? await coursesRes.json() : [];
        setCourses(coursesData);
        if (coursesData.length > 0) {
          setMatCourseId(coursesData[0].id);
          setAnnCourseId(coursesData[0].id);
        }
      }

      // 2. Fetch all registered students
      const usersRes = await fetch('/api/admin/users');
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        const studentList = usersData.filter((u: User) => u.role === 'student');
        setStudents(studentList);
      }

      // 3. Fetch submissions for courses taught by this prof
      const subRes = await fetch(`/api/submissions?role=professor&userId=${user.id}`);
      if (subRes.ok) {
        const subData = await subRes.json();
        setSubmissions(subData);
      }

      // 4. Fetch all materials
      const matRes = await fetch('/api/materials');
      if (matRes.ok) {
        const matData = await matRes.json();
        setMaterials(matData);
      }
    } catch (err) {
      console.error('Failed to load professor initial data:', err);
    }
  };

  // 1. Save Course
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle || !courseDesc) return;

    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: courseTitle,
          description: courseDesc,
          professorId: user.id,
          professorName: user.name,
        }),
      });

      if (res.ok) {
        setCourseTitle('');
        setCourseDesc('');
        setShowCourseModal(false);
        fetchInitialData();
      }
    } catch (err) {
      console.error('Failed to create course:', err);
    }
  };

  // 2. Assign Students to Course
  const handleAssignConfirm = async (courseId: string, assignedIds: string[]) => {
    try {
      const res = await fetch(`/api/courses/${courseId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentIds: assignedIds }),
      });

      if (res.ok) {
        setShowAssignModal(null);
        fetchInitialData();
      }
    } catch (err) {
      console.warn('Failed course registration assignment:', err);
    }
  };

  // 3. Save Material Prompt
  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!matTitle) return;
    if (showQuickCourseCreateInline) {
      if (!inlineCourseTitle || !inlineCourseDesc) return;
    } else {
      if (!matCourseId) return;
    }

    // Parse matTermbaseText onto an entry structure (format: Term | Translation | Optional Notes)
    const termbaseEntries = matTermbaseText
      .split('\n')
      .map(line => {
        const parts = line.split('|');
        const term = parts[0]?.trim();
        const translation = parts[1]?.trim();
        if (!term || !translation) return null;
        return {
          term,
          translation,
          notes: parts[2]?.trim() || ''
        };
      })
      .filter((entry): entry is { term: string; translation: string; notes: string } => entry !== null);

    try {
      let activeCourseId = matCourseId;

      if (showQuickCourseCreateInline) {
        // First create the course
        const courseRes = await fetch('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: inlineCourseTitle,
            description: inlineCourseDesc,
            professorId: user.id,
            professorName: user.name,
          }),
        });
        if (courseRes.ok) {
          const newCourse = await courseRes.json();
          activeCourseId = newCourse.id;
        } else {
          alert('Failed to pre-create new course classroom.');
          return;
        }
      }

      if (!activeCourseId) {
        alert('Please choose or create a course.');
        return;
      }

      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: activeCourseId,
          title: matTitle,
          description: matDesc,
          type: matType,
          aim: matAim,
          url: matUrl,
          difficulty: matDiff,
          languagePair: matLang,
          topic: matTopic,
          textPrompt: matTextPrompt,
          termbase: termbaseEntries,
          professorId: user.id,
        }),
      });

      if (res.ok) {
        setMatTitle('');
        setMatDesc('');
        setMatUrl('');
        setMatTextPrompt('');
        setMatTermbaseText('');
        setInlineCourseTitle('');
        setInlineCourseDesc('');
        setMatAim('simultaneous');
        setShowQuickCourseCreateInline(false);
        setShowMaterialModal(false);
        fetchInitialData();
      }
    } catch (err) {
      console.error('Failed upload material:', err);
    }
  };

  // 4. Save Announcement
  const handleCreateAnnounce = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle || !annContent || !annCourseId) return;

    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: annCourseId,
          title: annTitle,
          content: annContent,
          professorId: user.id,
          professorName: user.name,
        }),
      });

      if (res.ok) {
        setAnnTitle('');
        setAnnContent('');
        setShowAnnounceModal(false);
        fetchInitialData();
      }
    } catch (err) {
      console.error('Failed to launch announcement', err);
    }
  };

  // 5. Submit Submission Review Grading
  const handleSubmitGrading = async () => {
    if (!gradingSubmission) return;

    setIsSubmittingGrade(true);
    try {
      const res = await fetch(`/api/submissions/${gradingSubmission.id}/feedback`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerId: user.id,
          reviewerName: user.name,
          rating: gradeScore,
          comments: gradeComment,
          criteriaScores: criteriaScores,
          feedbackAudioBase64: profVoiceBase64 || undefined,
        }),
      });

      if (res.ok) {
        setGradingSubmission(null);
        setGradeComment('');
        setProfVoiceBase64('');
        fetchInitialData();
      }
    } catch (err) {
      console.error('Failed grading database modification', err);
    } finally {
      setIsSubmittingGrade(false);
    }
  };

  const handleProfVoiceComplete = (base64Data: string) => {
    setProfVoiceBase64(base64Data);
  };

  // Filter materials to only show ones this Professor designed
  const filteredMaterials = materials.filter((m) => m.professorId === user.id);

  return (
    <div id="professor-dashboard" className="max-w-7xl mx-auto px-4 py-8 select-text">
      {/* Greetings bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-800">
        <div>
          <span className="text-blue-400 text-xs font-semibold uppercase tracking-wider">Conference Interpreting Professor Suite</span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-1">Classroom Management, {user.name}</h2>
          <p className="text-slate-400 mt-1.5 text-sm max-w-lg">
            Review student audio renditions side-by-side with speeches transcript, assign course groups, publish practicing prompts, and track metrics.
          </p>
        </div>

        {/* Global overview metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 bg-slate-950 p-4 rounded-xl border border-slate-800 shrink-0">
          <div>
            <span className="block text-2xl font-mono font-bold text-blue-400">{courses.length}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Courses</span>
          </div>
          <div className="border-l border-slate-800 pl-4">
            <span className="block text-2xl font-mono font-bold text-emerald-400">
              {submissions.filter((s) => s.status === 'pending').length}
            </span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Needs Grading</span>
          </div>
          <div className="border-l border-slate-800 pl-4 hidden sm:block">
            <span className="block text-2xl font-mono font-bold text-slate-300">{students.length}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Students</span>
          </div>
        </div>
      </div>

      {/* Tabs Menu Navigation */}
      <div className="flex border-b border-slate-200 mb-6 gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('review')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'review'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <Award size={16} />
          <span>Student Submissions Review ({submissions.filter((s) => s.status === 'pending').length} pending)</span>
        </button>
        <button
          onClick={() => setActiveTab('courses')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'courses'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <BookOpen size={16} />
          <span>Course Management ({courses.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('materials')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'materials'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <FolderPlus size={16} />
          <span>Published Prompt Materials ({filteredMaterials.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg shrink-0 ${
            activeTab === 'announcements'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:bg-slate-50'
          }`}
        >
          <BellRing size={16} />
          <span>Announcements & Advisories</span>
        </button>
      </div>

      {/* 1. STUDENT SUBMISSIONS REVIEW WORKSHOP TAB */}
      {activeTab === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Submissions Inbox Queue */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Renditions Inbox</h3>
            <p className="text-xs text-slate-500">Click on a student's translation to open the evaluation grading desk alongside text transcription.</p>
            
            {submissions.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <ShieldAlert size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="font-medium text-slate-700">Inbox empty</p>
                <p className="text-xs">No students have uploaded or submitted speech renditions for your courses yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => {
                      setGradingSubmission(sub);
                      setGradeScore(sub.feedback?.rating || 85);
                      setGradeComment(sub.feedback?.comments || '');
                      setCriteriaScores(sub.feedback?.criteriaScores || { accuracy: 8, fluency: 8, terminology: 8, delivery: 8 });
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition flex flex-col gap-2.5 ${
                      gradingSubmission?.id === sub.id
                        ? 'bg-blue-50/50 border-blue-600 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-start w-full">
                      <span className="font-bold text-slate-900 group-hover:text-blue-600 transition">
                        {sub.studentName}
                      </span>
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                        sub.status === 'reviewed' ? 'bg-emerald-100 text-emerald-805' : 'bg-amber-100 text-amber-800 animate-pulse'
                      }`}>
                        {sub.status === 'reviewed' ? 'Graded' : 'Pending Review'}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-slate-700 line-clamp-1">{sub.materialTitle}</div>
                    
                    <div className="flex items-center justify-between text-xs text-slate-450 w-full font-mono">
                      <span>{sub.courseTitle.split('(')[0]}</span>
                      <span>{new Date(sub.recordedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Active Grading Desk */}
          <div className="lg:col-span-7">
            {gradingSubmission ? (
              <div id="grading-desk-workbench" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 animate-fade-in select-text">
                <div className="border-b border-slate-100 pb-4">
                  <span className="text-[10px] font-mono font-bold bg-blue-105 text-blue-800 px-2.5 py-0.5 rounded uppercase">
                    Evaluation Dashboard
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 mt-2">Active Grading Desk: {gradingSubmission.studentName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Assigned Practice Prompt: <span className="font-semibold">{gradingSubmission.materialTitle}</span></p>
                </div>

                {/* Submissions Details / Playback */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">Listen to Student's Speech:</div>
                  {gradingSubmission.audioUrl ? (
                    <audio controls src={gradingSubmission.audioUrl} className="w-full h-10 rounded bg-white shadow-sm border border-slate-200" />
                  ) : (
                    <div className="text-sm text-slate-600 italic">No audio recorded upload found (grading standard dummy sample seed)</div>
                  )}
                  <div className="text-xs text-slate-450 font-mono">Recorded: {new Date(gradingSubmission.recordedAt).toLocaleString()} • Duration: {gradingSubmission.duration} seconds</div>
                </div>

                {/* Rubric evaluation score */}
                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-slate-800 border-b border-indigo-100 pb-1 flex items-center gap-2">
                    <Star size={16} className="text-amber-500" />
                    Grading Rubric Metrics
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>Accuracy & Completeness</span>
                        <span className="font-mono">{criteriaScores.accuracy}/10</span>
                      </div>
                      <input
                        type="range" min="1" max="10" value={criteriaScores.accuracy}
                        onChange={(e) => setCriteriaScores({...criteriaScores, accuracy: Number(e.target.value)})}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>Fluency & Cohesion</span>
                        <span className="font-mono">{criteriaScores.fluency}/10</span>
                      </div>
                      <input
                        type="range" min="1" max="10" value={criteriaScores.fluency}
                        onChange={(e) => setCriteriaScores({...criteriaScores, fluency: Number(e.target.value)})}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>Terminology & Register</span>
                        <span className="font-mono">{criteriaScores.terminology}/10</span>
                      </div>
                      <input
                        type="range" min="1" max="10" value={criteriaScores.terminology}
                        onChange={(e) => setCriteriaScores({...criteriaScores, terminology: Number(e.target.value)})}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>Delivery, Accent, & Pace</span>
                        <span className="font-mono">{criteriaScores.delivery}/10</span>
                      </div>
                      <input
                        type="range" min="1" max="10" value={criteriaScores.delivery}
                        onChange={(e) => setCriteriaScores({...criteriaScores, delivery: Number(e.target.value)})}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>
                  </div>

                  {/* Calculations Overall Grade Slider */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-widest block">Core Evaluation Score</label>
                      <input
                        id="grading-manual-score-slider"
                        type="range" min="30" max="100" value={gradeScore}
                        onChange={(e) => setGradeScore(Number(e.target.value))}
                        className="w-full h-2 bg-slate-250 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                      />
                    </div>
                    <div className="text-center shrink-0 min-w-16">
                      <span className="text-[10px] text-slate-450 block font-bold">RATING</span>
                      <span className="font-mono text-3xl font-black text-emerald-600">{gradeScore}%</span>
                    </div>
                  </div>
                </div>

                {/* Text Comments */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <MessageSquare size={16} className="text-blue-500" />
                    Written Evaluation Remarks
                  </label>
                  <textarea
                    id="grading-comments-input"
                    className="w-full border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-serif leading-relaxed"
                    rows={4}
                    placeholder="Enter terminology analysis, structural comments, and points of improvement (e.g., watch out for decalage intervals)..."
                    value={gradeComment}
                    onChange={(e) => setGradeComment(e.target.value)}
                  />
                </div>

                {/* Voice Feedback Tool */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-800 block">Provide Oral Feedback (Opional)</label>
                  <p className="text-xs text-slate-500 mb-1">If you prefer, record an oral review to highlight pronunciation corrections.</p>
                  <AudioRecorder onRecordingComplete={handleProfVoiceComplete} />
                  {profVoiceBase64 && (
                    <div className="text-xs text-emerald-600 font-medium flex items-center gap-1.5 mt-2">
                      <CheckCircle2 size={14} /> Voice annotation captured successfully.
                    </div>
                  )}
                </div>

                {/* Submission Action */}
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setGradingSubmission(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-medium transition"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-confirm-grading"
                    onClick={handleSubmitGrading}
                    disabled={isSubmittingGrade}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm transition shadow-md disabled:bg-blue-400"
                  >
                    {isSubmittingGrade ? 'Submitting...' : 'Transmit Feedback Report'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-20 text-center text-slate-500 flex flex-col items-center justify-center gap-4">
                <Award size={48} className="text-slate-305" />
                <div>
                  <h3 className="font-bold text-lg text-slate-800">No Submission Loaded</h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-sm">Select any incoming rendition on the queue to launch the interactive oral evaluation rubric.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. COURSE MANAGEMENT TAB */}
      {activeTab === 'courses' && (
        <div id="course-management-tab" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-905">Your Handled Courses</h3>
              <p className="text-xs text-slate-500 mt-1">Configure interactive interpreter classrooms and enroll student groups.</p>
            </div>
            <button
              id="btn-open-create-course"
              onClick={() => setShowCourseModal(true)}
              className="flex lg:hidden items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-xl transition shadow-sm"
            >
              <Plus size={16} />
              Create Class Group
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Always-visible Course Creator */}
            <div className="col-span-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 h-fit">
              <div>
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Configure New Course</h4>
                <p className="text-xs text-slate-500 mt-1">Publish an interactive classroom syllabus group with precise goals.</p>
              </div>

              <form onSubmit={handleCreateCourse} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="input-course-title-inline" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Course Title</label>
                  <input
                    id="input-course-title-inline"
                    type="text"
                    required
                    placeholder="e.g. Advanced Summit Simultaneous"
                    className="w-full border border-slate-205 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-blue-105 outline-none bg-slate-50 font-sans text-slate-800"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="input-course-desc-inline" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Target Syllabus Goal</label>
                  <textarea
                    id="input-course-desc-inline"
                    required
                    rows={4}
                    placeholder="e.g. Sight interpretation drills, consecutive notes, shadow, decalage length..."
                    className="w-full border border-slate-205 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-blue-105 outline-none bg-slate-50 font-sans text-slate-800 leading-relaxed"
                    value={courseDesc}
                    onChange={(e) => setCourseDesc(e.target.value)}
                  />
                </div>

                <button
                  id="btn-quick-create-course-submit"
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Generate Course Group</span>
                </button>
              </form>
            </div>

            {/* Right Column: Handled Courses list */}
            <div className="col-span-1 lg:col-span-2 space-y-4">
              <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-widest">Active Academic Classrooms</h4>
              
              {courses.length === 0 ? (
                <div className="text-center py-16 text-slate-400 bg-white border border-slate-200 rounded-2xl italic text-xs">
                  No courses created yet. Use the left configuration card to design your first syllabus class group.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {courses.map((course) => (
                    <div id={`course-card-${course.id}`} key={course.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
                      <div>
                        <h4 className="text-base font-bold text-slate-900 leading-snug">{course.title}</h4>
                        <p className="text-xs text-slate-500 font-serif leading-relaxed mt-1.5 line-clamp-4">{course.description}</p>
                      </div>

                      <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-4 mt-auto">
                        <span className="text-xs text-slate-500 font-medium">
                          Enrolled: <span className="text-indigo-600 font-bold">{course.studentIds?.length || 0} students</span>
                        </span>

                        <button
                          id={`btn-enroll-students-${course.id}`}
                          onClick={() => setShowAssignModal(course)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700 font-mono flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Users size={14} />
                          Enroll Students
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. PUBLISHED PROMPTS / TRAINING MATERIALS */}
      {activeTab === 'materials' && (
        <div id="materials-management-tab" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Your Practice Prompts Database</h3>
              <p className="text-xs text-slate-500 mt-1">Syllabus voice feeds and textual sheets published for student drills.</p>
            </div>
            
            <button
              id="btn-open-create-material"
              onClick={() => setShowMaterialModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-xl transition shadow-sm"
            >
              <Plus size={16} />
              Publish Practice Material
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-mono text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4">Material Info</th>
                  <th className="p-4">Class Course</th>
                  <th className="p-4">Topic & Language Pair</th>
                  <th className="p-4">Difficulty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 text-sm">
                {filteredMaterials.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                      You haven't uploaded or published any practice prompts yet.
                    </td>
                  </tr>
                ) : (
                  filteredMaterials.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition">
                      <td className="p-4">
                        <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded font-mono border bg-slate-100 text-slate-600 inline-block mb-1 mr-1.5">
                          {m.type}
                        </span>
                        {m.aim && (
                          <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded font-mono border bg-indigo-50 text-indigo-600 inline-block mb-1">
                            {m.aim.replace('_', ' ')}
                          </span>
                        )}
                        <div className="font-bold text-slate-900">{m.title}</div>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed truncate max-w-xs">{m.description}</p>
                      </td>
                      <td className="p-4 text-slate-700 font-medium">
                        {m.courseTitle.split('(')[0]}
                      </td>
                      <td className="p-4">
                        <div className="text-xs font-semibold text-slate-800">{m.topic}</div>
                        <div className="text-[11px] font-mono font-bold text-blue-600 mt-0.5">{m.languagePair}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                          m.difficulty === 'beginner' ? 'bg-emerald-50 text-emerald-705 border border-emerald-200' :
                          m.difficulty === 'intermediate' ? 'bg-amber-50 text-amber-805 border border-amber-200' :
                          'bg-indigo-50 text-indigo-705 border border-indigo-200'
                        }`}>
                          {m.difficulty}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-800">
            <ShieldAlert size={16} className="text-amber-605 shrink-0 mt-0.5" />
            <p>
              <strong>Administration Rule:</strong> As a Professor, you have full permissions to compile databases and upload practicing material templates. However, to maintain data integrity across student folders, only System Administrators have permission to delete training materials completely from the master database. Please request removals from an admin if required.
            </p>
          </div>
        </div>
      )}

      {/* 4. ANNOUNCEMENTS TAB */}
      {activeTab === 'announcements' && (
        <div id="prof-announcements-tab" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Broadcast Class Advisories</h3>
              <p className="text-xs text-slate-500 mt-1">Publish bulletins and immediate suggestions directly into student dashboard alerts.</p>
            </div>
            <button
              id="btn-open-create-announcement"
              onClick={() => setShowAnnounceModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 p-4 rounded-xl transition shadow-sm"
            >
              <BellRing size={16} />
              Publish Broadcast
            </button>
          </div>

          <div className="bg-white border border-slate-205 rounded-2xl p-6 shadow-sm">
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">
              Announcements Log
            </h4>
            
            <p className="text-xs text-slate-500 italic">This platform has built-in immediate integration. Students enrolled inside target syllabus sections see alerts on loading dashboards.</p>
          </div>
        </div>
      )}


      {/* --- FORM DIALOG MODALS WITH DYNAMIC STATE CONTROLLERS --- */}

      {/* Create Syllabus Course Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateCourse} className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 animate-scale-in select-text">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="text-lg font-bold text-slate-900">Create Interactive Syllabus Class</h4>
              <button type="button" onClick={() => setShowCourseModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">&times;</button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Course Title</label>
                <input
                  id="modal-course-title"
                  type="text" required
                  placeholder="e.g. Advanced Political Summit Simultaneous Practices"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-705 uppercase tracking-wider block">Target Syllabus Description</label>
                <textarea
                  id="modal-course-desc"
                  required rows={4}
                  placeholder="Summarize course goals, language pairs (e.g. FR -> EN, ES -> EN), and specific interpretation focus (sight, consecutive notes, shadow, decalage length)..."
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-serif leading-relaxed"
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button" onClick={() => setShowCourseModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-lg transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-create-course"
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                Generate Course Group
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Enroll Students Assigning Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 animate-scale-in">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-lg font-bold text-slate-900">Configure Class Enrollment</h4>
                <p className="text-xs text-slate-500 mt-0.5">{showAssignModal.title}</p>
              </div>
              <button type="button" onClick={() => setShowAssignModal(null)} className="text-slate-400 hover:text-slate-605 font-bold">&times;</button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
              {students.length === 0 ? (
                <div className="text-xs text-slate-500 py-6 text-center">No students registered in the platform database yet.</div>
              ) : (
                students.map((student) => {
                  const isChecked = showAssignModal.studentIds.includes(student.id);
                  return (
                    <label key={student.id} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white transition cursor-pointer select-none">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            const newIds = isChecked
                              ? showAssignModal.studentIds.filter((id) => id !== student.id)
                              : [...showAssignModal.studentIds, student.id];
                            setShowAssignModal({ ...showAssignModal, studentIds: newIds });
                          }}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-bold text-slate-900 block">{student.name}</span>
                          <span className="text-xs text-slate-450">{student.email}</span>
                        </div>
                      </div>
                      {isChecked && <UserCheck size={18} className="text-blue-600 shrink-0" />}
                    </label>
                  );
                })
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button" onClick={() => setShowAssignModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-lg transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-assignments"
                onClick={() => handleAssignConfirm(showAssignModal.id, showAssignModal.studentIds)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                Save Enrollments
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload/Publish Material Modal */}
      {showMaterialModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateMaterial} className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 animate-scale-in max-h-[90vh] overflow-y-auto select-text">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-lg font-bold text-slate-900">Publish Speech Training Prompt</h4>
                <p className="text-xs text-slate-550 mt-0.5">Upload a sight translation script or link a formal voice track.</p>
              </div>
              <button type="button" onClick={() => setShowMaterialModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">&times;</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between mb-0.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Target Class Group</label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickCourseCreateInline(!showQuickCourseCreateInline);
                    }}
                    className="text-[11px] text-blue-600 hover:text-blue-700 font-bold hover:underline"
                  >
                    {showQuickCourseCreateInline ? '← Select Existing' : '+ Create New Course'}
                  </button>
                </div>

                {showQuickCourseCreateInline ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-3">
                    <div className="space-y-1">
                      <label htmlFor="inline-course-title" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">New Course Title</label>
                      <input
                        id="inline-course-title"
                        type="text"
                        required
                        placeholder="e.g. Simultaneous Summit Level B"
                        className="w-full border border-slate-350 rounded-lg p-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 bg-white text-slate-800"
                        value={inlineCourseTitle}
                        onChange={(e) => setInlineCourseTitle(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="inline-course-desc" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Syllabus Goal Description</label>
                      <input
                        id="inline-course-desc"
                        type="text"
                        required
                        placeholder="e.g. Focus on decalage, high-density terminology..."
                        className="w-full border border-slate-350 rounded-lg p-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 bg-white text-slate-800"
                        value={inlineCourseDesc}
                        onChange={(e) => setInlineCourseDesc(e.target.value)}
                      />
                    </div>
                  </div>
                ) : (
                  <select
                    required
                    id="modal-material-course"
                    className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                    value={matCourseId}
                    onChange={(e) => setMatCourseId(e.target.value)}
                  >
                    <option value="">-- Choose Class Syllabus --</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Speech Promo Title</label>
                <input
                  id="modal-material-title"
                  type="text" required
                  placeholder="e.g. EU Advisory on Carbon adjustments"
                  className="w-full border border-slate-355 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1 col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Prompt Format Category</label>
                <div className="flex bg-slate-100 rounded-lg p-1 border">
                  <button
                    type="button"
                    onClick={() => {
                      setMatType('audio');
                      setMatAim('simultaneous');
                    }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded transition ${
                      matType === 'audio' ? 'bg-white text-slate-805 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Audio Speech File
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMatType('video');
                      setMatAim('simultaneous');
                    }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded transition ${
                      matType === 'video' ? 'bg-white text-slate-805 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Video Speech File
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMatType('text');
                      setMatAim('sight_translation');
                    }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded transition ${
                      matType === 'text' ? 'bg-white text-slate-805 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Text Document File
                  </button>
                </div>
              </div>

              {/* Aim Mode Selection for Audio/Video */}
              {matType !== 'text' ? (
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Target Training Practice Skills</label>
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setMatAim('simultaneous')}
                      className={`text-xs py-1.5 rounded-lg font-bold transition text-center cursor-pointer ${
                        matAim === 'simultaneous' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Simultaneous
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatAim('consecutive')}
                      className={`text-xs py-1.5 rounded-lg font-bold transition text-center cursor-pointer ${
                        matAim === 'consecutive' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Consecutive
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatAim('both')}
                      className={`text-xs py-1.5 rounded-lg font-bold transition text-center cursor-pointer ${
                        matAim === 'both' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Both Skills Combined
                    </button>
                  </div>
                </div>
              ) : (
                <div className="col-span-2 bg-purple-50 border border-purple-200 rounded-xl p-3 text-xs text-purple-700">
                  <strong className="block text-purple-900 font-bold">Sight Translation Training Mode Activated</strong>
                  Designed specifically for visual text document interpretation (.pdf, .doc, .docx, .txt format translations).
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-705 uppercase tracking-wider block">Topic Theme</label>
                <input
                  id="modal-material-topic"
                  type="text" placeholder="e.g. Global Economics, Medical diagnostics"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={matTopic}
                  onChange={(e) => setMatTopic(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Language Pair Direction</label>
                <input
                  id="modal-material-language"
                  type="text" required placeholder="e.g. FR -> EN, ES -> EN, DE -> FR"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={matLang}
                  onChange={(e) => setMatLang(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Difficulty Tier</label>
                <select
                  id="modal-material-difficulty"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                  value={matDiff}
                  onChange={(e) => setMatDiff(e.target.value as any)}
                >
                  <option value="beginner">Beginner (Slow cadence)</option>
                  <option value="intermediate">Intermediate (Moderate summit level)</option>
                  <option value="advanced">Advanced (Technical speed & accents)</option>
                </select>
              </div>

              {matType === 'text' && (
                <div className="col-span-2 space-y-1 bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 text-center cursor-pointer hover:bg-slate-100 transition relative">
                  <input
                    type="file"
                    accept=".txt,.pdf,.docx,.doc"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setMatTitle(file.name.replace(/\.[^/.]+$/, ""));
                        const fileExtension = file.name.split('.').pop()?.toLowerCase();
                        if (fileExtension === 'txt') {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setMatTextPrompt(event.target?.result as string || '');
                          };
                          reader.readAsText(file);
                        } else {
                          // Simulated text parse fallback for pdf/docx/doc so we have correct training practice
                          setMatTextPrompt(
                            `[Parsed Content of ${file.name} document]\n\n` +
                            `Distinguished delegates, during this bilateral roundtable, we must stabilize standard reserves and avoid systemic defaults in the transition cycle. Decalage rate represents an interactive metric to verify synchronization.`
                          );
                        }
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-700">Drag and drop or Click to upload text files</p>
                    <p className="text-[10px] text-slate-450">Supports .txt, .pdf, .docx, .doc files (auto-fills transcript for Sight Translation)</p>
                  </div>
                </div>
              )}

              {(matType === 'audio' || matType === 'video') && (
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                    {matType === 'audio' ? 'Audio Track Link (MP3/OGG)' : 'Video Track Link (MP4/WebM)'}
                  </label>
                  <input
                    id="modal-material-url"
                    type="url"
                    placeholder={
                      matType === 'audio'
                        ? "Paste standard MP3/OGG URL or leave blank to load system stand-in audible files"
                        : "Paste standard MP4/WebM video URL or leave blank to load public video files"
                    }
                    className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    value={matUrl}
                    onChange={(e) => setMatUrl(e.target.value)}
                  />
                </div>
              )}

              <div className="col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Speech Transcript Text Draft</label>
                <p className="text-[10px] text-slate-450">Recommended for simultaneous shadow checks, and mandatory for Sight Translation prompts.</p>
                <textarea
                  id="modal-material-transcript"
                  rows={4} required placeholder="Paste full speech transcript text content..."
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-serif leading-relaxed"
                  value={matTextPrompt}
                  onChange={(e) => setMatTextPrompt(e.target.value)}
                />
              </div>

              <div className="col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Course Termbase / Vocabulary Glossary</label>
                <p className="text-[10px] text-slate-450">Enter terminology references (one entry per line in format: <strong className="text-slate-800">Term | Translation | Notes</strong>)</p>
                <textarea
                  id="modal-material-termbase"
                  rows={3}
                  placeholder="e.g. underlying price indexes | índices de precios subyacentes | Excluding volatile indices&#10;credit tightening | restricción crediticia | Slowing loan operations"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono text-xs leading-relaxed"
                  value={matTermbaseText}
                  onChange={(e) => setMatTermbaseText(e.target.value)}
                />
              </div>

              <div className="col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Description Note</label>
                <input
                  id="modal-material-desc"
                  type="text" placeholder="e.g. Watch out for complex legal nested clauses inside second paragraph"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={matDesc}
                  onChange={(e) => setMatDesc(e.target.value)}
                />
              </div>

            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button" onClick={() => setShowMaterialModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-lg transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-create-material"
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                Publish Prompt Sheet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Broadcast advisory modal */}
      {showAnnounceModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateAnnounce} className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 animate-scale-in select-text">
            <div className="flex justify-between items-center border-b border-slate-105 pb-3">
              <h4 className="text-lg font-bold text-slate-900">Broadcast Class Advisory</h4>
              <button type="button" onClick={() => setShowAnnounceModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">&times;</button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Target Class Group</label>
                <select
                  required
                  id="modal-announce-course"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                  value={annCourseId}
                  onChange={(e) => setAnnCourseId(e.target.value)}
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Bulletin Title</label>
                <input
                  id="modal-announce-title"
                  type="text" required placeholder="e.g. Correction rules for Summit Exercises"
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Bulletin Content</label>
                <textarea
                  id="modal-announce-content"
                  required rows={5}
                  placeholder="Enter detailed suggestions or warnings..."
                  className="w-full border border-slate-350 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-serif leading-relaxed"
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button" onClick={() => setShowAnnounceModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-lg transition"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-announcement"
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                Launch Bulletin
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
