import { store } from '../config/store.js';

export function buildLeaderboardRows(participants, submissions, violations) {
  const subsByParticipant = new Map();
  for (const s of submissions) {
    if (s.status !== 'submitted') continue;
    if (!subsByParticipant.has(s.participantId)) {
      subsByParticipant.set(s.participantId, []);
    }
    subsByParticipant.get(s.participantId).push(s);
  }

  const violationsByParticipant = new Map();
  for (const v of violations) {
    violationsByParticipant.set(
      v.participantId,
      (violationsByParticipant.get(v.participantId) || 0) + 1
    );
  }

  const rows = participants.map((p) => {
    const pSubs = subsByParticipant.get(p.participantId) || [];
    const l1 = pSubs.find((s) => Number(s.level) === 1);
    const l2 = pSubs.find((s) => Number(s.level) === 2);
    const l3 = pSubs.find((s) => Number(s.level) === 3);

    const level1Score = Number(l1?.totalScore || 0);
    const level2Score = Number(l2?.totalScore || 0);
    const level3Score = Number(l3?.totalScore || 0);
    const objectiveScore = Number((level1Score + level2Score).toFixed(2));
    const manualScore = Number(level3Score.toFixed(2));
    const totalScore = Number((objectiveScore + manualScore).toFixed(2));

    // Tie-breaker 1: higher Level 3 score; Tie-breaker 2: higher Level 2 score; Tie-breaker 3: earlier final submission
    const latestSubmittedAt =
      p.submittedAt ||
      pSubs
        .map((s) => s.submittedAt)
        .filter(Boolean)
        .sort()
        .pop() ||
      null;

    return {
      participantId: p.participantId,
      fullName: p.fullName,
      college: p.college,
      status: p.status,
      completedLevels: p.completedLevels || [],
      level1Score,
      level2Score,
      level3Score,
      objectiveScore,
      manualScore,
      totalScore,
      maxScore: 70,
      level3Evaluated: l3 ? l3.evaluationStatus === 'manually_evaluated' : false,
      submittedAt: latestSubmittedAt,
      violationCount: violationsByParticipant.get(p.participantId) || 0,
    };
  });

  rows.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.level3Score !== a.level3Score) return b.level3Score - a.level3Score;
    if (b.level2Score !== a.level2Score) return b.level2Score - a.level2Score;
    const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : Number.MAX_SAFE_INTEGER;
    const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : Number.MAX_SAFE_INTEGER;
    return timeA - timeB;
  });

  // Assign standard competition ranks (ties share identical rank when all scoring criteria tie)
  let currentRank = 1;
  return rows.map((row, idx) => {
    if (idx > 0) {
      const prev = rows[idx - 1];
      const exactTie =
        prev.totalScore === row.totalScore &&
        prev.level3Score === row.level3Score &&
        prev.level2Score === row.level2Score;
      if (!exactTie) {
        currentRank = idx + 1;
      }
    }
    return { rank: currentRank, ...row };
  });
}

