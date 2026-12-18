import express from 'express';
import {
  getCurrentParticipant,
  registerParticipant,
  startLevel,
} from '../controllers/participantController.js';
import { requireParticipant } from '../middleware/auth.js';
import { validateServerTimingAndLevelState } from '../middleware/competitionGuard.js';

const router = express.Router();

router.post('/register', registerParticipant);
router.get('/me', requireParticipant, getCurrentParticipant);
router.post(
  '/start-level',
  requireParticipant,
  validateServerTimingAndLevelState(),
  startLevel
);

export default router;
