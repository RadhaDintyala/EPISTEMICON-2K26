import { store } from '../config/store.js';
import { countParticipantExitViolations } from './violationController.js';
import {
  computeLevelTiming,
  generateAccessToken,
  generateParticipantId,
  hashAccessToken,
  isNonEmptyString,
  isValidEmail,
  isValidMobile,
  normalizeMobile,
  sanitizeString,
} from '../utils/security.js';

function publicParticipantView(p, event) {
  const currentLevel = Number(p.currentLevel) || 1;
  return {
    participantId: p.participantId,
    fullName: p.fullName,
    email: p.email,
    mobile: p.mobile,
    college: p.college,
    status: p.status,
    currentLevel,
    completedLevels: p.completedLevels || [],
    registeredAt: p.registeredAt,
    startedAt: p.startedAt,
    submittedAt: p.submittedAt,
    terminatedForViolation: Boolean(p.terminatedForViolation),
    terminationReason: p.terminationReason || '',
    exitViolationCount: Number(p.exitViolationCount || 0),
    levelTimings: {
      level1: computeLevelTiming(event, p, 1),
      level2: computeLevelTiming(event, p, 2),
      level3: computeLevelTiming(event, p, 3),
    },
  };
}

export async function registerParticipant(req, res, next) {
  try {
    const { fullName, email, mobile, college } = req.body || {};

    if (!isNonEmptyString(fullName, 120) || fullName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your full name (at least 2 characters).',
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid mobile number (10 to 15 digits).',
      });
    }
    if (!isNonEmptyString(college, 180) || college.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your college or institution name.',
      });
    }

    const normEmail = email.trim().toLowerCase();
    const normMobile = normalizeMobile(mobile);

    const existing = await store.findParticipantByEmailOrMobile(normEmail, normMobile);
    if (existing) {
      const reason =
        existing.email === normEmail
          ? 'This email address is already registered. Use your secure session key to restore your session.'
          : 'This mobile number is already registered. Use your secure session key to restore your session.';
      return res.status(409).json({
        success: false,
        message: reason,
      });
    }

    const accessToken = generateAccessToken();
    const accessTokenHash = hashAccessToken(accessToken);

    let participantId = generateParticipantId();
    while (await store.findParticipantById(participantId)) {
      participantId = generateParticipantId();
    }

    const created = await store.createParticipant({
      participantId,
      fullName: sanitizeString(fullName, 120),
      email: normEmail,
      mobile: normMobile,
      college: sanitizeString(college, 180),
      accessTokenHash,
    });

    const event = await store.getEvent();

    return res.status(201).json({
      success: true,
      message: 'Registration confirmed. Save your secure session key before proceeding.',
      data: {
        participant: publicParticipantView(created, event),
        accessToken, // Returned once upon registration; only SHA-256 hash is stored server-side
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function restoreParticipantSession(req, res, next) {
  try {
    const { accessToken, participantId } = req.body || {};

    if (!isNonEmptyString(accessToken, 200)) {
      return res.status(400).json({
        success: false,
        message: 'A valid session access key is required to restore your session.',
      });
    }

    const tokenHash = hashAccessToken(accessToken.trim());
    const participant = await store.findParticipantByTokenHash(tokenHash);

    if (!participant) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session access key. Please verify the key from your registration confirmation.',
      });
    }

    if (
      participantId &&
      typeof participantId === 'string' &&
      participantId.trim().length > 0 &&
      participant.participantId.toUpperCase() !== participantId.trim().toUpperCase()
    ) {
      return res.status(401).json({
        success: false,
        message: 'Participant ID does not match the provided session access key.',
      });
    }

    const event = await store.getEvent();
    const [submissions, exitViolationCount] = await Promise.all([
      store.listSubmissions({ participantId: participant.participantId }),
      countParticipantExitViolations(participant.participantId),
    ]);

    return res.json({
      success: true,
      message: 'Session restored securely.',
      data: {
        participant: publicParticipantView({ ...participant, exitViolationCount }, event),
        event: {
          status: event?.status || 'not_started',
          leaderboardPublished: Boolean(event?.leaderboardPublished),
          levelDurations: event?.levelDurations,
          serverTime: new Date().toISOString(),
        },
        submissions: submissions.map((s) => ({
          level: s.level,
          status: s.status,
          answers: s.answers || [],
          submittedAt: s.submittedAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentParticipant(req, res, next) {
  try {
    const participant = req.participant;
    const event = await store.getEvent();
    const [submissions, exitViolationCount] = await Promise.all([
      store.listSubmissions({ participantId: participant.participantId }),
      countParticipantExitViolations(participant.participantId),
    ]);

    return res.json({
      success: true,
      data: {
        participant: publicParticipantView({ ...participant, exitViolationCount }, event),
        event: {
          status: event?.status || 'not_started',
          leaderboardPublished: Boolean(event?.leaderboardPublished),
          levelDurations: event?.levelDurations,
          serverTime: new Date().toISOString(),
        },
        submissions: submissions.map((s) => ({
          level: s.level,
          status: s.status,
          answers: s.answers || [],
          submittedAt: s.submittedAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function startLevel(req, res, next) {
  try {
    const participant = req.participant;
    if (participant.terminatedForViolation || participant.status === 'submitted') {
      return res.status(403).json({
        success: false,
        message: participant.terminatedForViolation
          ? 'Your session was terminated due to repeated proctoring rule violations.'
          : 'Your competition session has already been submitted.',
      });
    }

    const level = Number(req.body?.level);
    if (![1, 2, 3].includes(level)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid level specified. Must be 1, 2, or 3.',
      });
    }

    const event = await store.getEvent();
    if (!event || event.status === 'not_started') {
      return res.status(403).json({
        success: false,
        message: 'The competition has not been started by the administrator yet.',
      });
    }
    if (event.status === 'paused') {
      return res.status(403).json({
        success: false,
        message: 'The competition is currently paused by the administrator.',
      });
    }
    if (event.status === 'ended') {
      return res.status(403).json({
        success: false,
        message: 'The competition has ended and no longer accepts new attempts.',
      });
    }

    const completed = participant.completedLevels || [];
    if (completed.includes(level)) {
      return res.status(409).json({
        success: false,
        message: `Level ${level} has already been submitted.`,
      });
    }

    if (level > 1 && !completed.includes(level - 1)) {
      return res.status(403).json({
        success: false,
        message: `Please complete and submit Level ${level - 1} before starting Level ${level}.`,
      });
    }

    const now = new Date().toISOString();
    const key = `level${level}`;
    const levelSessions = structuredClone(
      participant.levelSessions || {
        level1: {},
        level2: {},
        level3: {},
      }
    );

    if (!levelSessions[key]?.startedAt) {
      levelSessions[key] = {
        startedAt: now,
        submittedAt: null,
        pausedAccumulatedMs: 0,
        lastPauseStartedAt: null,
      };
    }

    const updated = await store.updateParticipant(participant.participantId, {
      status: 'in_progress',
      currentLevel: level,
      startedAt: participant.startedAt || now,
      levelSessions,
    });

    // Ensure a draft submission record exists
    const existingSub = await store.findSubmission(participant.participantId, level);
    if (!existingSub) {
      await store.upsertSubmission(participant.participantId, level, {
        answers: [],
        status: 'draft',
        startedAt: levelSessions[key].startedAt,
      });
    }

    return res.json({
      success: true,
      message: `Level ${level} session active.`,
      data: {
        participant: publicParticipantView(updated, event),
        timing: computeLevelTiming(event, updated, level),
        serverTime: now,
      },
    });
  } catch (err) {
    next(err);
  }
}
