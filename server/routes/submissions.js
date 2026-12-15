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

const router = express.Router();

router.post('/draft', requireParticipant, saveDraftSubmission);
router.post('/submit', requireParticipant, submitLevel);
router.post('/terminate-violation', requireParticipant, terminateSessionOnViolation);
router.get('/mine', requireParticipant, getMySubmissions);

router.get('/', requireAdmin, listSubmissionsAdmin);
router.post('/:participantId/:level/evaluate', requireAdmin, evaluateSubmissionAdmin);

export default router;
