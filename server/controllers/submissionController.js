import { store } from '../config/store.js';
import { computeLevelTiming, sanitizeString } from '../utils/security.js';
import { ALLOWED_VIOLATION_TYPES } from './violationController.js';

function sanitizeAnswerItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const questionId = sanitizeString(raw.questionId, 60);
  if (!questionId) return null;

  const item = {
    questionId,
    selectedOption: sanitizeString(raw.selectedOption || '', 300),
    selectedEvidence: Array.isArray(raw.selectedEvidence)
      ? raw.selectedEvidence.map((e) => sanitizeString(e, 400)).filter(Boolean).slice(0, 6)
      : [],
    evidenceText: sanitizeString(raw.evidenceText || '', 2000),
    promptText: sanitizeString(raw.promptText || '', 8000),
    identifiedWeaknesses: sanitizeString(raw.identifiedWeaknesses || '', 4000),
    optimisedPrompt: sanitizeString(raw.optimisedPrompt || '', 8000),
  };

  if (raw.agentDesign && typeof raw.agentDesign === 'object') {
    item.agentDesign = {
      role: sanitizeString(raw.agentDesign.role || '', 1000),
      scenario: sanitizeString(raw.agentDesign.scenario || '', 2000),
      objective: sanitizeString(raw.agentDesign.objective || '', 1500),
      instructions: sanitizeString(raw.agentDesign.instructions || '', 3000),
      constraints: sanitizeString(raw.agentDesign.constraints || '', 2000),
      tools: sanitizeString(raw.agentDesign.tools || '', 2000),
      workflow: sanitizeString(raw.agentDesign.workflow || '', 3000),
      modelName: sanitizeString(raw.agentDesign.modelName || '', 200),
      temperature: sanitizeString(String(raw.agentDesign.temperature ?? ''), 40),
      justification: sanitizeString(raw.agentDesign.justification || '', 2000),
    };
  }

  return item;
}

function autoEvaluateObjectiveLevel(questions, answers) {
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  let totalScore = 0;
  let maxScore = 0;
  const questionEvaluations = [];

  for (const q of questions) {
    const qMax = Number(q.marks) || 0;
    maxScore += qMax;
    const ans = answerMap.get(q.questionId);
    let score = 0;

    if (ans) {
      if (Number(q.level) === 1) {
        if (
          ans.selectedOption &&
          q.correctAnswer &&
          ans.selectedOption.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
        ) {
          score = qMax;
        }
      } else if (Number(q.level) === 2) {
        const classMarks = Number(q.classificationMarks) || (q.requiresEvidence ? 3 : qMax);
        const evMarks = Number(q.evidenceMarks) || (q.requiresEvidence ? Math.max(0, qMax - classMarks) : 0);

        if (
          ans.selectedOption &&
          q.correctAnswer &&
          ans.selectedOption.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
        ) {
          score += classMarks;
        }

        if (q.requiresEvidence && Array.isArray(q.correctEvidence) && q.correctEvidence.length > 0) {
          const expectedSet = new Set(q.correctEvidence.map((e) => e.trim().toLowerCase()));
          const selected = (ans.selectedEvidence || []).map((e) => e.trim().toLowerCase());
          let correctHits = 0;
          let wrongHits = 0;
          for (const sel of selected) {
            if (expectedSet.has(sel)) correctHits += 1;
            else wrongHits += 1;
          }
          // Fair partial scoring: proportional to correct evidence minus penalty for guessing wrong options
          const netRatio = Math.max(0, (correctHits - wrongHits * 0.5) / expectedSet.size);
          score += Number((netRatio * evMarks).toFixed(2));
        }
      }
    }

    score = Math.min(qMax, Math.max(0, Number(score.toFixed(2))));
    totalScore += score;
    questionEvaluations.push({
      questionId: q.questionId,
      autoScore: score,
      manualScore: 0,
      maxMarks: qMax,
      rubricScores: [],
      feedback: '',
    });
  }

  return {
    objectiveScore: Number(totalScore.toFixed(2)),
    maxScore: Number(maxScore.toFixed(2)),
    questionEvaluations,
  };
}

