import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Maximize2,
  PauseCircle,
  Save,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  AnimatedModal,
  AnimatedProgressBar,
  EASE_OUT_EXPO,
} from '../../components/MotionPrimitives.jsx';
import { extractErrorMessage, participantApi } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useProctoring } from '../../hooks/useProctoring.js';

const LEVEL_META = {
  1: { name: 'Level 1 — The Detector', subtitle: 'Classify text snippets as AI or Human' },
  2: {
    name: 'Level 2 — The Analyst',
    subtitle: 'Evaluate passages & transcripts as Human, AI, or Hybrid with textual evidence',
  },
  3: {
    name: 'Level 3 — The Prompt Architect',
    subtitle: 'Prompt Builder · Agent Architect · Prompt Optimiser',
  },
};

const AGENT_FIELDS = [
  { key: 'role', label: '1. AI Agent Role', placeholder: 'Define the exact persona, authority scope, and operational boundaries of the agent...', rows: 2 },
  { key: 'scenario', label: '2. Scenario', placeholder: 'Summarize the institutional screening context and trigger conditions...', rows: 2 },
  { key: 'objective', label: '3. Objective', placeholder: 'State the measurable outcome and success criteria for each manuscript review...', rows: 2 },
  { key: 'instructions', label: '4. Instructions', placeholder: 'List explicit step-by-step operating instructions the agent must execute...', rows: 4 },
  { key: 'constraints', label: '5. Constraints', placeholder: 'Specify strict guardrails, anti-hallucination rules, privacy boundaries, and escalation limits...', rows: 3 },
  { key: 'tools', label: '6. Tools', placeholder: 'Specify external tools/APIs (e.g., DOI resolver, PDF parser, unit validator, rubric schema checker) and their inputs/outputs...', rows: 3 },
  { key: 'workflow', label: '7. Workflow', placeholder: 'Describe the end-to-end execution sequence, branching logic, fallback handling, and human-in-the-loop checkpoints...', rows: 4 },
  { key: 'modelName', label: '8. Model Name', placeholder: 'e.g., Gemini 2.5 Pro / Claude 3.7 Sonnet / GPT-4.1 (specify exact model tier)', rows: 1 },
  { key: 'temperature', label: '9. Temperature Setting', placeholder: 'e.g., 0.1 (numeric value between 0.0 and 1.0)', rows: 1 },
  { key: 'justification', label: '10. Justification for Selected Model & Temperature', placeholder: 'Explain why this model capability profile and temperature setting are optimal for deterministic verification...', rows: 3 },
];

function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isQuestionAnswered(q, ans) {
  if (!ans) return false;
  if (q.level === 1) return Boolean(ans.selectedOption);
  if (q.level === 2) {
    if (!ans.selectedOption) return false;
    if (q.requiresEvidence) return Array.isArray(ans.selectedEvidence) && ans.selectedEvidence.length > 0;
    return true;
  }
  if (q.challengeType === 'prompt_builder') return Boolean(ans.promptText && ans.promptText.trim().length >= 20);
  if (q.challengeType === 'agent_architect') {
    const ad = ans.agentDesign || {};
    return AGENT_FIELDS.every((f) => ad[f.key] && String(ad[f.key]).trim().length > 0);
  }
  if (q.challengeType === 'prompt_optimiser') {
    return Boolean(
      ans.identifiedWeaknesses &&
        ans.identifiedWeaknesses.trim().length >= 10 &&
        ans.optimisedPrompt &&
        ans.optimisedPrompt.trim().length >= 20
    );
  }
  return Boolean(ans.promptText && ans.promptText.trim().length > 0);
}

