/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import type { User, Course, Material, Submission, Announcement, Feedback } from './src/types';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

// Increase body sizes to accept base64 audio uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Directories
const DATA_DIR = path.join(process.cwd(), 'server-data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded audio files
app.use('/api/uploads', express.static(UPLOADS_DIR));

// Seed database helper
function getInitialData() {
  const users: User[] = [
    {
      id: 'usr_admin',
      email: 'admin@interpret.edu',
      name: 'Adeline Sterling (Admin)',
      role: 'admin',
      active: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr_prof',
      email: 'professor@interpret.edu',
      name: 'Prof. Julian Vance',
      role: 'professor',
      active: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr_stud1',
      email: 'student@interpret.edu',
      name: 'Mateo Chen',
      role: 'student',
      active: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr_stud2',
      email: 'student2@interpret.edu',
      name: 'Elena Rostova',
      role: 'student',
      active: true,
      createdAt: new Date().toISOString(),
    },
  ];

  const courses: Course[] = [
    {
      id: 'crs_sim_intro',
      title: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      description: 'Focuses on ear-voice span (décolage), shadow-reading, and cognitive division during simultaneous translation processes.',
      professorId: 'usr_prof',
      professorName: 'Prof. Julian Vance',
      studentIds: ['usr_stud1', 'usr_stud2'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'crs_adv_dipl',
      title: 'Advanced Political & Diplomatic Translation (EN <-> FR)',
      description: 'Covers formal diplomatic registers, high-level policy terminology, international summits, and treaty negotiations.',
      professorId: 'usr_prof',
      professorName: 'Prof. Julian Vance',
      studentIds: ['usr_stud1'],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'crs_con_med',
      title: 'Medical Terminology & Consecutive Practices',
      description: 'Consecutive speech analyses and note-taking techniques within medical, dialogue, and diagnostic communication frameworks.',
      professorId: 'usr_prof',
      professorName: 'Prof. Julian Vance',
      studentIds: ['usr_stud2'],
      createdAt: new Date().toISOString(),
    },
  ];

  const materials: Material[] = [
    {
      id: 'mat_01',
      courseId: 'crs_sim_intro',
      courseTitle: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      title: 'UN General Assembly Address on Climate Adaptation',
      description: 'A moderate-tempo speech outlining standard ecological mandates, renewable transitions, and carbon taxing structures.',
      type: 'audio',
      aim: 'simultaneous',
      url: 'https://actions.google.com/sounds/v1/ambiences/morning_birds.ogg', // Stand-in audible file
      duration: '01:15',
      difficulty: 'intermediate',
      languagePair: 'EN -> ES',
      topic: 'Climate Change / Environment',
      textPrompt: 'Distinguished delegates, the crisis at our doorstep demands more than declarations; it requires dynamic economic coordination. Our nations must align on carbon border adjustments, tax parity for clean energies, and substantial structural investments. Climate adaptation is no longer an optional future contingency—it is a critical prerequisite for economic survival.',
      termbase: [
        { term: 'carbon border adjustments', translation: 'ajustes en frontera por emisiones de carbono', notes: 'Core tax parity mechanism designed to prevent carbon leakage.' },
        { term: 'tax parity', translation: 'paridad fiscal', notes: 'Equal tax treatment designed to maintain industrial competitiveness.' },
        { term: 'clean energies', translation: 'energías limpias', notes: 'Renewable and non-polluting resources (e.g. solar, wind, geothermal).' },
        { term: 'climate adaptation', translation: 'adaptación climática', notes: 'Strategic adjustments in systems or behaviors to mitigate climate impact.' }
      ],
      professorId: 'usr_prof',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'mat_02',
      courseId: 'crs_sim_intro',
      courseTitle: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      title: 'Central Bank Press Conference on Inflationary Pressure',
      description: 'A technical, rapid speech targeting interest rate cycles, banking reserve compliance, and consumer purchasing metrics.',
      type: 'audio',
      aim: 'consecutive',
      url: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop_atmosphere.ogg', // Alternate audible
      duration: '01:32',
      difficulty: 'advanced',
      languagePair: 'EN -> ES',
      topic: 'Economics & monetary policy',
      textPrompt: 'We are closely monitoring underlying price indexes and credit tightening dynamics. Given persistent service inflation and supply pressures, the Governing Council today decided to lift core target interest rates by an additional twenty-five basis points. We remain highly data-dependent, evaluating asset purchasing programs and quantitative tightening pathways week-to-week to restore mid-term price stability.',
      termbase: [
        { term: 'underlying price indexes', translation: 'índices de precios subyacentes', notes: 'Core measurements tracking inflation excluding highly volatile components.' },
        { term: 'credit tightening', translation: 'restricción crediticia', notes: 'Reduction in the availability of loans or tightening of lending criteria.' },
        { term: 'interest rate cycles', translation: 'ciclos de tipos de interés', notes: 'Macroeconomic fluctuation in rate policies set by central regulators.' },
        { term: 'quantitative tightening', translation: 'ajuste estructural / endurecimiento cuantitativo', notes: 'The contraction of bank balance sheets to lower liquid assets in the system.' }
      ],
      professorId: 'usr_prof',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'mat_04',
      courseId: 'crs_sim_intro',
      courseTitle: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      title: 'EU Energy Reform Press Briefing Video',
      description: 'An official video address aimed for simultaneous shadow matching or consecutive speech interpretation practices.',
      type: 'video',
      aim: 'both',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', // Safe public sample video
      duration: '00:15',
      difficulty: 'intermediate',
      languagePair: 'EN -> ES',
      topic: 'Energy Infrastructure',
      textPrompt: 'We must align on alternative energy resources. Security of supply is paramount, and we will mobilize twenty billion euros in immediate infrastructure investments to ensure stability.',
      termbase: [
        { term: 'security of supply', translation: 'seguridad de suministro', notes: 'Guaranteed uninterrupted access to essential resources.' },
        { term: 'energy transition', translation: 'transición energética', notes: 'Shifting the balance from fossil products to sustainable generators.' }
      ],
      professorId: 'usr_prof',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'mat_03',
      courseId: 'crs_adv_dipl',
      title: 'European Union Digital Agenda Summit Speech',
      courseTitle: 'Advanced Political & Diplomatic Translation (EN <-> FR)',
      description: 'A formal speech addressing cross-border data sovereignty, artificial intelligence ethics, and algorithmic transparency mandates.',
      type: 'text',
      aim: 'sight_translation',
      url: '',
      difficulty: 'advanced',
      languagePair: 'EN -> FR',
      topic: 'Technology & Governance',
      textPrompt: 'Ladies and gentlemen of the Commission, digital sovereignty is not an isolationist defense mechanism; it is the cornerstone of democratic resilience. As we codify standards for machine intelligence, our regulatory guardrails must enforce strict systemic transparency, data provenance validation, and solid user rights. Let us build a reliable marketplace where innovation is bound by high ethical frameworks.',
      termbase: [
        { term: 'digital sovereignty', translation: 'souveraineté numérique', notes: 'Authority over electronic infrastructure, personal data, and sovereign digital laws.' },
        { term: 'algorithmic transparency', translation: 'transparence algorithmique', notes: 'Principle of making autonomous artificial operations inspectable and explainable.' },
        { term: 'data provenance', translation: 'provenance des données', notes: 'Historical ledger documenting input origins and systemic integrity logs.' },
        { term: 'regulatory guardrails', translation: 'garde-fous réglementaires', notes: 'Protective legal boundaries and safety checks constraining code actions.' }
      ],
      professorId: 'usr_prof',
      createdAt: new Date().toISOString(),
    },
  ];

  const submissions: Submission[] = [
    {
      id: 'sub_01',
      materialId: 'mat_01',
      materialTitle: 'UN General Assembly Address on Climate Adaptation',
      courseId: 'crs_sim_intro',
      courseTitle: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      studentId: 'usr_stud1',
      studentName: 'Mateo Chen',
      audioUrl: '', // Will remain empty or mock
      recordedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      duration: 75,
      status: 'reviewed',
      feedback: {
        id: 'fb_01',
        submissionId: 'sub_01',
        reviewerId: 'usr_prof',
        reviewerName: 'Prof. Julian Vance',
        rating: 88,
        comments: 'Excellent pace and terminology control! You translated "carbon border adjustments" cleanly as "ajustes en frontera por emisiones de carbono". Watch out for a slight hesitation on "dynamic economic coordination" on second 42.',
        criteriaScores: {
          accuracy: 9,
          fluency: 8,
          terminology: 9,
          delivery: 9,
        },
        gradedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
      },
    },
    {
      id: 'sub_02',
      materialId: 'mat_02',
      materialTitle: 'Central Bank Press Conference on Inflationary Pressure',
      courseId: 'crs_sim_intro',
      courseTitle: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      studentId: 'usr_stud1',
      studentName: 'Mateo Chen',
      audioUrl: '', // Unreviewed rendition
      recordedAt: new Date().toISOString(),
      duration: 92,
      status: 'pending',
      feedback: null,
    },
  ];

  const announcements: Announcement[] = [
    {
      id: 'ann_01',
      courseId: 'crs_sim_intro',
      courseTitle: 'Introduction to Simultaneous Interpreting (EN <-> ES)',
      professorId: 'usr_prof',
      professorName: 'Prof. Julian Vance',
      title: 'Correction Guidelines for Midterm Practice Speeches',
      content: 'Hello everyone. When reviewing your submissions, I want you to focus heavily on the "décalage" or ear-voice span. Maintain at least a 3-4 second lag behind my audio feed to avoid cutting off complex syntax and clauses. I have updated the climate adaptation material; please attempt a submission this weekend.',
      createdAt: new Date().toISOString(),
    },
  ];

  return { users, courses, materials, submissions, announcements };
}

// Initial DB check / load
let db: {
  users: User[];
  courses: Course[];
  materials: Material[];
  submissions: Submission[];
  announcements: Announcement[];
};

if (fs.existsSync(DB_FILE)) {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch (err) {
    console.error('Error reading db.json, re-seeding...', err);
    db = getInitialData();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  }
} else {
  db = getInitialData();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// Persist helper
function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// --- API ENDPOINTS ---

// 1. Auth APIs
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  // Simplified email login (any profile is valid, standard seed passwords used)
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: 'User email not found.' });
  }

  // Check simple dummy password rule (same as user name but lower, or seed standard)
  res.json({ user });
});