export async function saveDraftSubmission(req, res, next) {
  try {
    const participant = req.participant;
    const level = Number(req.body?.level);
    if (![1, 2, 3].includes(level)) {
      return res.status(400).json({ success: false, message: 'Invalid level specified.' });
    }

    const event = await store.getEvent();
    if (!event || event.status === 'ended') {
      return res.status(403).json({
        success: false,
        message: 'Competition has ended; answers can no longer be modified.',
      });
    }

    const existing = await store.findSubmission(participant.participantId, level);
    if (existing?.status === 'submitted') {
      return res.status(409).json({
        success: false,
        message: `Level ${level} has already been submitted and locked.`,
      });
    }

    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const answers = rawAnswers.map(sanitizeAnswerItem).filter(Boolean);

    const saved = await store.upsertSubmission(participant.participantId, level, {
      answers,
      status: 'draft',
    });

    return res.json({
      success: true,
      message: 'Progress saved.',
      data: {
        level: saved.level,
        status: saved.status,
        savedAt: saved.updatedAt,
        timing: computeLevelTiming(event, participant, level),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function submitLevel(req, res, next) {
  try {
    const participant = req.participant;
    const level = Number(req.body?.level);
    if (![1, 2, 3].includes(level)) {
      return res.status(400).json({ success: false, message: 'Invalid level specified.' });
    }

    const event = await store.getEvent();
    if (!event || event.status === 'not_started') {
      return res.status(403).json({
        success: false,
        message: 'Competition is not active.',
      });
    }

    const existing = await store.findSubmission(participant.participantId, level);
    if (existing?.status === 'submitted') {
      return res.status(409).json({
        success: false,
        message: `Level ${level} has already been submitted. Duplicate submissions are not permitted.`,
      });
    }

    const timing = computeLevelTiming(event, participant, level);
    const isAutoSubmit = Boolean(req.body?.autoSubmitted);
    // Allow small 15s network grace period on server timer expiration
    const elapsedOverGrace = timing.elapsedSeconds > timing.durationSeconds + 15;
    if (elapsedOverGrace && !isAutoSubmit) {
      return res.status(403).json({
        success: false,
        message: 'The allotted time for this level has expired according to the server clock.',
      });
    }

    const rawAnswers = Array.isArray(req.body?.answers)
      ? req.body.answers
      : existing?.answers || [];
    const answers = rawAnswers.map(sanitizeAnswerItem).filter(Boolean);

    const questions = await store.listQuestions({ level, isActive: true });
    const now = new Date().toISOString();

    let submissionPayload;
    if (level === 1 || level === 2) {
      const graded = autoEvaluateObjectiveLevel(questions, answers);
      submissionPayload = {
        answers,
        status: 'submitted',
        evaluationStatus: 'auto_evaluated',
        objectiveScore: graded.objectiveScore,
        manualScore: 0,
        totalScore: graded.objectiveScore,
        maxScore: graded.maxScore,
        questionEvaluations: graded.questionEvaluations,
        submittedAt: now,
        isLateSubmission: elapsedOverGrace,
      };
    } else {
      const maxScore = questions.reduce((acc, q) => acc + Number(q.marks || 0), 0);
      const questionEvaluations = questions.map((q) => ({
        questionId: q.questionId,
        autoScore: 0,
        manualScore: 0,
        maxMarks: Number(q.marks || 0),
        rubricScores: (q.rubric || []).map((r) => ({
          criterionId: r.id,
          criterion: r.criterion,
          score: 0,
          maxMarks: Number(r.maxMarks || 0),
        })),
        feedback: '',
      }));

      submissionPayload = {
        answers,
        status: 'submitted',
        evaluationStatus: 'pending',
        objectiveScore: 0,
        manualScore: 0,
        totalScore: 0,
        maxScore,
        questionEvaluations,
        submittedAt: now,
        isLateSubmission: elapsedOverGrace,
      };
    }

    const submitted = await store.upsertSubmission(participant.participantId, level, submissionPayload);

    // Update participant progression
    const completedSet = new Set(participant.completedLevels || []);
    completedSet.add(level);
    const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

    const levelSessions = structuredClone(
      participant.levelSessions || { level1: {}, level2: {}, level3: {} }
    );
    const key = `level${level}`;
    levelSessions[key] = {
      ...(levelSessions[key] || {}),
      startedAt: levelSessions[key]?.startedAt || now,
      submittedAt: now,
    };

    const allCompleted = completedLevels.includes(1) && completedLevels.includes(2) && completedLevels.includes(3);
    const nextLevel = level < 3 ? level + 1 : 3;

    await store.updateParticipant(participant.participantId, {
      completedLevels,
      currentLevel: allCompleted ? 3 : nextLevel,
      status: allCompleted ? 'submitted' : 'in_progress',
      submittedAt: allCompleted ? now : participant.submittedAt,
      levelSessions,
    });

    return res.json({
      success: true,
      message: `Level ${level} submitted successfully.`,
      data: {
        level,
        status: submitted.status,
        submittedAt: submitted.submittedAt,
        allCompleted,
        nextLevel: allCompleted ? null : nextLevel,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function terminateSessionOnViolation(req, res, next) {
  try {
    const participant = req.participant;
    const level = [1, 2, 3].includes(Number(req.body?.level))
      ? Number(req.body.level)
      : Number(participant.currentLevel) || 1;
    const violationType = ALLOWED_VIOLATION_TYPES.includes(req.body?.violationType)
      ? req.body.violationType
      : 'fullscreen_exit';
    const details = sanitizeString(
      req.body?.details || 'Second proctoring exit/focus violation triggered automatic session termination.',
      400
    );
    const reason = sanitizeString(
      req.body?.reason || 'Cheating detected: repeated fullscreen exit, tab switch, or window minimisation.',
      240
    );
    const now = new Date().toISOString();

    await store.createViolation({
      participantId: participant.participantId,
      type: violationType,
      level,
      details,
      timestamp: now,
    });

    const existing = await store.findSubmission(participant.participantId, level);
    if (!existing || existing.status !== 'submitted') {
      const rawAnswers = Array.isArray(req.body?.answers)
        ? req.body.answers
        : existing?.answers || [];
      const answers = rawAnswers.map(sanitizeAnswerItem).filter(Boolean);
      const questions = await store.listQuestions({ level, isActive: true });

      let submissionPayload;
      if (level === 1 || level === 2) {
        const graded = autoEvaluateObjectiveLevel(questions, answers);
        submissionPayload = {
          answers,
          status: 'submitted',
          evaluationStatus: 'auto_evaluated',
          objectiveScore: graded.objectiveScore,
          manualScore: 0,
          totalScore: graded.objectiveScore,
          maxScore: graded.maxScore,
          questionEvaluations: graded.questionEvaluations,
          submittedAt: now,
          isLateSubmission: false,
        };
      } else {
        const maxScore = questions.reduce((acc, q) => acc + Number(q.marks || 0), 0);
        const questionEvaluations = questions.map((q) => ({
          questionId: q.questionId,
          autoScore: 0,
          manualScore: 0,
          maxMarks: Number(q.marks || 0),
          rubricScores: (q.rubric || []).map((r) => ({
            criterionId: r.id,
            criterion: r.criterion,
            score: 0,
            maxMarks: Number(r.maxMarks || 0),
          })),
          feedback: '',
        }));

        submissionPayload = {
          answers,
          status: 'submitted',
          evaluationStatus: 'pending',
          objectiveScore: 0,
          manualScore: 0,
          totalScore: 0,
          maxScore,
          questionEvaluations,
          submittedAt: now,
          isLateSubmission: false,
        };
      }

      await store.upsertSubmission(participant.participantId, level, submissionPayload);
    }

    const completedSet = new Set(participant.completedLevels || []);
    completedSet.add(level);
    const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

    const levelSessions = structuredClone(
      participant.levelSessions || { level1: {}, level2: {}, level3: {} }
    );
    const key = `level${level}`;
    levelSessions[key] = {
      ...(levelSessions[key] || {}),
      startedAt: levelSessions[key]?.startedAt || now,
      submittedAt: levelSessions[key]?.submittedAt || now,
    };

    const updatedParticipant = await store.updateParticipant(participant.participantId, {
      completedLevels,
      currentLevel: level,
      status: 'submitted',
      submittedAt: participant.submittedAt || now,
      terminatedForViolation: true,
      terminationReason: reason,
      levelSessions,
    });

    const allSubs = await store.listSubmissions({ participantId: participant.participantId });
    const totalScoreSoFar = allSubs
      .filter((s) => s.status === 'submitted')
      .reduce((sum, s) => sum + Number(s.totalScore || 0), 0);

    return res.json({
      success: true,
      message: 'Session ended due to repeated rule violation. Score up to this point has been saved.',
      data: {
        terminatedAt: now,
        level,
        totalScoreSoFar: Number(totalScoreSoFar.toFixed(2)),
        participant: updatedParticipant,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMySubmissions(req, res, next) {
  try {
    const submissions = await store.listSubmissions({
      participantId: req.participant.participantId,
    });
    return res.json({
      success: true,
      data: submissions.map((s) => ({
        level: s.level,
        status: s.status,
        evaluationStatus: s.evaluationStatus,
        submittedAt: s.submittedAt,
        answeredCount: (s.answers || []).length,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function listSubmissionsAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.level && ['1', '2', '3'].includes(String(req.query.level))) {
      filter.level = Number(req.query.level);
    }
    if (req.query.status && ['draft', 'submitted'].includes(String(req.query.status))) {
      filter.status = String(req.query.status);
    }
    if (
      req.query.evaluationStatus &&
      ['pending', 'auto_evaluated', 'manually_evaluated'].includes(String(req.query.evaluationStatus))
    ) {
      filter.evaluationStatus = String(req.query.evaluationStatus);
    }

    const [submissions, participants, questions] = await Promise.all([
      store.listSubmissions(filter),
      store.listParticipants(),
      store.listQuestions(),
    ]);

    const pMap = new Map(participants.map((p) => [p.participantId, p]));
    const qMap = new Map(questions.map((q) => [q.questionId, q]));

    const enriched = submissions.map((s) => {
      const p = pMap.get(s.participantId);
      return {
        ...s,
        participantName: p?.fullName || 'Unknown',
        participantEmail: p?.email || '',
        participantCollege: p?.college || '',
        questionsMeta: (s.answers || []).map((a) => {
          const q = qMap.get(a.questionId);
          return {
            questionId: a.questionId,
            title: q?.title || a.questionId,
            challengeType: q?.challengeType || '',
            marks: q?.marks || 0,
            rubric: q?.rubric || [],
          };
        }),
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

export async function evaluateSubmissionAdmin(req, res, next) {
  try {
    const participantId = sanitizeString(req.params.participantId, 60);
    const level = Number(req.params.level);
    if (![1, 2, 3].includes(level)) {
      return res.status(400).json({ success: false, message: 'Invalid level specified.' });
    }

    const submission = await store.findSubmission(participantId, level);
    if (!submission || submission.status !== 'submitted') {
      return res.status(404).json({
        success: false,
        message: 'Submitted record not found for evaluation.',
      });
    }

    const questions = await store.listQuestions({ level });
    const qMap = new Map(questions.map((q) => [q.questionId, q]));

    const incomingEvals = Array.isArray(req.body?.questionEvaluations)
      ? req.body.questionEvaluations
      : [];

    let totalManualScore = 0;
    let maxScore = 0;
    const processedEvals = [];

    for (const q of questions) {
      const qMax = Number(q.marks) || 0;
      maxScore += qMax;

      const inc = incomingEvals.find((e) => e?.questionId === q.questionId);
      let rubricScores = [];
      let qScore = 0;

      if (Array.isArray(q.rubric) && q.rubric.length > 0) {
        rubricScores = q.rubric.map((r) => {
          const incR = Array.isArray(inc?.rubricScores)
            ? inc.rubricScores.find((rs) => rs?.criterionId === r.id)
            : null;
          const rawScore = Number(incR?.score ?? 0);
          const bounded = Number.isFinite(rawScore)
            ? Math.min(Number(r.maxMarks), Math.max(0, Number(rawScore.toFixed(2))))
            : 0;
          qScore += bounded;
          return {
            criterionId: r.id,
            criterion: r.criterion,
            score: bounded,
            maxMarks: Number(r.maxMarks),
          };
        });
      } else {
        const rawScore = Number(inc?.manualScore ?? 0);
        qScore = Number.isFinite(rawScore)
          ? Math.min(qMax, Math.max(0, Number(rawScore.toFixed(2))))
          : 0;
      }

      qScore = Math.min(qMax, Number(qScore.toFixed(2)));
      totalManualScore += qScore;

      processedEvals.push({
        questionId: q.questionId,
        autoScore: 0,
        manualScore: qScore,
        maxMarks: qMax,
        rubricScores,
        feedback: sanitizeString(inc?.feedback || '', 2000),
      });
    }

    totalManualScore = Number(totalManualScore.toFixed(2));
    const totalScore = level === 3 ? totalManualScore : Number((submission.objectiveScore + totalManualScore).toFixed(2));

    const updated = await store.upsertSubmission(participantId, level, {
      manualScore: totalManualScore,
      totalScore,
      maxScore,
      questionEvaluations: processedEvals,
      evaluationStatus: 'manually_evaluated',
      evaluatedBy: req.admin.email,
      evaluatedAt: new Date().toISOString(),
    });

    return res.json({
      success: true,
      message: 'Evaluation saved successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}
