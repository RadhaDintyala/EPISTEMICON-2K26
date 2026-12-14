import express from 'express';
import {
  controlEvent,
  getPublicEventStatus,
  getPublicLeaderboard,
  updateEventConfig,
} from '../controllers/eventController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/status', getPublicEventStatus);
router.get('/leaderboard', getPublicLeaderboard);
router.post('/control', requireAdmin, controlEvent);
router.patch('/config', requireAdmin, updateEventConfig);

export default router;
