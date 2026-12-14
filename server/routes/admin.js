import express from 'express';
import {
  bootstrapAdmin,
  exportCsvAdmin,
  getAdminLeaderboard,
  getAdminProfile,
  getAdminSetupStatus,
  getDashboardOverview,
  getParticipantDetailAdmin,
  listParticipantsAdmin,
  loginAdmin,
} from '../controllers/adminController.js';
import { requireAdmin, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/setup-status', getAdminSetupStatus);
router.post('/bootstrap', bootstrapAdmin);
router.post('/login', loginAdmin);

router.get('/me', requireAdmin, getAdminProfile);
router.get('/overview', requireAdmin, getDashboardOverview);
router.get('/participants', requireAdmin, listParticipantsAdmin);
router.get('/participants/:participantId', requireAdmin, getParticipantDetailAdmin);
router.get('/leaderboard', requireAdmin, getAdminLeaderboard);
router.get('/export/:type', requireAdmin, requireRole('admin', 'super_admin'), exportCsvAdmin);

export default router;