export function CompetitionPage() {
  const navigate = useNavigate();
  const {
    participant,
    participantToken,
    setParticipant,
    participantSubmissions,
    refreshParticipant,
    clearParticipantSession,
  } = useAuth();

  const [activeLevel, setActiveLevel] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [durationSeconds, setDurationSeconds] = useState(480);
  const [eventStatus, setEventStatus] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [terminating, setTerminating] = useState(false);
  const [levelCompletedInfo, setLevelCompletedInfo] = useState(null);
  const [showRubric, setShowRubric] = useState(false);

  const answersRef = useRef({});
  const autoSubmitTriggeredRef = useRef(false);
  const sessionEndingRef = useRef(false);

  useEffect(() => {
    answersRef.current = answersMap;
  }, [answersMap]);

  const buildAnswersArray = useCallback((mapObj) => {
    return Object.entries(mapObj).map(([questionId, val]) => ({
      questionId,
      ...val,
    }));
  }, []);

  const handleSecondExitViolation = useCallback(
    async ({ type, details }) => {
      if (sessionEndingRef.current || !participantToken || !activeLevel) return;
      sessionEndingRef.current = true;
      setTerminating(true);
      setConfirmOpen(false);

      const violationMeta = {
        participantId: participant?.participantId,
        fullName: participant?.fullName,
        level: activeLevel,
        violationType: type,
        reason:
          'Cheating detected: repeated exit from fullscreen mode, tab switching, or window minimisation.',
      };

      try {
        const res = await participantApi.terminateOnViolation(participantToken, {
          level: activeLevel,
          answers: buildAnswersArray(answersRef.current),
          violationType: type,
          details,
          reason: violationMeta.reason,
        });
        violationMeta.totalScoreSoFar = res?.data?.totalScoreSoFar;
        violationMeta.terminatedAt = res?.data?.terminatedAt;
      } catch {
        // Still end the local session and redirect cleanly even if network call fails
      } finally {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        clearParticipantSession();
        navigate('/participant', {
          replace: true,
          state: { cheatingTerminated: violationMeta },
        });
      }
    },
    [
      participantToken,
      activeLevel,
      participant?.participantId,
      participant?.fullName,
      buildAnswersArray,
      clearParticipantSession,
      navigate,
    ]
  );

  const proctoringActive = Boolean(
    participantToken &&
      activeLevel &&
      !loading &&
      !levelCompletedInfo &&
      !submitting &&
      !terminating &&
      eventStatus === 'active'
  );

  const {
    isFullscreen,
    enterFullscreen,
    warnings,
    dismissWarning,
    incidentCount,
    exitViolationCount,
  } = useProctoring({
    active: proctoringActive,
    token: participantToken,
    level: activeLevel || 1,
    initialExitViolations: participant?.exitViolationCount || 0,
    onSecondExitViolation: handleSecondExitViolation,
  });

  const loadLevel = useCallback(
    async (targetLevel) => {
      if (!participantToken) return;
      setLoading(true);
      setError('');
      autoSubmitTriggeredRef.current = false;

      try {
        // Ensure server marks level started & returns authoritative timing
        const startRes = await participantApi.startLevel(participantToken, targetLevel);
        setParticipant(startRes.data.participant);
        const timing = startRes.data.timing;
        setDurationSeconds(timing.durationSeconds);
        setRemainingSeconds(timing.remainingSeconds);

        const [qs, meData] = await Promise.all([
          participantApi.getLevelQuestions(participantToken, targetLevel),
          participantApi.me(participantToken),
        ]);

        setEventStatus(meData.event?.status || 'active');
        setQuestions(qs);
        setActiveLevel(targetLevel);
        setCurrentIndex(0);

        // Restore any server-saved draft answers for this level
        const existingSub = (meData.submissions || []).find(
          (s) => Number(s.level) === Number(targetLevel)
        );
        const initialMap = {};
        if (existingSub && Array.isArray(existingSub.answers)) {
          for (const item of existingSub.answers) {
            initialMap[item.questionId] = {
              selectedOption: item.selectedOption || '',
              selectedEvidence: item.selectedEvidence || [],
              evidenceText: item.evidenceText || '',
              promptText: item.promptText || '',
              agentDesign: item.agentDesign || {},
              identifiedWeaknesses: item.identifiedWeaknesses || '',
              optimisedPrompt: item.optimisedPrompt || '',
            };
          }
        }
        setAnswersMap(initialMap);
        answersRef.current = initialMap;
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [participantToken, setParticipant]
  );

  // Initial level bootstrap
  useEffect(() => {
    if (!participant || !participantToken) return;
    if (participant.terminatedForViolation) {
      clearParticipantSession();
      navigate('/participant', {
        replace: true,
        state: {
          cheatingTerminated: {
            participantId: participant.participantId,
            fullName: participant.fullName,
            level: participant.currentLevel,
            reason:
              participant.terminationReason ||
              'Cheating detected: repeated exit from fullscreen mode, tab switching, or window minimisation.',
            terminatedAt: participant.submittedAt,
          },
        },
      });
      return;
    }
    if (participant.status === 'submitted') {
      navigate('/participant/completed', { replace: true });
      return;
    }
    const done = participant.completedLevels || [];
    const nextLvl = !done.includes(1) ? 1 : !done.includes(2) ? 2 : 3;
    loadLevel(nextLvl);
  }, []);

  const saveDraftNow = useCallback(async () => {
    if (!participantToken || !activeLevel || levelCompletedInfo || eventStatus !== 'active') return;
    setSaveState('saving');
    try {
      const res = await participantApi.saveDraft(
        participantToken,
        activeLevel,
        buildAnswersArray(answersRef.current)
      );
      if (res?.data?.timing) {
        setRemainingSeconds(res.data.timing.remainingSeconds);
      }
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }, [participantToken, activeLevel, levelCompletedInfo, eventStatus, buildAnswersArray]);

  const handleFinalSubmit = useCallback(
    async (isAuto = false) => {
      if (!participantToken || !activeLevel || submitting) return;
      setSubmitting(true);
      setConfirmOpen(false);
      setError('');

      try {
        const res = await participantApi.submitLevel(
          participantToken,
          activeLevel,
          buildAnswersArray(answersRef.current),
          isAuto
        );
        await refreshParticipant();

        if (res.data.allCompleted) {
          sessionEndingRef.current = true;
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
          navigate('/participant/completed', { replace: true });
        } else {
          setLevelCompletedInfo({
            completedLevel: activeLevel,
            nextLevel: res.data.nextLevel,
            submittedAt: res.data.submittedAt,
            autoSubmitted: isAuto,
            answeredCount: questions.filter((q) =>
              isQuestionAnswered(q, answersRef.current[q.questionId])
            ).length,
            totalQuestions: questions.length,
          });
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
    },
    [participantToken, activeLevel, submitting, buildAnswersArray, refreshParticipant, navigate, questions]
  );

  // Local 1-second tick synchronized periodically with server clock
  useEffect(() => {
    if (remainingSeconds === null || levelCompletedInfo || loading || eventStatus !== 'active') return;

    if (remainingSeconds <= 0) {
      if (!autoSubmitTriggeredRef.current) {
        autoSubmitTriggeredRef.current = true;
        handleFinalSubmit(true);
      }
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingSeconds, levelCompletedInfo, loading, eventStatus, handleFinalSubmit]);

  // Periodic server sync (every 20s): auto-save draft + refresh event status & authoritative remaining timer
  useEffect(() => {
    if (!participantToken || !activeLevel || levelCompletedInfo || loading) return;

    const syncInterval = setInterval(async () => {
      try {
        const meData = await participantApi.me(participantToken);
        const newEventStatus = meData.event?.status || 'active';
        setEventStatus(newEventStatus);

        const lvlKey = `level${activeLevel}`;
        const serverTiming = meData.participant?.levelTimings?.[lvlKey];
        if (serverTiming) {
          setRemainingSeconds(serverTiming.remainingSeconds);
          setDurationSeconds(serverTiming.durationSeconds);
        }

        if (newEventStatus === 'active') {
          await participantApi.saveDraft(
            participantToken,
            activeLevel,
            buildAnswersArray(answersRef.current)
          );
          setSaveState('saved');
        } else if (newEventStatus === 'ended' && !autoSubmitTriggeredRef.current) {
          autoSubmitTriggeredRef.current = true;
          handleFinalSubmit(true);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 20000 + Math.floor(Math.random() * 5000));

    return () => clearInterval(syncInterval);
  }, [participantToken, activeLevel, levelCompletedInfo, loading, buildAnswersArray, handleFinalSubmit]);

  if (!participant || !participantToken) {
    return <Navigate to="/participant/register" replace />;
  }

  const currentQuestion = questions[currentIndex] || null;
  const currentAnswer = currentQuestion ? answersMap[currentQuestion.questionId] || {} : {};

  const answeredCount = useMemo(
    () => questions.filter((q) => isQuestionAnswered(q, answersMap[q.questionId])).length,
    [questions, answersMap]
  );

  const updateAnswer = (questionId, patch) => {
    setAnswersMap((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || {}),
        ...patch,
      },
    }));
    setSaveState('idle');
  };

  const toggleEvidence = (questionId, option) => {
    const existing = answersMap[questionId]?.selectedEvidence || [];
    const next = existing.includes(option)
      ? existing.filter((item) => item !== option)
      : [...existing, option];
    updateAnswer(questionId, { selectedEvidence: next });
  };

  const updateAgentField = (questionId, fieldKey, value) => {
    const existingDesign = answersMap[questionId]?.agentDesign || {};
    updateAnswer(questionId, {
      agentDesign: {
        ...existingDesign,
        [fieldKey]: value,
      },
    });
  };

  const navigateQuestion = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= questions.length) return;
    setCurrentIndex(nextIdx);
    setShowRubric(false);
    saveDraftNow();
  };

  const timerTone =
    remainingSeconds !== null && remainingSeconds <= 45
      ? 'crimson'
      : remainingSeconds !== null && remainingSeconds <= 120
        ? 'amber'
        : 'blue';

  // ---------------- LEVEL COMPLETION INTERSTITIAL SCREEN ----------------
  if (levelCompletedInfo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-12 text-slate-900">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
          className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10"
        >
          <div className="flex items-center gap-3 text-emerald-800">
            <CheckCircle2 className="h-6 w-6" />
            <span className="text-sm font-bold">
              Level {levelCompletedInfo.completedLevel} Submitted
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-slate-950">
            {LEVEL_META[levelCompletedInfo.completedLevel]?.name} Complete
          </h1>
          <p className="mt-2 text-base leading-relaxed text-slate-600">
            {levelCompletedInfo.autoSubmitted
              ? 'Time expired for this level and your saved responses were submitted automatically.'
              : 'Your answers have been locked and recorded by the competition server.'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-5 text-sm">
            <div>
              <p className="text-slate-500">Tasks Answered</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-950">
                {levelCompletedInfo.answeredCount} / {levelCompletedInfo.totalQuestions}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Recorded At</p>
              <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                {new Date(levelCompletedInfo.submittedAt).toLocaleTimeString()}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50/50 p-5">
            <p className="text-xs font-bold text-blue-900">Up Next</p>
            <p className="mt-1 text-lg font-bold text-slate-950">
              {LEVEL_META[levelCompletedInfo.nextLevel]?.name}
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {LEVEL_META[levelCompletedInfo.nextLevel]?.subtitle}
            </p>
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={async () => {
                const next = levelCompletedInfo.nextLevel;
                setLevelCompletedInfo(null);
                await enterFullscreen();
                await loadLevel(next);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-base font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98]"
            >
              <span>Proceed to Level {levelCompletedInfo.nextLevel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 select-none">
      {/* Top Competition Control Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-blue-950">
              {activeLevel ? LEVEL_META[activeLevel]?.name : 'AI OR HUMAN?'}
            </p>
            <p className="text-xs text-slate-600 tabular-nums">
              {participant.participantId} · {participant.fullName} · Answered {answeredCount}/
              {questions.length}
            </p>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Auto-save indicator */}
            <button
              type="button"
              onClick={saveDraftNow}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {saveState === 'saving'
                  ? 'Saving...'
                  : saveState === 'saved'
                    ? 'Progress Saved'
                    : 'Save Draft'}
              </span>
            </button>

            {/* Authoritative Countdown Timer */}
            <div
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-base font-bold tabular-nums ${
                timerTone === 'crimson'
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : timerTone === 'amber'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-blue-200 bg-blue-50 text-blue-900'
              }`}
              aria-live="polite"
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>{remainingSeconds !== null ? formatTimer(remainingSeconds) : '--:--'}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting || loading || eventStatus !== 'active'}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Submit Level {activeLevel}</span>
            </button>
          </div>
        </div>

        {/* Subtle Level Time & Progress Bar */}
        <AnimatedProgressBar
          value={questions.length > 0 ? answeredCount : 0}
          max={Math.max(1, questions.length)}
          tone={timerTone}
        />
      </header>

      {/* Fullscreen Enforcement Banner (shown only before first violation warning is issued) */}
      {!loading && !isFullscreen && eventStatus === 'active' && exitViolationCount === 0 && (
        <div className="border-b border-amber-300 bg-amber-50 px-5 py-3">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-amber-950">
            <div className="flex items-center gap-2.5">
              <Maximize2 className="h-4 w-4 shrink-0 text-amber-800" />
              <span>
                <strong>Fullscreen Required:</strong> Please remain in fullscreen mode during the
                active competition. Exiting fullscreen, switching tabs, or minimising will result in
                one warning followed by automatic session termination.
              </span>
            </div>
            <button
              type="button"
              onClick={enterFullscreen}
              className="whitespace-nowrap rounded-md bg-amber-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-900"
            >
              Re-enter Fullscreen
            </button>
          </div>
        </div>
      )}

      {/* Proctoring Warning Notifications (1-time warning on first exit/focus violation) */}
      <AnimatePresence>
        {warnings.length > 0 && (
          <div className="mx-auto mt-4 w-full max-w-6xl space-y-2 px-5">
            {warnings.slice(0, 2).map((w) => (
              <motion.div
                key={w.id}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{w.message}</span>
                </div>
                <div className="flex items-center gap-2">
                  {w.isFinalWarning && !isFullscreen && (
                    <button
                      type="button"
                      onClick={enterFullscreen}
                      className="whitespace-nowrap rounded-md bg-red-700 px-3 py-1 text-xs font-bold text-white hover:bg-red-800"
                    >
                      Re-enter Fullscreen
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => dismissWarning(w.id)}
                    aria-label="Dismiss warning"
                    className="text-red-700 hover:text-red-950"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-8 lg:flex-row">
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center py-24 text-slate-600">
            <Loader2 className="h-8 w-8 animate-spin text-blue-700" />
            <p className="mt-4 text-base">Loading competition session from server...</p>
          </div>
        ) : error && !currentQuestion ? (
          <div className="mx-auto my-12 max-w-xl rounded-xl border border-red-200 bg-white p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-red-700" />
            <h2 className="mt-3 text-xl font-bold text-slate-950">Unable to Load Level</h2>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate('/participant/instructions')}
              className="mt-6 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              Return to Instructions
            </button>
          </div>
        ) : (
          <>
            {/* Left Question Navigator Rail */}
            <aside className="w-full shrink-0 lg:w-64">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                  <span>{activeLevel === 3 ? 'Challenges' : 'Question Navigator'}</span>
                  <span className="tabular-nums">
                    {answeredCount}/{questions.length}
                  </span>
                </div>

                <div
                  className={`mt-4 grid gap-2 ${
                    activeLevel === 3 ? 'grid-cols-1' : 'grid-cols-5 lg:grid-cols-4'
                  }`}
                >
                  {questions.map((q, idx) => {
                    const done = isQuestionAnswered(q, answersMap[q.questionId]);
                    const isCurrent = idx === currentIndex;
                    return (
                      <button
                        key={q.questionId}
                        type="button"
                        onClick={() => navigateQuestion(idx)}
                        className={`rounded-lg border px-3 py-2 text-sm font-bold tabular-nums transition-colors ${
                          activeLevel === 3 ? 'text-left' : 'text-center'
                        } ${
                          isCurrent
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : done
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40'
                        }`}
                      >
                        {activeLevel === 3 ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              C{idx + 1}. {q.title.replace(/^Challenge \d+:\s*/i, '').split('—')[0]}
                            </span>
                            {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                          </div>
                        ) : (
                          idx + 1
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 space-y-1.5 border-t border-slate-200 pt-4 text-xs text-slate-600">
                  <p>
                    Duration:{' '}
                    <span className="font-bold tabular-nums">
                      {Math.round(durationSeconds / 60)} minutes
                    </span>
                  </p>
                  <p>
                    Proctoring notices:{' '}
                    <span className="font-bold tabular-nums">{incidentCount}</span>
                  </p>
                </div>
              </div>
            </aside>

            {/* Right Active Question / Challenge Canvas */}
            <section className="min-w-0 flex-1">
              {error && (
                <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {currentQuestion && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 text-sm text-slate-600">
                    <span className="font-bold text-blue-800 tabular-nums">
                      {activeLevel === 3
                        ? `Challenge ${currentIndex + 1} of ${questions.length}`
                        : `Question ${currentIndex + 1} of ${questions.length}`}
                    </span>
                    <span className="tabular-nums">
                      {currentQuestion.marks}{' '}
                      {Number(currentQuestion.marks) === 1 ? 'Mark' : 'Marks'}
                    </span>
                  </div>

                  <h1 className="mt-5 text-2xl font-bold text-slate-950">
                    {currentQuestion.title}
                  </h1>

                  {/* Passage / Scenario Display */}
                  <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/70 p-6 text-base leading-relaxed whitespace-pre-line text-slate-900">
                    {currentQuestion.content}
                  </div>

                  {/* Secondary Flawed Prompt for Challenge 3 */}
                  {currentQuestion.secondaryContent && (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/50 p-5 text-sm leading-relaxed whitespace-pre-line text-slate-900">
                      {currentQuestion.secondaryContent}
                    </div>
                  )}

                  {/* Constraints Checklist for Level 3 */}
                  {Array.isArray(currentQuestion.constraints) &&
                    currentQuestion.constraints.length > 0 && (
                      <div className="mt-5 rounded-lg border border-blue-200/80 bg-blue-50/40 p-4">
                        <p className="text-xs font-bold text-blue-900">Mandatory Constraints</p>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                          {currentQuestion.constraints.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {/* ---------------- LEVEL 1: DETECTOR OPTIONS ---------------- */}
                  {activeLevel === 1 && (
                    <div className="mt-7">
                      <p className="text-sm font-bold text-slate-800">
                        Classify this text excerpt:
                      </p>
                      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {(currentQuestion.options || ['AI', 'Human']).map((opt) => {
                          const selected = currentAnswer.selectedOption === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                updateAnswer(currentQuestion.questionId, { selectedOption: opt })
                              }
                              className={`flex items-center justify-between rounded-xl border p-5 text-left transition-all ${
                                selected
                                  ? 'border-blue-700 bg-blue-50 text-blue-950 ring-2 ring-blue-200'
                                  : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                              }`}
                            >
                              <div>
                                <p className="text-lg font-bold">{opt}</p>
                                <p className="mt-0.5 text-xs text-slate-600">
                                  {opt === 'AI'
                                    ? 'Generated by an artificial intelligence model'
                                    : 'Authored directly by a human writer'}
                                </p>
                              </div>
                              <div
                                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                  selected ? 'border-blue-700 bg-blue-700' : 'border-slate-300'
                                }`}
                              >
                                {selected && <div className="h-2 w-2 rounded-full bg-white" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* ---------------- LEVEL 2: ANALYST CLASSIFICATION + EVIDENCE ---------------- */}
                  {activeLevel === 2 && (
                    <div className="mt-7 space-y-7">
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          Step 1 · Select Classification ({currentQuestion.classificationMarks || 3}{' '}
                          Marks)
                        </p>
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {(currentQuestion.options || ['Human', 'AI', 'Hybrid']).map((opt) => {
                            const selected = currentAnswer.selectedOption === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  updateAnswer(currentQuestion.questionId, { selectedOption: opt })
                                }
                                className={`rounded-xl border px-4 py-4 text-center transition-all ${
                                  selected
                                    ? 'border-blue-700 bg-blue-50 font-bold text-blue-950 ring-2 ring-blue-200'
                                    : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'
                                }`}
                              >
                                <span className="text-base font-bold">{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {currentQuestion.requiresEvidence &&
                        Array.isArray(currentQuestion.evidenceOptions) &&
                        currentQuestion.evidenceOptions.length > 0 && (
                          <div>
                            <p className="text-sm font-bold text-slate-800">
                              Step 2 · {currentQuestion.evidencePrompt || 'Select supporting textual evidence:'}{' '}
                              ({currentQuestion.evidenceMarks || 2} Marks)
                            </p>
                            <div className="mt-3 space-y-2.5">
                              {currentQuestion.evidenceOptions.map((ev, idx) => {
                                const checked = (currentAnswer.selectedEvidence || []).includes(ev);
                                return (
                                  <label
                                    key={idx}
                                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-sm transition-colors ${
                                      checked
                                        ? 'border-blue-700 bg-blue-50/60 text-slate-950'
                                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        toggleEvidence(currentQuestion.questionId, ev)
                                      }
                                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                                    />
                                    <span>{ev}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                      <div>
                        <label
                          htmlFor="evidenceText"
                          className="block text-sm font-bold text-slate-800"
                        >
                          Optional Supporting Rationale{' '}
                          <span className="font-normal text-slate-500">(For reviewer notes)</span>
                        </label>
                        <textarea
                          id="evidenceText"
                          rows={2}
                          value={currentAnswer.evidenceText || ''}
                          onChange={(e) =>
                            updateAnswer(currentQuestion.questionId, {
                              evidenceText: e.target.value,
                            })
                          }
                          placeholder="Briefly note any additional textual cues you observed..."
                          className="mt-2 w-full select-text rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>
                  )}

                  {/* ---------------- LEVEL 3: PROMPT ARCHITECT CHALLENGES ---------------- */}
                  {activeLevel === 3 && (
                    <div className="mt-7 space-y-6">
                      {/* Expandable Rubric Reference */}
                      {Array.isArray(currentQuestion.rubric) && currentQuestion.rubric.length > 0 && (
                        <div className="rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setShowRubric((v) => !v)}
                            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-slate-800 hover:bg-slate-50"
                          >
                            <span>View Evaluation Rubric ({currentQuestion.marks} Marks)</span>
                            {showRubric ? (
                              <ChevronUp className="h-4 w-4 text-slate-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-500" />
                            )}
                          </button>
                          {showRubric && (
                            <div className="divide-y divide-slate-200 border-t border-slate-200 px-4 py-2 text-sm">
                              {currentQuestion.rubric.map((r) => (
                                <div key={r.id} className="flex items-start justify-between gap-4 py-2.5">
                                  <div>
                                    <p className="font-bold text-slate-900">{r.criterion}</p>
                                    <p className="text-xs text-slate-600">{r.description}</p>
                                  </div>
                                  <span className="shrink-0 font-bold tabular-nums text-blue-800">
                                    {r.maxMarks} pts
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Challenge 1: Prompt Builder */}
                      {currentQuestion.challengeType === 'prompt_builder' && (
                        <div>
                          <div className="flex items-center justify-between">
                            <label
                              htmlFor="promptBuilderInput"
                              className="text-sm font-bold text-slate-800"
                            >
                              Your Constructed Prompt
                            </label>
                            <span className="text-xs tabular-nums text-slate-500">
                              {(currentAnswer.promptText || '')
                                .trim()
                                .split(/\s+/)
                                .filter(Boolean).length}{' '}
                              words
                            </span>
                          </div>
                          <textarea
                            id="promptBuilderInput"
                            rows={12}
                            value={currentAnswer.promptText || ''}
                            onChange={(e) =>
                              updateAnswer(currentQuestion.questionId, {
                                promptText: e.target.value,
                              })
                            }
                            placeholder="Write your complete, structured prompt including role, input placeholders, analysis dimensions, Markdown schema, word limit, and fallback instructions..."
                            className="mt-2 w-full select-text rounded-lg border border-slate-300 px-4 py-3 text-base leading-relaxed text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                          />
                        </div>
                      )}

                      {/* Challenge 2: Agent Architect (10 Mandatory Explicit Fields) */}
                      {currentQuestion.challengeType === 'agent_architect' && (
                        <div className="space-y-5">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                            <p className="text-sm font-bold text-slate-900">
                              Complete All 10 Required Agent Specification Fields
                            </p>
                            <span className="text-xs font-bold tabular-nums text-blue-800">
                              {
                                AGENT_FIELDS.filter(
                                  (f) =>
                                    currentAnswer.agentDesign?.[f.key] &&
                                    String(currentAnswer.agentDesign[f.key]).trim().length > 0
                                ).length
                              }{' '}
                              / 10 Completed
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-5">
                            {AGENT_FIELDS.map((field) => (
                              <div key={field.key}>
                                <label
                                  htmlFor={`agent-${field.key}`}
                                  className="block text-sm font-bold text-slate-800"
                                >
                                  {field.label}
                                </label>
                                {field.rows === 1 ? (
                                  <input
                                    id={`agent-${field.key}`}
                                    type="text"
                                    value={currentAnswer.agentDesign?.[field.key] || ''}
                                    onChange={(e) =>
                                      updateAgentField(
                                        currentQuestion.questionId,
                                        field.key,
                                        e.target.value
                                      )
                                    }
                                    placeholder={field.placeholder}
                                    className="mt-1.5 w-full select-text rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                                  />
                                ) : (
                                  <textarea
                                    id={`agent-${field.key}`}
                                    rows={field.rows}
                                    value={currentAnswer.agentDesign?.[field.key] || ''}
                                    onChange={(e) =>
                                      updateAgentField(
                                        currentQuestion.questionId,
                                        field.key,
                                        e.target.value
                                      )
                                    }
                                    placeholder={field.placeholder}
                                    className="mt-1.5 w-full select-text rounded-lg border border-slate-300 px-4 py-2.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Challenge 3: Prompt Optimiser */}
                      {currentQuestion.challengeType === 'prompt_optimiser' && (
                        <div className="space-y-6">
                          <div>
                            <label
                              htmlFor="identifiedWeaknesses"
                              className="block text-sm font-bold text-slate-800"
                            >
                              Part A · Identified Weaknesses in Original Prompt
                            </label>
                            <textarea
                              id="identifiedWeaknesses"
                              rows={5}
                              value={currentAnswer.identifiedWeaknesses || ''}
                              onChange={(e) =>
                                updateAnswer(currentQuestion.questionId, {
                                  identifiedWeaknesses: e.target.value,
                                })
                              }
                              placeholder="List the specific operational, security, clarity, and constraint flaws present in the original prompt..."
                              className="mt-2 w-full select-text rounded-lg border border-slate-300 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="optimisedPrompt"
                              className="block text-sm font-bold text-slate-800"
                            >
                              Part B · Rewritten &amp; Optimised Prompt
                            </label>
                            <textarea
                              id="optimisedPrompt"
                              rows={10}
                              value={currentAnswer.optimisedPrompt || ''}
                              onChange={(e) =>
                                updateAnswer(currentQuestion.questionId, {
                                  optimisedPrompt: e.target.value,
                                })
                              }
                              placeholder="Write your clear, well-structured, constraint-safe production prompt..."
                              className="mt-2 w-full select-text rounded-lg border border-slate-300 px-4 py-3 text-base leading-relaxed text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bottom Previous / Next / Submit Controls */}
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => navigateQuestion(currentIndex - 1)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-3">
                      {currentIndex < questions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => navigateQuestion(currentIndex + 1)}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98]"
                        >
                          <span>Next</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmOpen(true)}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98]"
                        >
                          <Send className="h-4 w-4" />
                          <span>Review &amp; Submit Level {activeLevel}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Event Paused Blocking Overlay */}
      {eventStatus === 'paused' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-6">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
            <PauseCircle className="mx-auto h-10 w-10 text-amber-700" />
            <h2 className="mt-3 text-2xl font-bold text-slate-950">Competition Paused</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              An administrator has temporarily paused the competition. Your timer is frozen and your
              progress is safe. This screen will unlock automatically once resumed.
            </p>
          </div>
        </div>
      )}

      {/* Submission Confirmation Modal */}
      <AnimatedModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Confirm Level ${activeLevel} Submission`}
      >
        <div className="space-y-4 text-sm text-slate-700">
          <p>
            You have completed{' '}
            <strong className="tabular-nums text-slate-950">
              {answeredCount} of {questions.length}
            </strong>{' '}
            {activeLevel === 3 ? 'challenges' : 'questions'} in{' '}
            <strong>{activeLevel ? LEVEL_META[activeLevel]?.name : ''}</strong>.
          </p>

          {answeredCount < questions.length && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                You still have{' '}
                <strong className="tabular-nums">{questions.length - answeredCount}</strong>{' '}
                incomplete {activeLevel === 3 ? 'challenge(s)' : 'question(s)'}. Once submitted,
                Level {activeLevel} cannot be reopened.
              </span>
            </div>
          )}

          <p className="text-slate-600">
            Submitting locks your answers on the server and advances you to the next stage.
          </p>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-bold text-slate-700 hover:bg-slate-50"
            >
              Return to Questions
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleFinalSubmit(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Confirm &amp; Submit</span>
              )}
            </button>
          </div>
        </div>
      </AnimatedModal>
    </div>
  );
}
