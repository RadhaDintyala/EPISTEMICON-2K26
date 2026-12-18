import { store } from '../config/store.js';
import { countParticipantExitViolations } from './violationController.js';
import {
  computeLevelTiming,
  generateParticipantId,
  isNonEmptyString,
  isValidEmail,
  isValidMobile,
  normalizeMobile,
  sanitizeString,
  signParticipantToken,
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
          ? 'This email address is already registered for the competition.'
          : 'This mobile number is already registered for the competition.';
      return res.status(409).json({
        success: false,
        message: reason,
      });
    }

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
    });

    const token = signParticipantToken(created);
    const event = await store.getEvent();

    return res.status(201).json({
      success: true,
      message: 'Registration confirmed. Proceed to the competition instructions.',
      data: {
        participant: publicParticipantView(created, event),
        token,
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
    const { event, level, serverNow: now } = req.competitionContext;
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