export async function getPublicEventStatus(_req, res, next) {
  try {
    const event = await store.getEvent();
    const questions = await store.listQuestions({ isActive: true });

    const levelSummary = [1, 2, 3].map((lvl) => {
      const qs = questions.filter((q) => Number(q.level) === lvl);
      const totalMarks = qs.reduce((acc, q) => acc + Number(q.marks || 0), 0);
      const durationSeconds =
        event?.levelDurations?.[`level${lvl}`] || (lvl === 1 ? 480 : lvl === 2 ? 720 : 1500);
      return {
        level: lvl,
        questionCount: qs.length,
        totalMarks,
        durationSeconds,
      };
    });

    return res.json({
      success: true,
      data: {
        name: event?.name || 'AI OR HUMAN?',
        tagline: event?.tagline || 'Detect • Analyse • Create',
        status: event?.status || 'not_started',
        leaderboardPublished: Boolean(event?.leaderboardPublished),
        levelDurations: event?.levelDurations || { level1: 480, level2: 720, level3: 1500 },
        startedAt: event?.startedAt || null,
        pausedAt: event?.pausedAt || null,
        endedAt: event?.endedAt || null,
        serverTime: new Date().toISOString(),
        levels: levelSummary,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function controlEvent(req, res, next) {
  try {
    const { action } = req.body || {};
    if (!['start', 'pause', 'resume', 'end', 'reset_to_not_started'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event control action.',
      });
    }

    const event = (await store.getEvent()) || {};
    const now = new Date().toISOString();
    let updates = {};

    if (action === 'start') {
      updates = {
        status: 'active',
        startedAt: event.startedAt || now,
        pausedAt: null,
        endedAt: null,
      };
    } else if (action === 'pause') {
      if (event.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Only an active competition can be paused.',
        });
      }
      updates = {
        status: 'paused',
        pausedAt: now,
      };
      await store.updateAllActiveParticipantsPause('pause', now);
    } else if (action === 'resume') {
      if (event.status !== 'paused') {
        return res.status(400).json({
          success: false,
          message: 'Only a paused competition can be resumed.',
        });
      }
      const delta = event.pausedAt
        ? Math.max(0, new Date(now).getTime() - new Date(event.pausedAt).getTime())
        : 0;
      updates = {
        status: 'active',
        pausedAt: null,
        totalPausedMs: (Number(event.totalPausedMs) || 0) + delta,
      };
      await store.updateAllActiveParticipantsPause('resume', now);
    } else if (action === 'end') {
      updates = {
        status: 'ended',
        pausedAt: null,
        endedAt: now,
      };
    } else if (action === 'reset_to_not_started') {
      updates = {
        status: 'not_started',
        pausedAt: null,
        endedAt: null,
      };
    }

    const updated = await store.upsertEvent(updates);
    return res.json({
      success: true,
      message: `Competition status updated to ${updated.status.replace('_', ' ')}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEventConfig(req, res, next) {
  try {
    const { leaderboardPublished, levelDurations } = req.body || {};
    const event = (await store.getEvent()) || {};
    const updates = {};

    if (typeof leaderboardPublished === 'boolean') {
      updates.leaderboardPublished = leaderboardPublished;
    }

    if (levelDurations && typeof levelDurations === 'object') {
      const l1 = Number(levelDurations.level1);
      const l2 = Number(levelDurations.level2);
      const l3 = Number(levelDurations.level3);
      if (
        !Number.isFinite(l1) || l1 < 60 || l1 > 7200 ||
        !Number.isFinite(l2) || l2 < 60 || l2 > 7200 ||
        !Number.isFinite(l3) || l3 < 60 || l3 > 7200
      ) {
        return res.status(400).json({
          success: false,
          message: 'Level durations must be between 60 seconds and 7200 seconds.',
        });
      }
      updates.levelDurations = {
        level1: Math.round(l1),
        level2: Math.round(l2),
        level3: Math.round(l3),
      };
    }

    const updated = await store.upsertEvent({ ...event, ...updates });
    return res.json({
      success: true,
      message: 'Event configuration updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicLeaderboard(_req, res, next) {
  try {
    const event = await store.getEvent();
    if (!event?.leaderboardPublished) {
      return res.json({
        success: true,
        data: {
          published: false,
          entries: [],
        },
      });
    }

    const [participants, submissions, violations] = await Promise.all([
      store.listParticipants(),
      store.listSubmissions({ status: 'submitted' }),
      store.listViolations(),
    ]);

    const rows = buildLeaderboardRows(participants, submissions, violations).map((r) => ({
      rank: r.rank,
      participantId: r.participantId,
      fullName: r.fullName,
      college: r.college,
      level1Score: r.level1Score,
      level2Score: r.level2Score,
      level3Score: r.level3Score,
      totalScore: r.totalScore,
      maxScore: r.maxScore,
    }));

    return res.json({
      success: true,
      data: {
        published: true,
        entries: rows,
      },
    });
  } catch (err) {
    next(err);
  }
}
