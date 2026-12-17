import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { isMongoConnected } from './database.js';
import { AdminModel } from '../models/Admin.js';
import { ParticipantModel } from '../models/Participant.js';
import { QuestionModel } from '../models/Question.js';
import { SubmissionModel } from '../models/Submission.js';
import { ViolationModel } from '../models/Violation.js';
import { EventModel } from '../models/Event.js';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const EMPTY_DB = {
  admins: [],
  participants: [],
  questions: [],
  submissions: [],
  violations: [],
  events: [],
};

let memoryDb = null;

function ensureLocalDbLoaded() {
  if (memoryDb) return memoryDb;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      memoryDb = {
        admins: Array.isArray(parsed.admins) ? parsed.admins : [],
        participants: Array.isArray(parsed.participants) ? parsed.participants : [],
        questions: Array.isArray(parsed.questions) ? parsed.questions : [],
        submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
        violations: Array.isArray(parsed.violations) ? parsed.violations : [],
        events: Array.isArray(parsed.events) ? parsed.events : [],
      };
    } else {
      memoryDb = structuredClone(EMPTY_DB);
      persistLocalDb();
    }
  } catch (err) {
    console.error('[Store] Failed loading local store, starting fresh:', err.message);
    memoryDb = structuredClone(EMPTY_DB);
  }
  return memoryDb;
}

function persistLocalDb() {
  if (!memoryDb) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(memoryDb, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error('[Store] Failed persisting local store:', err.message);
  }
}

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

function toPlain(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    obj._id = String(obj._id);
    return obj;
  }
  return structuredClone(doc);
}

