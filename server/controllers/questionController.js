import { store } from '../config/store.js';
import {
  isNonEmptyString,
  sanitizeQuestionForParticipant,
  sanitizeString,
} from '../utils/security.js';

export async function getLevelQuestionsForParticipant(req, res, next) {
  try {
    const level = Number(req.params.level);
    if (![1, 2, 3].includes(level)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid level requested.',
      });
    }

    const event = await store.getEvent();
    if (!event || event.status === 'not_started') {
      return res.status(403).json({
        success: false,
        message: 'Questions become available once the competition begins.',
      });
    }

    const participant = req.participant;
    const completed = participant.completedLevels || [];
    if (level > 1 && !completed.includes(level - 1)) {
      return res.status(403).json({
        success: false,
        message: `Complete Level ${level - 1} to unlock Level ${level}.`,
      });
    }

    const questions = await store.listQuestions({ level, isActive: true });
    return res.json({
      success: true,
      data: questions.map(sanitizeQuestionForParticipant),
    });
  } catch (err) {
    next(err);
  }
}

export async function listQuestionsAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.level && ['1', '2', '3'].includes(String(req.query.level))) {
      filter.level = Number(req.query.level);
    }
    const questions = await store.listQuestions(filter);
    return res.json({
      success: true,
      data: questions,
    });
  } catch (err) {
    next(err);
  }
}

function validateQuestionPayload(body, isUpdate = false) {
  const level = Number(body.level);
  if (![1, 2, 3].includes(level)) {
    return { error: 'Level must be 1, 2, or 3.' };
  }
  if (!isNonEmptyString(body.title, 200)) {
    return { error: 'Question title is required (max 200 characters).' };
  }
  if (!isNonEmptyString(body.content, 8000)) {
    return { error: 'Question content is required.' };
  }

  const validTypes = [
    'detector',
    'analyst',
    'prompt_builder',
    'agent_architect',
    'prompt_optimiser',
  ];
  const challengeType = validTypes.includes(body.challengeType)
    ? body.challengeType
    : level === 1
      ? 'detector'
      : level === 2
        ? 'analyst'
        : 'prompt_builder';

  const marks = Number(body.marks);
  if (!Number.isFinite(marks) || marks < 0 || marks > 100) {
    return { error: 'Marks must be a number between 0 and 100.' };
  }

  const options = Array.isArray(body.options)
    ? body.options.map((o) => sanitizeString(o, 250)).filter(Boolean)
    : [];

  const evidenceOptions = Array.isArray(body.evidenceOptions)
    ? body.evidenceOptions.map((o) => sanitizeString(o, 400)).filter(Boolean)
    : [];

  const correctEvidence = Array.isArray(body.correctEvidence)
    ? body.correctEvidence.map((o) => sanitizeString(o, 400)).filter(Boolean)
    : [];

  const constraints = Array.isArray(body.constraints)
    ? body.constraints.map((c) => sanitizeString(c, 400)).filter(Boolean)
    : [];

  const rubric = Array.isArray(body.rubric)
    ? body.rubric
        .filter((r) => r && isNonEmptyString(r.criterion, 160))
        .map((r, i) => ({
          id: sanitizeString(r.id || `rubric-${i + 1}`, 60),
          criterion: sanitizeString(r.criterion, 160),
          description: sanitizeString(r.description || '', 400),
          maxMarks: Math.max(0, Number(r.maxMarks) || 0),
        }))
    : [];

  if (level === 1 && options.length < 2) {
    return { error: 'Level 1 questions require at least 2 answer options (e.g., AI and Human).' };
  }
  if (level === 2 && options.length < 2) {
    return { error: 'Level 2 questions require classification options (e.g., Human, AI, Hybrid).' };
  }

  const sanitized = {
    level,
    order: Number.isFinite(Number(body.order)) ? Number(body.order) : 1,
    title: sanitizeString(body.title, 200),
    challengeType,
    content: sanitizeString(body.content, 8000),
    secondaryContent: sanitizeString(body.secondaryContent || '', 6000),
    options,
    correctAnswer: sanitizeString(body.correctAnswer || '', 250),
    requiresEvidence: Boolean(body.requiresEvidence),
    evidencePrompt: sanitizeString(body.evidencePrompt || '', 400),
    evidenceOptions,
    correctEvidence,
    marks,
    classificationMarks: Number.isFinite(Number(body.classificationMarks))
      ? Number(body.classificationMarks)
      : level === 2
        ? Math.min(marks, 3)
        : marks,
    evidenceMarks: Number.isFinite(Number(body.evidenceMarks))
      ? Number(body.evidenceMarks)
      : level === 2 && body.requiresEvidence
        ? Math.max(0, marks - Math.min(marks, 3))
        : 0,
    constraints,
    rubric,
    isActive: body.isActive === undefined ? true : Boolean(body.isActive),
  };

  if (!isUpdate) {
    sanitized.questionId = isNonEmptyString(body.questionId, 40)
      ? sanitizeString(body.questionId, 40).toUpperCase()
      : `L${level}-Q${Date.now().toString(36).toUpperCase().slice(-4)}`;
  }

  return { data: sanitized };
}

export async function createQuestionAdmin(req, res, next) {
  try {
    const result = validateQuestionPayload(req.body || {}, false);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    const created = await store.createQuestion(result.data);
    return res.status(201).json({
      success: true,
      message: 'Question created successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateQuestionAdmin(req, res, next) {
  try {
    const questionId = sanitizeString(req.params.questionId, 60);
    const existing = await store.findQuestionById(questionId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }
    const result = validateQuestionPayload({ ...existing, ...(req.body || {}) }, true);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    const updated = await store.updateQuestion(questionId, result.data);
    return res.json({
      success: true,
      message: 'Question updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteQuestionAdmin(req, res, next) {
  try {
    const questionId = sanitizeString(req.params.questionId, 60);
    const deleted = await store.deleteQuestion(questionId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }
    return res.json({
      success: true,
      message: 'Question deleted successfully.',
      data: { questionId },
    });
  } catch (err) {
    next(err);
  }
}