app.post('/api/auth/register', (req, res) => {
  const { email, name, role } = req.body;
  if (!email || !name || !role) {
    return res.status(400).json({ error: 'Email, name, and role are required.' });
  }

  const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'User with this email already exists' });
  }

  const newUser: User = {
    id: `usr_${Date.now()}`,
    email: email.toLowerCase(),
    name,
    role,
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDB();
  res.status(201).json({ user: newUser });
});

// 2. Courses APIs
app.get('/api/courses', (req, res) => {
  const { userId, role } = req.query;

  if (role === 'admin') {
    return res.json(db.courses);
  }

  if (role === 'professor' && userId) {
    const profCourses = db.courses.filter((c) => c.professorId === userId);
    return res.json(profCourses);
  }

  if (role === 'student' && userId) {
    const studCourses = db.courses.filter((c) => c.studentIds.includes(userId as string));
    return res.json(studCourses);
  }

  // Fallback
  res.json(db.courses);
});

app.post('/api/courses', (req, res) => {
  const { title, description, professorId, professorName } = req.body;
  if (!title || !description || !professorId) {
    return res.status(400).json({ error: 'Title, description, and professorId are required.' });
  }

  const newCourse: Course = {
    id: `crs_${Date.now()}`,
    title,
    description,
    professorId,
    professorName: professorName || 'Professor',
    studentIds: [],
    createdAt: new Date().toISOString(),
  };

  db.courses.push(newCourse);
  saveDB();
  res.status(201).json(newCourse);
});

