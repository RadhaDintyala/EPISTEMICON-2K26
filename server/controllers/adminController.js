import bcrypt from 'bcryptjs';
import { store } from '../config/store.js';
import {
  buildCsv,
  isNonEmptyString,
  isValidEmail,
  sanitizeString,
  signAdminToken,
} from '../utils/security.js';
import { buildLeaderboardRows } from './eventController.js';

export async function getAdminSetupStatus(_req, res, next) {
  try {
    const adminCount = await store.countAdmins();
    const envPassword = process.env.ADMIN_PASSWORD?.trim() || '';
    const envConfigured = Boolean(
      process.env.ADMIN_EMAIL?.trim() && envPassword.length >= 8
    );
    return res.json({
      success: true,
      data: {
        requiresSetup: adminCount === 0 && !envConfigured,
        storageMode: store.getStorageMode(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function bootstrapAdmin(req, res, next) {
  try {
    const adminCount = await store.countAdmins();
    const envPassword = process.env.ADMIN_PASSWORD?.trim() || '';
    const envConfigured = Boolean(
      process.env.ADMIN_EMAIL?.trim() && envPassword.length >= 8
    );
    if (adminCount > 0 || envConfigured) {
      return res.status(403).json({
        success: false,
        message: 'Administrator setup is already complete. Please sign in.',
      });
    }

    const { name, email, password } = req.body || {};
    if (!isNonEmptyString(name, 120) || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an administrator name.',
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid administrator email address.',
      });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 8 and 128 characters.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await store.createAdmin({
      name: sanitizeString(name, 120),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: 'super_admin',
    });

    const token = signAdminToken(admin);
    return res.status(201).json({
      success: true,
      message: 'Administrator account initialized successfully.',
      data: {
        token,
        admin: {
          id: String(admin._id),
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Email address and password are required.',
      });
    }

    const admin = await store.findAdminByEmail(email.trim().toLowerCase());
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator email or password.',
      });
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator email or password.',
      });
    }

    await store.updateAdmin(admin._id, { lastLoginAt: new Date().toISOString() });
    const token = signAdminToken(admin);

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        admin: {
          id: String(admin._id),
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminProfile(req, res) {
  return res.json({
    success: true,
    data: {
      admin: req.admin,
      storageMode: store.getStorageMode(),
    },
  });
}

export async function getDashboardOverview(_req, res, next) {
  try {
    const [event, participants, submissions, violations, questions] = await Promise.all([
      store.getEvent(),
      store.listParticipants(),
      store.listSubmissions(),
      store.listViolations(),
      store.listQuestions(),
    ]);

    const totalRegistrations = participants.length;
    const startedCount = participants.filter((p) => p.status === 'in_progress' || p.status === 'submitted').length;
    const submittedCount = participants.filter((p) => p.status === 'submitted').length;

    const submittedLevel3 = submissions.filter((s) => Number(s.level) === 3 && s.status === 'submitted');
    const pendingEvaluations = submittedLevel3.filter((s) => s.evaluationStatus === 'pending').length;
    const completedEvaluations = submissions.filter(
      (s) =>
        s.status === 'submitted' &&
        (s.evaluationStatus === 'auto_evaluated' || s.evaluationStatus === 'manually_evaluated')
    ).length;

    const levelProgressChart = [1, 2, 3].map((lvl) => {
      const submittedLvl = submissions.filter(
        (s) => Number(s.level) === lvl && s.status === 'submitted'
      );
      const inDraftLvl = submissions.filter(
        (s) => Number(s.level) === lvl && s.status === 'draft'
      );
      const avgScore =
        submittedLvl.length > 0
          ? Number(
              (
                submittedLvl.reduce((acc, s) => acc + Number(s.totalScore || 0), 0) /
                submittedLvl.length
              ).toFixed(2)
            )
          : 0;
      return {
        level: `Level ${lvl}`,
        submitted: submittedLvl.length,
        inProgress: inDraftLvl.length,
        avgScore,
      };
    });

    const violationSummary = [
      'tab_switch',
      'fullscreen_exit',
      'copy_attempt',
      'paste_attempt',
      'cut_attempt',
      'window_blur',
    ].map((type) => ({
      type: type.replace('_', ' '),
      count: violations.filter((v) => v.type === type).length,
    }));

    return res.json({
      success: true,
      data: {
        storageMode: store.getStorageMode(),
        event,
        metrics: {
          totalRegistrations,
          startedCount,
          submittedCount,
          pendingEvaluations,
          completedEvaluations,
          totalViolations: violations.length,
          totalQuestions: questions.length,
        },
        levelProgressChart,
        violationSummary,
        recentParticipants: participants.slice(0, 6).map((p) => ({
          participantId: p.participantId,
          fullName: p.fullName,
          college: p.college,
          status: p.status,
          currentLevel: p.currentLevel,
          completedLevels: p.completedLevels || [],
          registeredAt: p.registeredAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listParticipantsAdmin(req, res, next) {
  try {
    const search = sanitizeString(String(req.query.search || ''), 120).toLowerCase();
    const statusFilter = sanitizeString(String(req.query.status || ''), 40);

    const [participants, submissions, violations] = await Promise.all([
      store.listParticipants(),
      store.listSubmissions(),
      store.listViolations(),
    ]);

    const leaderboard = buildLeaderboardRows(participants, submissions, violations);
    const lbMap = new Map(leaderboard.map((r) => [r.participantId, r]));

    let rows = participants.map((p) => {
      const lb = lbMap.get(p.participantId);
      return {
        participantId: p.participantId,
        fullName: p.fullName,
        email: p.email,
        mobile: p.mobile,
        college: p.college,
        status: p.status,
        currentLevel: p.currentLevel,
        completedLevels: p.completedLevels || [],
        registeredAt: p.registeredAt,
        startedAt: p.startedAt,
        submittedAt: p.submittedAt,
        terminatedForViolation: Boolean(p.terminatedForViolation),
        terminationReason: p.terminationReason || '',
        level1Score: lb?.level1Score || 0,
        level2Score: lb?.level2Score || 0,
        level3Score: lb?.level3Score || 0,
        totalScore: lb?.totalScore || 0,
        violationCount: lb?.violationCount || 0,
      };
    });

    if (statusFilter && ['registered', 'in_progress', 'submitted'].includes(statusFilter)) {
      rows = rows.filter((r) => r.status === statusFilter);
    }
    if (search) {
      rows = rows.filter(
        (r) =>
          r.fullName.toLowerCase().includes(search) ||
          r.email.toLowerCase().includes(search) ||
          r.mobile.toLowerCase().includes(search) ||
          r.participantId.toLowerCase().includes(search) ||
          r.college.toLowerCase().includes(search)
      );
    }

    return res.json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getParticipantDetailAdmin(req, res, next) {
  try {
    const participantId = sanitizeString(req.params.participantId, 60);
    const participant = await store.findParticipantById(participantId);
    if (!participant) {
      return res.status(404).json({ success: false, message: 'Participant not found.' });
    }

    const [submissions, violations, questions] = await Promise.all([
      store.listSubmissions({ participantId }),
      store.listViolations({ participantId }),
      store.listQuestions(),
    ]);

    const { accessTokenHash: _legacyRedacted, ...safeParticipant } = participant;

    return res.json({
      success: true,
      data: {
        participant: safeParticipant,
        submissions,
        violations,
        questions,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminLeaderboard(_req, res, next) {
  try {
    const [event, participants, submissions, violations] = await Promise.all([
      store.getEvent(),
      store.listParticipants(),
      store.listSubmissions({ status: 'submitted' }),
      store.listViolations(),
    ]);

    const entries = buildLeaderboardRows(participants, submissions, violations);
    return res.json({
      success: true,
      data: {
        published: Boolean(event?.leaderboardPublished),
        entries,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportCsvAdmin(req, res, next) {
  try {
    const type = sanitizeString(req.params.type, 40).toLowerCase();
    if (!['participants', 'submissions', 'evaluations', 'leaderboard', 'violations'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid export type requested.' });
    }

    const [participants, submissions, violations] = await Promise.all([
      store.listParticipants(),
      store.listSubmissions(),
      store.listViolations(),
    ]);
    const pMap = new Map(participants.map((p) => [p.participantId, p]));

    let csv = '';
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (type === 'participants') {
      const headers = [
        'Participant ID',
        'Full Name',
        'Email',
        'Mobile',
        'College',
        'Status',
        'Current Level',
        'Completed Levels',
        'Registered At',
        'Started At',
        'Submitted At',
      ];
      const rows = participants.map((p) => [
        p.participantId,
        p.fullName,
        p.email,
        p.mobile,
        p.college,
        p.status,
        p.currentLevel,
        (p.completedLevels || []).join('; '),
        p.registeredAt || '',
        p.startedAt || '',
        p.submittedAt || '',
      ]);
      csv = buildCsv(headers, rows);
    } else if (type === 'submissions') {
      const headers = [
        'Participant ID',
        'Full Name',
        'Email',
        'Level',
        'Submission Status',
        'Evaluation Status',
        'Objective Score',
        'Manual Score',
        'Total Score',
        'Max Score',
        'Responses & Prompts',
        'Submitted At',
        'Late Flag',
      ];
      const formatAnswersForCsv = (answers = []) =>
        answers
          .map((a) => {
            const parts = [];
            if (a.selectedOption) parts.push(`Option: ${a.selectedOption}`);
            if (Array.isArray(a.selectedEvidence) && a.selectedEvidence.length > 0) {
              parts.push(`Evidence: ${a.selectedEvidence.join('; ')}`);
            }
            if (a.promptText) parts.push(`Prompt: ${a.promptText}`);
            if (a.identifiedWeaknesses) parts.push(`Weaknesses: ${a.identifiedWeaknesses}`);
            if (a.optimisedPrompt) parts.push(`Optimised Prompt: ${a.optimisedPrompt}`);
            if (a.agentDesign && typeof a.agentDesign === 'object') {
              const fields = Object.entries(a.agentDesign)
                .filter(([, v]) => Boolean(v))
                .map(([k, v]) => `${k}=${v}`)
                .join('; ');
              if (fields) parts.push(`Agent Design: ${fields}`);
            }
            return `[${a.questionId}] ${parts.join(' | ')}`;
          })
          .join(' || ');

      const rows = submissions.map((s) => {
        const p = pMap.get(s.participantId);
        return [
          s.participantId,
          p?.fullName || '',
          p?.email || '',
          s.level,
          s.status,
          s.evaluationStatus,
          s.objectiveScore,
          s.manualScore,
          s.totalScore,
          s.maxScore,
          formatAnswersForCsv(s.answers || []),
          s.submittedAt || '',
          s.isLateSubmission ? 'Yes' : 'No',
        ];
      });
      csv = buildCsv(headers, rows);
    } else if (type === 'evaluations') {
      const headers = [
        'Participant ID',
        'Full Name',
        'Level',
        'Question ID',
        'Auto Score',
        'Manual Score',
        'Max Marks',
        'Feedback',
        'Evaluated By',
        'Evaluated At',
      ];
      const rows = [];
      for (const s of submissions) {
        if (s.status !== 'submitted') continue;
        const p = pMap.get(s.participantId);
        for (const qe of s.questionEvaluations || []) {
          rows.push([
            s.participantId,
            p?.fullName || '',
            s.level,
            qe.questionId,
            qe.autoScore,
            qe.manualScore,
            qe.maxMarks,
            qe.feedback || '',
            s.evaluatedBy || 'Automated',
            s.evaluatedAt || s.submittedAt || '',
          ]);
        }
      }
      csv = buildCsv(headers, rows);
    } else if (type === 'leaderboard') {
      const lb = buildLeaderboardRows(participants, submissions, violations);
      const headers = [
        'Rank',
        'Participant ID',
        'Full Name',
        'College',
        'Level 1 Score',
        'Level 2 Score',
        'Level 3 Score',
        'Objective Total',
        'Manual Total',
        'Grand Total',
        'Max Marks',
        'Violations',
        'Submitted At',
      ];
      const rows = lb.map((r) => [
        r.rank,
        r.participantId,
        r.fullName,
        r.college,
        r.level1Score,
        r.level2Score,
        r.level3Score,
        r.objectiveScore,
        r.manualScore,
        r.totalScore,
        r.maxScore,
        r.violationCount,
        r.submittedAt || '',
      ]);
      csv = buildCsv(headers, rows);
    } else if (type === 'violations') {
      const headers = [
        'Timestamp',
        'Participant ID',
        'Full Name',
        'Level',
        'Violation Type',
        'Details',
      ];
      const rows = violations.map((v) => {
        const p = pMap.get(v.participantId);
        return [
          v.timestamp,
          v.participantId,
          p?.fullName || '',
          v.level,
          v.type,
          v.details || '',
        ];
      });
      csv = buildCsv(headers, rows);
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ai-or-human-${type}-${dateStamp}.csv"`
    );
    return res.send(csv);
  } catch (err) {
    next(err);
  }
}
