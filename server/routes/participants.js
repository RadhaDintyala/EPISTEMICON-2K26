import express from 'express';
import {
  getCurrentParticipant,
  registerParticipant,
  restoreParticipantSession,
  startLevel,
} from '../controllers/participantController.js';
import { requireParticipant } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', registerParticipant);
router.post('/restore', restoreParticipantSession);
router.get('/me', requireParticipant, getCurrentParticipant);
router.post('/start-level', requireParticipant, startLevel);

export default router;
