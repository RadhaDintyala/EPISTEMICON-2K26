import { store } from '../config/store.js';
import { computeLevelTiming } from '../utils/security.js';

/**
 * Validates competition event status, participant level progression, and server-clock timing.
 * Never trusts client-sent timestamps, durations, or level state flags.
 */
export function validateServerTimingAndLevelState({
  allowPaused = false,
  allowEndedOnAutoSubmit = false,
  requireStartedLevel = false,
  checkExpiry = false,
  allowGraceSeconds = 15,
} = {}) {
  return async (req, res, next) => {
    try {
      const participant = req.participant;
      if (!participant) {
        return res.status(401).json({
          success: false,
          message: 'Participant session authentication is required.',
        });
      }

      if (participant.terminatedForViolation || participant.status === 'submitted') {
        return res.status(403).json({
          success: false,
          message: participant.terminatedForViolation
            ? 'Your session was terminated due to repeated proctoring rule violations.'
            : 'Your competition session has already been submitted.',
        });
      }

      const rawLevel = req.params?.level ?? req.body?.level ?? participant.currentLevel;
      const level = Number(rawLevel);
      if (![1, 2, 3].includes(level)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid competition level specified. Must be 1, 2, or 3.',
        });
      }

      const event = await store.getEvent();
      if (!event || event.status === 'not_started') {
        return res.status(403).json({
          success: false,
          message: 'The competition has not been started by the administrator yet.',
        });
      }
      if (event.status === 'paused' && !allowPaused) {
        return res.status(403).json({
          success: false,
          message: 'The competition is currently paused by the administrator.',
        });
      }
      const isAutoSubmit = Boolean(req.body?.autoSubmitted);
      if (event.status === 'ended' && !(allowEndedOnAutoSubmit && isAutoSubmit)) {
        return res.status(403).json({
          success: false,
          message: 'The competition has ended and no longer accepts modifications.',
        });
      }

      const completed = Array.isArray(participant.completedLevels)
        ? participant.completedLevels.map(Number)
        : [];
      if (completed.includes(level)) {
        return res.status(409).json({
          success: false,
          message: `Level ${level} has already been submitted and locked.`,
        });
      }

      if (level > 1 && !completed.includes(level - 1)) {
        return res.status(403).json({
          success: false,
          message: `Please complete and submit Level ${level - 1} before accessing Level ${level}.`,
        });
      }

      const sessionKey = `level${level}`;
      const levelSession = participant.levelSessions?.[sessionKey];
      if (requireStartedLevel && (!levelSession || !levelSession.startedAt)) {
        return res.status(403).json({
          success: false,
          message: `Level ${level} has not been started on the server yet.`,
        });
      }

      const timing = computeLevelTiming(event, participant, level);
      const elapsedOverGrace = timing.elapsedSeconds > timing.durationSeconds + allowGraceSeconds;
      if (checkExpiry && elapsedOverGrace && !isAutoSubmit) {
        return res.status(403).json({
          success: false,
          message: 'The allotted time for this level has expired according to the server clock.',
        });
      }

      req.competitionContext = {
        event,
        level,
        timing,
        elapsedOverGrace,
        serverNow: new Date().toISOString(),
      };
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Validates event lifecycle state transitions strictly on the server.
 */
export function validateEventTransition(currentStatus, action) {
  const status = currentStatus || 'not_started';
  switch (action) {
    case 'start':
      if (status === 'active') {
        return { valid: false, message: 'Competition is already active.' };
      }
      return { valid: true };
    case 'pause':
      if (status !== 'active') {
        return { valid: false, message: 'Only an active competition can be paused.' };
      }
      return { valid: true };
    case 'resume':
      if (status !== 'paused') {
        return { valid: false, message: 'Only a paused competition can be resumed.' };
      }
      return { valid: true };
    case 'end':
      if (status === 'ended') {
        return { valid: false, message: 'Competition has already ended.' };
      }
      return { valid: true };
    case 'reset_to_not_started':
      return { valid: true };
    default:
      return { valid: false, message: 'Invalid event control action.' };
  }
}
