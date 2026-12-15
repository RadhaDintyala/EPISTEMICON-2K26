import { store } from '../config/store.js';
import { sanitizeString } from '../utils/security.js';

export const ALLOWED_VIOLATION_TYPES = [
  'tab_switch',
  'window_blur',
  'copy_attempt',
  'cut_attempt',
  'paste_attempt',
  'fullscreen_exit',
];

export const EXIT_VIOLATION_TYPES = ['fullscreen_exit', 'tab_switch', 'window_blur'];

export async function countParticipantExitViolations(participantId) {
  const list = await store.listViolations({ participantId });
  return list.filter((v) => EXIT_VIOLATION_TYPES.includes(v.type)).length;
}

export async function logViolation(req, res, next) {
  try {
    const participant = req.participant;
    const { type, level, details } = req.body || {};

    if (!ALLOWED_VIOLATION_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid proctoring violation type.',
      });
    }

    const record = await store.createViolation({
      participantId: participant.participantId,
      type,
      level: [1, 2, 3].includes(Number(level)) ? Number(level) : participant.currentLevel || 1,
      details: sanitizeString(details || '', 400),
      timestamp: new Date().toISOString(),
    });

    const exitViolationCount = await countParticipantExitViolations(participant.participantId);

    return res.status(201).json({
      success: true,
      data: {
        id: record._id,
        type: record.type,
        timestamp: record.timestamp,
        exitViolationCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listViolationsAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.participantId) {
      filter.participantId = sanitizeString(String(req.query.participantId), 60);
    }
    if (req.query.type && ALLOWED_VIOLATION_TYPES.includes(String(req.query.type))) {
      filter.type = String(req.query.type);
    }

    const [violations, participants] = await Promise.all([
      store.listViolations(filter),
      store.listParticipants(),
    ]);

    const pMap = new Map(participants.map((p) => [p.participantId, p]));
    const enriched = violations.map((v) => {
      const p = pMap.get(v.participantId);
      return {
        ...v,
        participantName: p?.fullName || 'Unknown',
        participantEmail: p?.email || '',
        participantCollege: p?.college || '',
      };
    });

    return res.json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}
