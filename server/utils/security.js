import crypto from 'crypto';
import jwt from 'jsonwebtoken';

// Fallback in-memory secret only when JWT_SECRET is not provided in env
const RUNTIME_FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret() {
  return process.env.JWT_SECRET?.trim() || RUNTIME_FALLBACK_JWT_SECRET;
}

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    getJwtSecret(),
    { expiresIn: '8h' }
  );
}

export function verifyAdminToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function signParticipantToken(participant) {
  return jwt.sign(
    {
      sub: String(participant.participantId),
      role: 'participant',
    },
    getJwtSecret(),
    { expiresIn: '12h' }
  );
}

export function verifyParticipantToken(token) {
  return jwt.verify(token, getJwtSecret());
}


/**
 * Strictly casts an incoming value to a primitive string, rejecting objects/arrays
 * to prevent MongoDB operator injection.
 */
export function strictString(value, maxLen = 5000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function generateParticipantId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AOH-${year}-${suffix}`;
}

export function isNonEmptyString(value, maxLen = 5000) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLen;
}

export function sanitizeString(value, maxLen = 5000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 160;
}

export function normalizeMobile(mobile) {
  if (typeof mobile !== 'string') return '';
  return mobile.replace(/[\s\-()]/g, '').trim();
}

export function isValidMobile(mobile) {
  const norm = normalizeMobile(mobile);
  return /^\+?[0-9]{10,15}$/.test(norm);
}

/**
 * Prevents CSV formula injection (=, +, -, @, tab, CR, LF, including after leading spaces)
 * and properly escapes quotes before writing any cell.
 */
export function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str = String(value).replace(/\r\n?/g, '\n');
  if (/^\s*[=+\-@\t\r\n]/.test(str)) {
    str = `'${str}`;
  }
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

export function buildCsv(headers, rows) {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

/**
 * Computes authoritative server-side remaining time (in seconds) for a participant's level.
 */
export function computeLevelTiming(event, participant, level) {
  const key = `level${level}`;
  const durationSec = Number(event?.levelDurations?.[key]) || (level === 1 ? 480 : level === 2 ? 720 : 1500);
  const session = participant?.levelSessions?.[key];

  if (!session || !session.startedAt) {
    return {
      durationSeconds: durationSec,
      elapsedSeconds: 0,
      remainingSeconds: durationSec,
      startedAt: null,
      isExpired: false,
    };
  }

  const startMs = new Date(session.startedAt).getTime();
  const pausedAccMs = Number(session.pausedAccumulatedMs) || 0;

  let effectiveNowMs = Date.now();
  if (session.submittedAt) {
    effectiveNowMs = new Date(session.submittedAt).getTime();
  } else if (event?.status === 'paused' && session.lastPauseStartedAt) {
    effectiveNowMs = new Date(session.lastPauseStartedAt).getTime();
  } else if (event?.status === 'paused' && event?.pausedAt) {
    effectiveNowMs = new Date(event.pausedAt).getTime();
  } else if (event?.status === 'ended' && event?.endedAt) {
    effectiveNowMs = new Date(event.endedAt).getTime();
  }

  const elapsedMs = Math.max(0, effectiveNowMs - startMs - pausedAccMs);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const remainingSeconds = Math.max(0, durationSec - elapsedSeconds);

  return {
    durationSeconds: durationSec,
    elapsedSeconds,
    remainingSeconds,
    startedAt: session.startedAt,
    isExpired: remainingSeconds <= 0,
  };
}

/**
 * Strips answer keys and private scoring rules before sending questions to participants.
 */
export function sanitizeQuestionForParticipant(q) {
  return {
    questionId: q.questionId,
    level: q.level,
    order: q.order,
    title: q.title,
    challengeType: q.challengeType,
    content: q.content,
    secondaryContent: q.secondaryContent || '',
    options: q.options || [],
    requiresEvidence: Boolean(q.requiresEvidence),
    evidencePrompt: q.evidencePrompt || '',
    evidenceOptions: q.evidenceOptions || [],
    marks: q.marks,
    classificationMarks: q.classificationMarks || 0,
    evidenceMarks: q.evidenceMarks || 0,
    constraints: q.constraints || [],
    rubric: (q.rubric || []).map((r) => ({
      id: r.id,
      criterion: r.criterion,
      description: r.description,
      maxMarks: r.maxMarks,
    })),
  };
}