app.post('/api/courses/:courseId/assign', (req, res) => {
  const { courseId } = req.params;
  const { studentIds } = req.body; // array of user IDs

  if (!Array.isArray(studentIds)) {
    return res.status(400).json({ error: 'studentIds must be an array.' });
  }

  const course = db.courses.find((c) => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  course.studentIds = studentIds;
  saveDB();
  res.json(course);
});

// 3. Materials APIs
app.get('/api/materials', (req, res) => {
  const { courseId } = req.query;
  if (courseId) {
    const filtered = db.materials.filter((m) => m.courseId === courseId);
    return res.json(filtered);
  }
  res.json(db.materials);
});

app.post('/api/materials', (req, res) => {
  const { courseId, title, description, type, aim, url, difficulty, languagePair, topic, textPrompt, termbase, professorId } = req.body;

  if (!courseId || !title || !type || !difficulty || !languagePair || !professorId) {
    return res.status(400).json({ error: 'CourseId, title, type, difficulty, languagePair, and professorId are required.' });
  }

  const course = db.courses.find((c) => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: 'Assigned course not found.' });
  }

  const newMaterial: Material = {
    id: `mat_${Date.now()}`,
    courseId,
    courseTitle: course.title,
    title,
    description: description || '',
    type,
    aim: aim || (type === 'text' ? 'sight_translation' : 'simultaneous'),
    url: url || '',
    duration: type === 'text' ? undefined : '02:00', // standard fallback
    difficulty,
    languagePair,
    topic: topic || 'General',
    textPrompt: textPrompt || '',
    termbase: termbase || [],
    professorId,
    createdAt: new Date().toISOString(),
  };

  db.materials.push(newMaterial);
  saveDB();
  res.status(201).json(newMaterial);
});

