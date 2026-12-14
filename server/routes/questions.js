import express from 'express';
import {
  createQuestionAdmin,
  deleteQuestionAdmin,
  getLevelQuestionsForParticipant,
  listQuestionsAdmin,
  updateQuestionAdmin,
} from '../controllers/questionController.js';
import { requireAdmin, requireParticipant } from '../middleware/auth.js';

const router = express.Router();

router.get('/level/:level', requireParticipant, getLevelQuestionsForParticipant);

router.get('/', requireAdmin, listQuestionsAdmin);
router.post('/', requireAdmin, createQuestionAdmin);
router.put('/:questionId', requireAdmin, updateQuestionAdmin);
router.delete('/:questionId', requireAdmin, deleteQuestionAdmin);

export default router;
