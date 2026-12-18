import express from 'express';
import {
  evaluateSubmissionAdmin,
  getMySubmissions,
  listSubmissionsAdmin,
  saveDraftSubmission,
  submitLevel,
  terminateSessionOnViolation,
} from '../controllers/submissionController.js';
import { requireAdmin, requireParticipant } from '../middleware/auth.js';
import { validateServerTimingAndLevelState } from '../middleware/competitionGuard.js';

const router = express.Router();

router.post(
  '/draft',
  requireParticipant,
  validateServerTimingAndLevelState({ requireStartedLevel: true, checkExpiry: true }),
  saveDraftSubmission
);
router.post(
  '/submit',
  requireParticipant,
  validateServerTimingAndLevelState({
    allowPaused: true,
    allowEndedOnAutoSubmit: true,
    requireStartedLevel: true,
    checkExpiry: true,
  }),
  submitLevel
);
router.post(
  '/terminate-violation',
  requireParticipant,
  validateServerTimingAndLevelState({ allowPaused: true, allowEndedOnAutoSubmit: true }),
  terminateSessionOnViolation
);
router.get('/mine', requireParticipant, getMySubmissions);

router.get('/', requireAdmin, listSubmissionsAdmin);
router.post('/:participantId/:level/evaluate', requireAdmin, evaluateSubmissionAdmin);

export default router;