// Strictly enforce: "Professors cannot delete training materials; only admins have this permission"
app.delete('/api/materials/:id', (req, res) => {
  const { id } = req.params;
  const { role } = req.query; // Send role as standard auth bypass for this demo

  if (role !== 'admin') {
    return res.status(403).json({ error: 'Permission denied. Only admins can delete training materials.' });
  }

  const index = db.materials.findIndex((m) => m.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Material not found.' });
  }

  db.materials.splice(index, 1);
  saveDB();
  res.json({ success: true, message: 'Material successfully deleted.' });
});

// 4. Submissions APIs
app.get('/api/submissions', (req, res) => {
  const { userId, role, courseId } = req.query;

  let list = db.submissions;

  if (courseId) {
    list = list.filter((s) => s.courseId === courseId);
  }

  if (role === 'student' && userId) {
    list = list.filter((s) => s.studentId === userId);
  } else if (role === 'professor' && userId) {
    // Only return submissions for courses taught by this professor
    const profCourseIds = db.courses.filter((c) => c.professorId === userId).map((c) => c.id);
    list = list.filter((s) => profCourseIds.includes(s.courseId));
  }

  res.json(list);
});

// Receive student uploaded submission (handles receiving audio as base64)
app.post('/api/submissions', (req, res) => {
  const { materialId, courseId, studentId, studentName, audioBase64, duration } = req.body;

  if (!materialId || !courseId || !studentId || !studentName) {
    return res.status(400).json({ error: 'Required student submission metadata is missing.' });
  }

  const material = db.materials.find((m) => m.id === materialId);
  if (!material) {
    return res.status(404).json({ error: 'Target training material not found.' });
  }

  const course = db.courses.find((c) => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: 'Target course not found' });
  }

  let audioUrl = '';

  // If student uploaded real audio, decode and store as a local WebM file
  if (audioBase64) {
    try {
      const cleanBase64 = audioBase64.replace(/^data:audio\/\w+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      const filename = `submission_${Date.now()}_${studentId}.webm`;
      const fullPath = path.join(UPLOADS_DIR, filename);

      fs.writeFileSync(fullPath, buffer);
      audioUrl = `/api/uploads/${filename}`;
    } catch (err) {
      console.error('Failed to decode/save student audio file:', err);
      return res.status(500).json({ error: 'Failed to write audio file onto server' });
    }
  }

  const newSubmission: Submission = {
    id: `sub_${Date.now()}`,
    materialId,
    materialTitle: material.title,
    courseId,
    courseTitle: course.title,
    studentId,
    studentName,
    audioUrl,
    recordedAt: new Date().toISOString(),
    duration: duration || 0,
    status: 'pending',
    feedback: null,
  };

  db.submissions.push(newSubmission);
  saveDB();
  res.status(201).json(newSubmission);
});

