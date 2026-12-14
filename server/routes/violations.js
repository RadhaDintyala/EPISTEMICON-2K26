import express from 'express';
import { listViolationsAdmin, logViolation } from '../controllers/violationController.js';
import { requireAdmin, requireParticipant } from '../middleware/auth.js';

const router = express.Router();

router.post('/', requireParticipant, logViolation);
router.get('/', requireAdmin, listViolationsAdmin);

export default router;