export const store = {
  getStorageMode() {
    return isMongoConnected() ? 'mongodb' : 'local_fallback';
  },

  // ---------------- ADMINS ----------------
  async countAdmins() {
    if (isMongoConnected()) return AdminModel.countDocuments();
    return ensureLocalDbLoaded().admins.length;
  },

  async findAdminByEmail(email) {
    const norm = String(email).toLowerCase().trim();
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ email: norm });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.admins.find((a) => a.email === norm);
    return found ? structuredClone(found) : null;
  },

  async findAdminById(id) {
    if (isMongoConnected()) {
      const doc = await AdminModel.findById(id);
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.admins.find((a) => String(a._id) === String(id));
    return found ? structuredClone(found) : null;
  },

  async createAdmin(data) {
    const normEmail = String(data.email).toLowerCase().trim();
    if (isMongoConnected()) {
      const doc = await AdminModel.create({ ...data, email: normEmail });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    if (db.admins.some((a) => a.email === normEmail)) {
      const err = new Error('Administrator email already exists.');
      err.code = 11000;
      throw err;
    }
    const record = {
      _id: genId(),
      name: data.name,
      email: normEmail,
      passwordHash: data.passwordHash,
      role: data.role || 'admin',
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.admins.push(record);
    persistLocalDb();
    return structuredClone(record);
  },

  async updateAdmin(id, updates) {
    if (isMongoConnected()) {
      const doc = await AdminModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { returnDocument: 'after' }
      );
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const idx = db.admins.findIndex((a) => String(a._id) === String(id));
    if (idx === -1) return null;
    db.admins[idx] = { ...db.admins[idx], ...updates, updatedAt: new Date().toISOString() };
    persistLocalDb();
    return structuredClone(db.admins[idx]);
  },

  // ---------------- EVENTS ----------------
  async getEvent() {
    if (isMongoConnected()) {
      const doc = await EventModel.findOne({ slug: 'ai-or-human' });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.events.find((e) => e.slug === 'ai-or-human');
    return found ? structuredClone(found) : null;
  },

  async upsertEvent(data) {
    if (isMongoConnected()) {
      const doc = await EventModel.findOneAndUpdate(
        { slug: 'ai-or-human' },
        { $set: data },
        { returnDocument: 'after', upsert: true }
      );
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const idx = db.events.findIndex((e) => e.slug === 'ai-or-human');
    const now = new Date().toISOString();
    if (idx === -1) {
      const record = {
        _id: genId(),
        slug: 'ai-or-human',
        name: 'AI OR HUMAN?',
        tagline: 'Detect • Analyse • Create',
        status: 'active',
        leaderboardPublished: false,
        levelDurations: { level1: 480, level2: 720, level3: 1500 },
        startedAt: now,
        pausedAt: null,
        totalPausedMs: 0,
        endedAt: null,
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      db.events.push(record);
      persistLocalDb();
      return structuredClone(record);
    }
    db.events[idx] = { ...db.events[idx], ...data, updatedAt: now };
    persistLocalDb();
    return structuredClone(db.events[idx]);
  },

  // ---------------- PARTICIPANTS ----------------
  async findParticipantByEmailOrMobile(email, mobile) {
    const normEmail = String(email).toLowerCase().trim();
    const normMobile = String(mobile).trim();
    if (isMongoConnected()) {
      const doc = await ParticipantModel.findOne({
        $or: [{ email: normEmail }, { mobile: normMobile }],
      });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.participants.find(
      (p) => p.email === normEmail || p.mobile === normMobile
    );
    return found ? structuredClone(found) : null;
  },

  async findParticipantByTokenHash(tokenHash) {
    if (isMongoConnected()) {
      const doc = await ParticipantModel.findOne({ accessTokenHash: tokenHash });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.participants.find((p) => p.accessTokenHash === tokenHash);
    return found ? structuredClone(found) : null;
  },

  async findParticipantById(participantId) {
    if (isMongoConnected()) {
      const doc = await ParticipantModel.findOne({ participantId });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.participants.find((p) => p.participantId === participantId);
    return found ? structuredClone(found) : null;
  },

  async listParticipants() {
    if (isMongoConnected()) {
      const docs = await ParticipantModel.find({}).sort({ registeredAt: -1 });
      return docs.map(toPlain);
    }
    const db = ensureLocalDbLoaded();
    return [...db.participants]
      .sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt))
      .map((p) => structuredClone(p));
  },

  async createParticipant(data) {
    const normEmail = String(data.email).toLowerCase().trim();
    const normMobile = String(data.mobile).trim();
    if (isMongoConnected()) {
      const doc = await ParticipantModel.create({
        ...data,
        email: normEmail,
        mobile: normMobile,
      });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    if (db.participants.some((p) => p.email === normEmail)) {
      const err = new Error('A participant with this email address is already registered.');
      err.code = 11000;
      err.duplicateField = 'email';
      throw err;
    }
    if (db.participants.some((p) => p.mobile === normMobile)) {
      const err = new Error('A participant with this mobile number is already registered.');
      err.code = 11000;
      err.duplicateField = 'mobile';
      throw err;
    }
    const now = new Date().toISOString();
    const record = {
      _id: genId(),
      participantId: data.participantId,
      fullName: data.fullName,
      email: normEmail,
      mobile: normMobile,
      college: data.college,
      accessTokenHash: data.accessTokenHash,
      status: 'registered',
      currentLevel: 1,
      completedLevels: [],
      levelSessions: {
        level1: { startedAt: null, submittedAt: null, pausedAccumulatedMs: 0, lastPauseStartedAt: null },
        level2: { startedAt: null, submittedAt: null, pausedAccumulatedMs: 0, lastPauseStartedAt: null },
        level3: { startedAt: null, submittedAt: null, pausedAccumulatedMs: 0, lastPauseStartedAt: null },
      },
      registeredAt: now,
      startedAt: null,
      submittedAt: null,
      terminatedForViolation: false,
      terminationReason: '',
      createdAt: now,
      updatedAt: now,
    };
    db.participants.push(record);
    persistLocalDb();
    return structuredClone(record);
  },

  async updateParticipant(participantId, updates) {
    if (isMongoConnected()) {
      const doc = await ParticipantModel.findOneAndUpdate(
        { participantId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const idx = db.participants.findIndex((p) => p.participantId === participantId);
    if (idx === -1) return null;
    db.participants[idx] = {
      ...db.participants[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalDb();
    return structuredClone(db.participants[idx]);
  },

  async updateAllActiveParticipantsPause(action, timestamp) {
    const participants = await this.listParticipants();
    for (const p of participants) {
      if (p.status !== 'in_progress') continue;
      const key = `level${p.currentLevel}`;
      const sessions = structuredClone(p.levelSessions || {});
      const session = sessions[key];
      if (!session || !session.startedAt || session.submittedAt) continue;

      if (action === 'pause' && !session.lastPauseStartedAt) {
        session.lastPauseStartedAt = timestamp;
        await this.updateParticipant(p.participantId, { levelSessions: sessions });
      } else if (action === 'resume' && session.lastPauseStartedAt) {
        const delta = Math.max(0, new Date(timestamp).getTime() - new Date(session.lastPauseStartedAt).getTime());
        session.pausedAccumulatedMs = (session.pausedAccumulatedMs || 0) + delta;
        session.lastPauseStartedAt = null;
        await this.updateParticipant(p.participantId, { levelSessions: sessions });
      }
    }
  },

  // ---------------- QUESTIONS ----------------
  async listQuestions(filter = {}) {
    if (isMongoConnected()) {
      const query = {};
      if (filter.level !== undefined) query.level = Number(filter.level);
      if (filter.isActive !== undefined) query.isActive = Boolean(filter.isActive);
      const docs = await QuestionModel.find(query).sort({ level: 1, order: 1, createdAt: 1 });
      return docs.map(toPlain);
    }
    const db = ensureLocalDbLoaded();
    return db.questions
      .filter((q) => {
        if (filter.level !== undefined && Number(q.level) !== Number(filter.level)) return false;
        if (filter.isActive !== undefined && Boolean(q.isActive) !== Boolean(filter.isActive)) return false;
        return true;
      })
      .sort((a, b) => a.level - b.level || a.order - b.order)
      .map((q) => structuredClone(q));
  },

  async findQuestionById(questionId) {
    if (isMongoConnected()) {
      const doc = await QuestionModel.findOne({ questionId });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.questions.find((q) => q.questionId === questionId);
    return found ? structuredClone(found) : null;
  },

  async createQuestion(data) {
    if (isMongoConnected()) {
      const doc = await QuestionModel.create(data);
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    if (db.questions.some((q) => q.questionId === data.questionId)) {
      const err = new Error('Question ID already exists.');
      err.code = 11000;
      throw err;
    }
    const now = new Date().toISOString();
    const record = {
      _id: genId(),
      isActive: true,
      options: [],
      correctAnswer: '',
      requiresEvidence: false,
      evidencePrompt: '',
      evidenceOptions: [],
      correctEvidence: [],
      classificationMarks: 0,
      evidenceMarks: 0,
      constraints: [],
      rubric: [],
      secondaryContent: '',
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    db.questions.push(record);
    persistLocalDb();
    return structuredClone(record);
  },

  async updateQuestion(questionId, updates) {
    if (isMongoConnected()) {
      const doc = await QuestionModel.findOneAndUpdate(
        { questionId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const idx = db.questions.findIndex((q) => q.questionId === questionId);
    if (idx === -1) return null;
    db.questions[idx] = {
      ...db.questions[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    persistLocalDb();
    return structuredClone(db.questions[idx]);
  },

  async deleteQuestion(questionId) {
    if (isMongoConnected()) {
      const doc = await QuestionModel.findOneAndDelete({ questionId });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const idx = db.questions.findIndex((q) => q.questionId === questionId);
    if (idx === -1) return null;
    const [removed] = db.questions.splice(idx, 1);
    persistLocalDb();
    return structuredClone(removed);
  },

  // ---------------- SUBMISSIONS ----------------
  async findSubmission(participantId, level) {
    if (isMongoConnected()) {
      const doc = await SubmissionModel.findOne({ participantId, level: Number(level) });
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const found = db.submissions.find(
      (s) => s.participantId === participantId && Number(s.level) === Number(level)
    );
    return found ? structuredClone(found) : null;
  },

  async listSubmissions(filter = {}) {
    if (isMongoConnected()) {
      const query = {};
      if (filter.participantId) query.participantId = filter.participantId;
      if (filter.level !== undefined) query.level = Number(filter.level);
      if (filter.status) query.status = filter.status;
      if (filter.evaluationStatus) query.evaluationStatus = filter.evaluationStatus;
      const docs = await SubmissionModel.find(query).sort({ submittedAt: -1, updatedAt: -1 });
      return docs.map(toPlain);
    }
    const db = ensureLocalDbLoaded();
    return db.submissions
      .filter((s) => {
        if (filter.participantId && s.participantId !== filter.participantId) return false;
        if (filter.level !== undefined && Number(s.level) !== Number(filter.level)) return false;
        if (filter.status && s.status !== filter.status) return false;
        if (filter.evaluationStatus && s.evaluationStatus !== filter.evaluationStatus) return false;
        return true;
      })
      .sort((a, b) => new Date(b.submittedAt || b.updatedAt) - new Date(a.submittedAt || a.updatedAt))
      .map((s) => structuredClone(s));
  },

  async upsertSubmission(participantId, level, data) {
    const numLevel = Number(level);
    if (isMongoConnected()) {
      const doc = await SubmissionModel.findOneAndUpdate(
        { participantId, level: numLevel },
        { $set: { ...data, participantId, level: numLevel } },
        { returnDocument: 'after', upsert: true }
      );
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const idx = db.submissions.findIndex(
      (s) => s.participantId === participantId && Number(s.level) === numLevel
    );
    const now = new Date().toISOString();
    if (idx === -1) {
      const record = {
        _id: genId(),
        participantId,
        level: numLevel,
        answers: [],
        status: 'draft',
        evaluationStatus: 'pending',
        objectiveScore: 0,
        manualScore: 0,
        totalScore: 0,
        maxScore: 0,
        questionEvaluations: [],
        startedAt: now,
        submittedAt: null,
        isLateSubmission: false,
        evaluatedBy: null,
        evaluatedAt: null,
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      db.submissions.push(record);
      persistLocalDb();
      return structuredClone(record);
    }
    db.submissions[idx] = {
      ...db.submissions[idx],
      ...data,
      updatedAt: now,
    };
    persistLocalDb();
    return structuredClone(db.submissions[idx]);
  },

  // ---------------- VIOLATIONS ----------------
  async createViolation(data) {
    if (isMongoConnected()) {
      const doc = await ViolationModel.create(data);
      return toPlain(doc);
    }
    const db = ensureLocalDbLoaded();
    const now = new Date().toISOString();
    const record = {
      _id: genId(),
      participantId: data.participantId,
      type: data.type,
      level: Number(data.level) || 1,
      details: data.details || '',
      timestamp: data.timestamp || now,
      createdAt: now,
    };
    db.violations.push(record);
    persistLocalDb();
    return structuredClone(record);
  },

  async listViolations(filter = {}) {
    if (isMongoConnected()) {
      const query = {};
      if (filter.participantId) query.participantId = filter.participantId;
      if (filter.type) query.type = filter.type;
      const docs = await ViolationModel.find(query).sort({ timestamp: -1 });
      return docs.map(toPlain);
    }
    const db = ensureLocalDbLoaded();
    return db.violations
      .filter((v) => {
        if (filter.participantId && v.participantId !== filter.participantId) return false;
        if (filter.type && v.type !== filter.type) return false;
        return true;
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .map((v) => structuredClone(v));
  },
};