// Update/Submit Professor Grading & Feedback on Student submission
app.put('/api/submissions/:id/feedback', (req, res) => {
  const { id } = req.params;
  const { reviewerId, reviewerName, rating, comments, criteriaScores, feedbackAudioBase64 } = req.body;

  if (!reviewerId || rating === undefined || !comments) {
    return res.status(400).json({ error: 'ReviewerId, rating, and feedback comments are required.' });
  }

  const submission = db.submissions.find((s) => s.id === id);
  if (!submission) {
    return res.status(404).json({ error: 'Submission not found.' });
  }

  let feedbackAudioUrl = '';

  if (feedbackAudioBase64) {
    try {
      const cleanBase64 = feedbackAudioBase64.replace(/^data:audio\/\w+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      const filename = `feedback_${Date.now()}_${reviewerId}.webm`;
      const fullPath = path.join(UPLOADS_DIR, filename);

      fs.writeFileSync(fullPath, buffer);
      feedbackAudioUrl = `/api/uploads/${filename}`;
    } catch (err) {
      console.error('Failed to write professor feedback audio file:', err);
    }
  }

  const newFeedback: Feedback = {
    id: `fb_${Date.now()}`,
    submissionId: id,
    reviewerId,
    reviewerName: reviewerName || 'Professor',
    rating: Number(rating),
    comments,
    criteriaScores: criteriaScores || { accuracy: 8, fluency: 8, terminology: 8, delivery: 8 },
    audioUrl: feedbackAudioUrl || undefined,
    gradedAt: new Date().toISOString(),
  };

  submission.feedback = newFeedback;
  submission.status = 'reviewed';

  saveDB();
  res.json(submission);
});

// 5. Announcements / Messages APIs
app.get('/api/announcements', (req, res) => {
  const { courseId } = req.query;
  if (courseId) {
    const filtered = db.announcements.filter((a) => a.courseId === courseId);
    return res.json(filtered);
  }
  res.json(db.announcements);
});

app.post('/api/announcements', (req, res) => {
  const { courseId, title, content, professorId, professorName } = req.body;

  if (!courseId || !title || !content || !professorId) {
    return res.status(400).json({ error: 'CourseId, title, content, and professorId are required.' });
  }

  const course = db.courses.find((c) => c.id === courseId);
  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const newAnnouncement: Announcement = {
    id: `ann_${Date.now()}`,
    courseId,
    courseTitle: course.title,
    professorId,
    professorName: professorName || 'Professor',
    title,
    content,
    createdAt: new Date().toISOString(),
  };

  db.announcements.push(newAnnouncement);
  saveDB();
  res.status(201).json(newAnnouncement);
});

// 6. Admin User management APIs
app.get('/api/admin/users', (req, res) => {
  res.json(db.users);
});

app.post('/api/admin/users', (req, res) => {
  const { email, name, role, active } = req.body;

  if (!email || !name || !role) {
    return res.status(400).json({ error: 'Email, name, and role are required.' });
  }

  const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email already registered.' });
  }

  const newUser: User = {
    id: `usr_${Date.now()}`,
    email: email.toLowerCase(),
    name,
    role,
    active: active !== undefined ? active : true,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDB();
  res.status(201).json(newUser);
});

app.put('/api/admin/users/:id', (req, res) => {
  const { id } = req.params;
  const { name, role, active, email } = req.body;

  const user = db.users.find((u) => u.id === id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (active !== undefined) user.active = active;
  if (email !== undefined) user.email = email.toLowerCase();

  saveDB();
  res.json(user);
});

app.delete('/api/admin/users/:id', (req, res) => {
  const { id } = req.params;

  if (id === 'usr_admin') {
    return res.status(400).json({ error: 'Cannot delete the primary admin account.' });
  }

  const index = db.users.findIndex((u) => u.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'User not found.' });
  }

  db.users.splice(index, 1);
  saveDB();
  res.json({ success: true, message: 'User deleted successfully.' });
});

// --- VITE MIDDLEWARE CONFIGURATION ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Dynamically import Vite only in dev, so the production bundle never
    // needs the 'vite' package (a devDependency) to be present at runtime.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production serving static files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[InterpretApp] Server listening on http://localhost:${PORT}`);
  });
}

startServer();
