/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'student' | 'professor' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  professorId: string;
  professorName: string;
  studentIds: string[]; // Assigned student user IDs
  createdAt: string;
}

export type MaterialType = 'audio' | 'video' | 'text';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingAim = 'simultaneous' | 'consecutive' | 'both' | 'sight_translation';

export interface TermbaseEntry {
  term: string;
  translation: string;
  notes?: string;
}

export interface Material {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  description: string;
  type: MaterialType;
  aim: TrainingAim; // The intended learning mode for this material
  url: string; // URL to standard resource (or local upload /api/uploads/*)
  duration?: string; // e.g. "03:45"
  difficulty: DifficultyLevel;
  languagePair: string; // e.g., "EN -> ES", "FR -> EN"
  topic: string; // e.g., "Economics", "Politics", "Medical"
  textPrompt?: string; // Optional full transcript or prompt txt
  termbase?: TermbaseEntry[]; // Optional terminology list provided by professor
  professorId: string;
  createdAt: string;
}

export interface Feedback {
  id: string;
  submissionId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number; // 0 to 100 score
  comments: string;
  criteriaScores?: {
    accuracy: number; // 0-10
    fluency: number; // 0-10
    terminology: number; // 0-10
    delivery: number; // 0-10
  };
  audioUrl?: string; // Optional voiced feedback recording from professor
  gradedAt: string;
}

export interface Submission {
  id: string;
  materialId: string;
  materialTitle: string;
  courseId: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  audioUrl: string; // URL of recorded audio WebM/WAV file
  recordedAt: string;
  duration: number; // seconds
  status: 'pending' | 'reviewed';
  feedback: Feedback | null;
}

export interface Announcement {
  id: string;
  courseId: string;
  courseTitle: string;
  professorId: string;
  professorName: string;
  title: string;
  content: string;
  createdAt: string;
}
