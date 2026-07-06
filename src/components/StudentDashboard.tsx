/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { BookOpen, AlertCircle, FileText, History, Star, ArrowRight, Book, Speech, Trophy, Send, CheckCircle2 } from 'lucide-react';
import { User, Course, Material, Submission, Announcement } from '../types';
import MediaViewer from './MediaViewer';
import AudioRecorder from './AudioRecorder';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface StudentDashboardProps {
  user: User;
}

export default function StudentDashboard({ user }: StudentDashboardProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeTab, setActiveTab ] = useState<'practice' | 'submissions' | 'announcements' | 'progress'>('practice');

  // Recording capture intermediate states
  const [recordedBase64, setRecordedBase64] = useState<string>('');
  const [recordedDuration, setRecordedDuration] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [playbackCommand, setPlaybackCommand] = useState<{ action: 'play' | 'pause' | 'stop' | 'reset'; timestamp: number } | null>(null);

  // Fetch student courses, submissions, and general announcements
  useEffect(() => {
    fetchCourses();
    fetchSubmissions();
    fetchAnnouncements();
  }, [user]);

  // Load materials when selectedCourse changes
  useEffect(() => {
    if (selectedCourse) {
      fetchMaterials(selectedCourse.id);
    } else {
      setMaterials([]);
      setSelectedMaterial(null);
    }
  }, [selectedCourse]);

  const fetchCourses = async () => {
    try {
      const res = await fetch(`/api/courses?role=student&userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
        if (data.length > 0) {
          setSelectedCourse(data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
    }
  };

  const fetchMaterials = async (courseId: string) => {
    try {
      const res = await fetch(`/api/materials?courseId=${courseId}`);
      if (res.ok) {
        const data = await res.json();
        setMaterials(data);
        if (data.length > 0) {
          setSelectedMaterial(data[0]);
          // Reset recording states when changing materials
          setRecordedBase64('');
          setRecordedDuration(0);
          setSubmitSuccess(false);
        } else {
          setSelectedMaterial(null);
        }
      }
    } catch (err) {
      console.error('Failed to load course materials:', err);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const res = await fetch(`/api/submissions?role=student&userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data);
      }
    } catch (err) {
      console.error('Failed to load submissions:', err);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch('/api/announcements');
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data);
      }
    } catch (err) {
      console.error('Failed to load announcements:', err);
    }
  };

  const handleRecordingComplete = (base64Data: string, durationSec: number) => {
    setRecordedBase64(base64Data);
    setRecordedDuration(durationSec);
    setSubmitSuccess(false);
  };

  const handleSubmission = async () => {
    if (!selectedMaterial || !selectedCourse || !recordedBase64) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialId: selectedMaterial.id,
          courseId: selectedCourse.id,
          studentId: user.id,
          studentName: user.name,
          audioBase64: recordedBase64,
          duration: recordedDuration,
        }),
      });

      if (response.ok) {
        setSubmitSuccess(true);
        setRecordedBase64('');
        setRecordedDuration(0);
        fetchSubmissions(); // reload submissions history
      } else {
        const errorData = await response.json();
        alert(`Submission failed: ${errorData.error}`);
      }
    } catch (err) {
      console.error('Submission request failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter announcements down to courses this student is registered to
  const assignedCourseIds = courses.map((c) => c.id);
  const filteredAnnouncements = announcements.filter((a) => assignedCourseIds.includes(a.courseId));

  // Analytics helper methods
  const gradedSubmissions = submissions
    .filter((s) => s.status === 'reviewed' && s.feedback)
    .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

  const chartData = gradedSubmissions.map((s, index) => ({
    name: `Rendition ${index + 1}`,
    score: s.feedback?.rating || 0,
    title: s.materialTitle,
  }));

  const avgRating = gradedSubmissions.length > 0
    ? Math.round(gradedSubmissions.reduce((acc, s) => acc + (s.feedback?.rating || 0), 0) / gradedSubmissions.length)
    : 0;

  const totalPracticeSeconds = submissions.reduce((acc, s) => acc + s.duration, 0);
  const totalPracticeMins = Math.round(totalPracticeSeconds / 60);

  return (
    <div id="student-dashboard" className="max-w-7xl mx-auto px-4 py-8 select-text">
      {/* Welcome & Stats Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-850">
        <div>
          <span className="text-blue-400 text-xs font-semibold uppercase tracking-wider">Interpret Student Dashboard</span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-1">Ready to Practice, {user.name}?</h2>
          <p className="text-slate-450 mt-1.5 text-sm max-w-xl">
            Select your assigned course training prompts, adjust speech rates to develop continuous décollage, record oral renditions, and review your feedback scores.
          </p>
        </div>
        
        {/* Dynamic High-Contrast Stats Banner */}
        <div className="grid grid-cols-3 gap-6 bg-slate-950 p-4 rounded-xl border border-slate-800 shrink-0">
          <div className="text-center">
            <span className="block text-xl font-mono font-bold text-amber-400">{submissions.length}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Renditions</span>
          </div>
          <div className="text-center border-l border-slate-800 pl-4 pr-1">
            <span className="block text-xl font-mono font-bold text-emerald-400">{avgRating ? `${avgRating}%` : 'N/A'}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Avg Score</span>
          </div>
          <div className="text-center border-l border-slate-800 pl-4">
            <span className="block text-xl font-mono font-bold text-indigo-400">{totalPracticeMins}</span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Mins</span>
          </div>
        </div>
      </div>

      {/* Tabs Menu Navigation */}
      <div className="flex border-b border-slate-200 mb-6 gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('practice')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg ${
            activeTab === 'practice'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-805 hover:bg-slate-50'
          }`}
        >
          <BookOpen size={16} />
          <span>Active Practice Arena</span>
        </button>
        <button
          onClick={() => setActiveTab('submissions')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg ${
            activeTab === 'submissions'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:bg-slate-50'
          }`}
        >
          <History size={16} />
          <span>Renditions & Feedback ({submissions.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg ${
            activeTab === 'announcements'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:bg-slate-50'
          }`}
        >
          <AlertCircle size={16} />
          <span>Announcements ({filteredAnnouncements.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('progress')}
          className={`flex items-center gap-2 py-3 px-4 font-medium text-sm transition border-b-2 rounded-t-lg ${
            activeTab === 'progress'
              ? 'border-blue-600 text-blue-600 bg-blue-50/40 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:bg-slate-50'
          }`}
        >
          <Trophy size={16} />
          <span>Progress Timeline</span>
        </button>
      </div>

      {/* RENDER ACTIVE PRACTICE TAB */}
      {activeTab === 'practice' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Hand Assigned Materials Selector */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Book size={16} className="text-blue-500" />
                Assigned Courses
              </h3>
              {courses.length === 0 ? (
                <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-201 rounded-xl">
                  You are not currently enrolled in any courses. Contact your professor to assign you.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {courses.map((course) => (
                    <button
                      key={course.id}
                      onClick={() => {
                        setSelectedCourse(course);
                        setRecordedBase64('');
                        setSubmitSuccess(false);
                      }}
                      className={`w-full text-left p-3 rounded-xl transition text-sm flex flex-col gap-1 ${
                        selectedCourse?.id === course.id
                          ? 'bg-blue-50 text-blue-900 border-l-4 border-blue-600 shadow-sm font-medium'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="font-semibold">{course.title}</span>
                      <span className="text-xs text-slate-500 leading-snug truncate">{course.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedCourse && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-bold text-slate-805 uppercase tracking-widest flex items-center gap-2">
                    <Speech size={16} className="text-blue-500" />
                    Curated Materials
                  </h3>
                  <span className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full font-mono font-medium">
                    {materials.length} items
                  </span>
                </div>
                
                {materials.length === 0 ? (
                  <div className="text-xs text-slate-500 py-10 text-center border border-dashed border-slate-200 rounded-xl">
                    No materials published inside this course yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {materials.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setSelectedMaterial(m);
                          setRecordedBase64('');
                          setSubmitSuccess(false);
                        }}
                        className={`w-full text-left p-3 rounded-xl transition border text-sm flex flex-col gap-2 ${
                          selectedMaterial?.id === m.id
                            ? 'bg-slate-50 border-blue-605 shadow-sm font-medium'
                            : 'bg-white border-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-15 w-full">
                          <span className="font-bold text-slate-800 line-clamp-2">{m.title}</span>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-mono font-bold shrink-0 ${
                              m.type === 'audio' ? 'bg-indigo-50 text-indigo-705 border border-indigo-200' :
                              m.type === 'video' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                              'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}>
                              {m.type}
                            </span>
                            {m.aim && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-100 text-slate-500 font-mono border">
                                {m.aim.replace('_', ' ')}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between text-xs text-slate-550 w-full font-mono mt-1">
                          <span>{m.languagePair}</span>
                          <span className="capitalize">{m.difficulty}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Hand Active Player & Real-time Recorder */}
          <div className="lg:col-span-8 space-y-6">
            {selectedMaterial ? (
              <div className="space-y-6">
                {/* Visual prompts wrapper */}
                <MediaViewer material={selectedMaterial} playbackCommand={playbackCommand} />

                {/* Micro Recording widget with interactive capture states */}
                <AudioRecorder
                  onRecordingComplete={handleRecordingComplete}
                  onRecordingStart={() => {
                    const isSimultaneous = selectedMaterial?.aim === 'simultaneous' || selectedMaterial?.aim === 'both' ||
                                           (selectedCourse?.title || '').toLowerCase().includes('simultaneous') ||
                                           (selectedMaterial?.courseTitle || '').toLowerCase().includes('simultaneous');
                    if (isSimultaneous) {
                      setPlaybackCommand({ action: 'play', timestamp: Date.now() });
                    }
                  }}
                  onRecordingStop={() => {
                    const isSimultaneous = selectedMaterial?.aim === 'simultaneous' || selectedMaterial?.aim === 'both' ||
                                           (selectedCourse?.title || '').toLowerCase().includes('simultaneous') ||
                                           (selectedMaterial?.courseTitle || '').toLowerCase().includes('simultaneous');
                    if (isSimultaneous) {
                      setPlaybackCommand({ action: 'pause', timestamp: Date.now() });
                    }
                  }}
                  onRecordingReset={() => {
                    setPlaybackCommand({ action: 'reset', timestamp: Date.now() });
                  }}
                />

                {/* Real-time Base64 Submission Bar */}
                {recordedBase64 && (
                  <div className="bg-blue-50 border border-blue-150 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                        <CheckCircle2 size={24} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Rendition recorded successfully!</h4>
                        <p className="text-xs text-slate-550 mt-0.5">Ready to transmit your translation piece for Prof. Vance’s evaluation.</p>
                      </div>
                    </div>
                    
                    <button
                      id="btn-submit-rendition"
                      onClick={handleSubmission}
                      disabled={isSubmitting}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-xl transition shadow-lg shadow-blue-500/20 disabled:bg-blue-400"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <Send size={16} />
                          Send to Professor
                        </>
                      )}
                    </button>
                  </div>
                )}

                {submitSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-5 flex items-center gap-3">
                    <CheckCircle2 size={24} className="text-emerald-600" />
                    <div>
                      <h4 className="font-bold text-sm">Submission Complete!</h4>
                      <p className="text-xs opacity-90">Your rendition has been uploaded to the server and logged. You will receive a notification when graded.</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-4">
                <BookOpen size={48} className="text-slate-300 animate-pulse" />
                <div>
                  <h3 className="font-semibold text-lg text-slate-800">No Prompt Selected</h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-sm">Please select a course and pick a published speech template on the list to load practice options.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RECEIVE DETAILED PERSISTENT SUBMISSIONS TAB */}
      {activeTab === 'submissions' && (
        <div id="submissions-history-tab" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Your Practice History</h3>
              <p className="text-xs text-slate-500 mt-1">Review your submitted spoken renditions, grading rubrics, and professor comments.</p>
            </div>
            <span className="font-mono text-xs text-slate-500">Total Submissions: {submissions.length}</span>
          </div>

          {submissions.length === 0 ? (
            <div className="text-center py-16 text-slate-400 border border-dashed border-slate-200 rounded-xl">
              <History size={40} className="mx-auto mb-2 text-slate-300" />
              <p className="font-medium text-slate-700">No submissions found</p>
              <p className="text-xs mt-1">Record and submit a speech translation from the Practice Arena to populate your log.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {submissions.map((submission) => (
                <div
                  key={submission.id}
                  id={`sub-item-${submission.id}`}
                  className="border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-bold uppercase">
                        {submission.courseTitle}
                      </span>
                      <h4 className="text-lg font-bold text-slate-900 mt-1.5">{submission.materialTitle}</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Submitted: <span className="font-semibold">{new Date(submission.recordedAt).toLocaleString()}</span>
                        {submission.duration > 0 && ` • Duration: ${Math.floor(submission.duration / 60)}m ${submission.duration % 60}s`}
                      </p>
                    </div>

                    <div>
                      {submission.status === 'reviewed' ? (
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-xs text-slate-500 block uppercase font-bold tracking-widest">GRADE</span>
                            <span className="font-mono text-2xl font-black text-blue-700">{submission.feedback?.rating}/100</span>
                          </div>
                          <span className="px-3 py-1 bg-emerald-100 text-emerald-805 rounded-full text-xs font-semibold uppercase">
                            Graded
                          </span>
                        </div>
                      ) : (
                        <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold uppercase animate-pulse">
                          Pending Professor Review
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Student Audio Playback */}
                  <div className="flex flex-wrap items-center gap-4 mb-6">
                    <div className="text-xs text-slate-500 font-medium">Your Recorded Translation:</div>
                    {submission.audioUrl ? (
                      <audio controls src={submission.audioUrl} className="h-9 max-w-full rounded bg-slate-50" />
                    ) : (
                      <span className="text-xs text-slate-400 italic">No audio track found (pre-graded seed material)</span>
                    )}
                  </div>

                  {/* Detailed Grading Feedback */}
                  {submission.status === 'reviewed' && submission.feedback && (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex justify-between items-center mb-3">
                        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Evaluation from {submission.feedback.reviewerName}
                        </div>
                        <span className="text-xs text-slate-500">
                          {new Date(submission.feedback.gradedAt).toLocaleDateString()}
                        </span>
                      </div>

                      <p className="text-sm font-serif leading-relaxed text-slate-800 whitespace-pre-wrap pl-3 border-l-2 border-indigo-500 italic">
                        "{submission.feedback.comments}"
                      </p>

                      {/* Criteria scores */}
                      {submission.feedback.criteriaScores && (
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200/60">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">ACCURACY</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${submission.feedback.criteriaScores.accuracy * 10}%` }} />
                              </div>
                              <span className="text-xs font-mono font-bold text-slate-705">{submission.feedback.criteriaScores.accuracy}/10</span>
                            </div>
                          </div>
                          
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">FLUENCY</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${submission.feedback.criteriaScores.fluency * 10}%` }} />
                              </div>
                              <span className="text-xs font-mono font-bold text-slate-705">{submission.feedback.criteriaScores.fluency}/10</span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">TERMINOLOGY</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${submission.feedback.criteriaScores.terminology * 10}%` }} />
                              </div>
                              <span className="text-xs font-mono font-bold text-slate-705">{submission.feedback.criteriaScores.terminology}/10</span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">DELIVERY</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${submission.feedback.criteriaScores.delivery * 10}%` }} />
                              </div>
                              <span className="text-xs font-mono font-bold text-slate-750">{submission.feedback.criteriaScores.delivery}/10</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Voiced Comments */}
                      {submission.feedback.audioUrl && (
                        <div className="mt-4 pt-4 border-t border-slate-200/60 flex items-center gap-3">
                          <span className="text-xs text-slate-500 font-medium">Voiced Audio Feedback comments:</span>
                          <audio controls src={submission.feedback.audioUrl} className="h-9 max-w-full rounded bg-white shadow-sm" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {activeTab === 'announcements' && (
        <div id="announcements-section" className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3">Course Announcements & Advisories</h3>
            <p className="text-xs text-slate-500 mt-1">Keep track of upcoming deadlines, simultaneous mechanics insights, and speech corrections publishings.</p>

            {filteredAnnouncements.length === 0 ? (
              <div className="text-center py-20 text-slate-400">
                <AlertCircle size={32} className="mx-auto mb-2 text-slate-300" />
                <p className="font-semibold text-slate-750">No announcements published</p>
                <p className="text-xs">Your professors have not published any notifications for your enrolled courses.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-150 mt-4">
                {filteredAnnouncements.map((ann) => (
                  <div key={ann.id} className="py-5 select-text">
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <span className="bg-slate-100 text-slate-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                        {ann.courseTitle}
                      </span>
                      <span className="text-xs text-slate-450">{new Date(ann.createdAt).toLocaleDateString()}</span>
                    </div>
                    
                    <h4 className="text-base font-bold text-slate-905">{ann.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Published by: <span className="font-bold">{ann.professorName}</span></p>
                    
                    <p className="text-sm text-slate-700 leading-relaxed mt-3 whitespace-pre-wrap font-serif border-l-2 border-slate-300 pl-4 bg-slate-50/50 p-3 rounded">
                      {ann.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PROGRESS TAB - RECHARTS */}
      {activeTab === 'progress' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Your Performance Progress</h3>
            <p className="text-xs text-slate-500 mt-1">Review statistical trends, ratings progress over time, and core evaluation metrics.</p>
          </div>

          {chartData.length === 0 ? (
            <div className="text-center py-16 text-slate-400 border border-dashed border-slate-200 rounded-xl">
              <Trophy size={40} className="mx-auto mb-2 text-slate-305" />
              <p className="font-medium text-slate-700">Analytics pending graduation data</p>
              <p className="text-xs mt-1">Once your professor grades your submitted interpretation pieces, rating trends will graph here automatically.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Analytics Summary */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                  <span className="text-slate-450 text-[10px] uppercase font-bold tracking-widest block">Average Score</span>
                  <div className="text-2xl font-bold font-mono text-blue-700 mt-1">{avgRating}%</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                  <span className="text-slate-450 text-[10px] uppercase font-bold tracking-widest block">Core Skills Peak</span>
                  <div className="text-2xl font-bold font-mono text-blue-750 mt-1">Accuracy</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                  <span className="text-slate-450 text-[10px] uppercase font-bold tracking-widest block">Graded Pieces</span>
                  <div className="text-2xl font-bold font-mono text-blue-750 mt-1">{gradedSubmissions.length}</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                  <span className="text-slate-450 text-[10px] uppercase font-bold tracking-widest block">Practice Hours</span>
                  <div className="text-2xl font-bold font-mono text-blue-750 mt-1">{Math.round(totalPracticeMins / 60 * 10) / 10}h</div>
                </div>
              </div>

              {/* Chart Canvas */}
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
                <h4 className="text-xs font-bold text-slate-750 uppercase tracking-wider mb-4">Grading Score Progression Line</h4>
                <div className="h-64 sm:h-80 w-full" id="students-recharts-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis domain={[50, 100]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                        itemStyle={{ color: '#63b3ed' }}
                        labelStyle={{ fontWeight: 'bold' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="#2563eb"
                        strokeWidth={3}
                        activeDot={{ r: 8 }}
                        dot={{ r: 5, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
