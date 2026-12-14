import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Loader2, Save } from 'lucide-react';
import { AnimatedModal } from '../../components/MotionPrimitives.jsx';
import { adminApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const AGENT_LABELS = [
  ['role', '1. AI Agent Role'],
  ['scenario', '2. Scenario'],
  ['objective', '3. Objective'],
  ['instructions', '4. Instructions'],
  ['constraints', '5. Constraints'],
  ['tools', '6. Tools'],
  ['workflow', '7. Workflow'],
  ['modelName', '8. Model Name'],
  ['temperature', '9. Temperature Setting'],
  ['justification', '10. Justification for Model & Temperature'],
];

export function AdminEvaluationsTab() {
  const { adminToken } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [viewMode, setViewMode] = useState('pending_l3'); // pending_l3 | completed_l3 | objective
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [gradingSub, setGradingSub] = useState(null);
  const [rubricDraft, setRubricDraft] = useState({});
  const [savingEval, setSavingEval] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subs, qs] = await Promise.all([
        adminApi.listSubmissions(adminToken, { status: 'submitted' }),
        adminApi.listQuestions(adminToken),
      ]);
      setSubmissions(subs);
      setQuestions(qs);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    load();
  }, [load]);

  const l3Questions = questions.filter((q) => Number(q.level) === 3);

  const openGradingModal = (sub) => {
    setGradingSub(sub);
    setNotice('');
    const initial = {};
    for (const q of l3Questions) {
      const existingEval = (sub.questionEvaluations || []).find(
        (qe) => qe.questionId === q.questionId
      );
      const scores = {};
      for (const r of q.rubric || []) {
        const foundR = (existingEval?.rubricScores || []).find((rs) => rs.criterionId === r.id);
        scores[r.id] = foundR ? Number(foundR.score) : 0;
      }
      initial[q.questionId] = {
        rubricScores: scores,
        feedback: existingEval?.feedback || '',
      };
    }
    setRubricDraft(initial);
  };

  const updateCriterionScore = (questionId, criterionId, maxMarks, val) => {
    const num = Math.min(Number(maxMarks), Math.max(0, Number(val) || 0));
    setRubricDraft((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || { rubricScores: {}, feedback: '' }),
        rubricScores: {
          ...(prev[questionId]?.rubricScores || {}),
          [criterionId]: num,
        },
      },
    }));
  };

  const updateFeedback = (questionId, text) => {
    setRubricDraft((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] || { rubricScores: {}, feedback: '' }),
        feedback: text,
      },
    }));
  };

  const computeGrandTotal = () => {
    let total = 0;
    for (const q of l3Questions) {
      const draft = rubricDraft[q.questionId];
      if (!draft) continue;
      for (const r of q.rubric || []) {
        total += Number(draft.rubricScores?.[r.id] || 0);
      }
    }
    return Number(total.toFixed(2));
  };

  const handleSaveEvaluation = async () => {
    if (!gradingSub) return;
    setSavingEval(true);
    setError('');
    try {
      const questionEvaluations = l3Questions.map((q) => {
        const draft = rubricDraft[q.questionId] || { rubricScores: {}, feedback: '' };
        return {
          questionId: q.questionId,
          rubricScores: (q.rubric || []).map((r) => ({
            criterionId: r.id,
            score: Number(draft.rubricScores?.[r.id] || 0),
          })),
          feedback: draft.feedback || '',
        };
      });

      await adminApi.evaluateSubmission(
        adminToken,
        gradingSub.participantId,
        3,
        questionEvaluations
      );
      setGradingSub(null);
      setNotice(`Saved Level 3 rubric evaluation for ${gradingSub.participantName}.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingEval(false);
    }
  };

  const filteredSubs = submissions.filter((s) => {
    if (viewMode === 'pending_l3') {
      return Number(s.level) === 3 && s.evaluationStatus === 'pending';
    }
    if (viewMode === 'completed_l3') {
      return Number(s.level) === 3 && s.evaluationStatus === 'manually_evaluated';
    }
    return Number(s.level) === 1 || Number(s.level) === 2;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Evaluation Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review automatically scored Level 1 &amp; 2 submissions and perform rubric-based manual
          grading for Level 3 challenges.
        </p>
      </div>

      {/* Filter Switcher */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {[
          {
            id: 'pending_l3',
            label: `Pending Level 3 (${
              submissions.filter((s) => Number(s.level) === 3 && s.evaluationStatus === 'pending')
                .length
            })`,
          },
          {
            id: 'completed_l3',
            label: `Evaluated Level 3 (${
              submissions.filter(
                (s) => Number(s.level) === 3 && s.evaluationStatus === 'manually_evaluated'
              ).length
            })`,
          },
          {
            id: 'objective',
            label: `Auto-Evaluated Levels 1 & 2 (${
              submissions.filter((s) => Number(s.level) < 3).length
            })`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
              viewMode === tab.id
                ? 'bg-white text-blue-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
          </div>
        ) : filteredSubs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No submissions in this queue yet.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-5 py-3 font-bold">Participant</th>
                <th className="px-5 py-3 font-bold">Level</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 text-right font-bold">Score</th>
                <th className="px-5 py-3 font-bold">Submitted</th>
                <th className="px-5 py-3 text-right font-bold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSubs.map((s) => (
                <tr key={`${s.participantId}-${s.level}`} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-950">{s.participantName}</p>
                    <p className="text-xs tabular-nums text-blue-800">{s.participantId}</p>
                  </td>
                  <td className="px-5 py-3.5 font-bold">Level {s.level}</td>
                  <td className="px-5 py-3.5 capitalize text-slate-700">
                    {s.evaluationStatus.replace('_', ' ')}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold tabular-nums text-slate-950">
                    {s.totalScore} / {s.maxScore || (Number(s.level) === 1 ? 10 : 30)}
                  </td>
                  <td className="px-5 py-3.5 text-xs tabular-nums text-slate-600">
                    {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {Number(s.level) === 3 ? (
                      <button
                        type="button"
                        onClick={() => openGradingModal(s)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        <span>
                          {s.evaluationStatus === 'manually_evaluated' ? 'Edit Grade' : 'Evaluate'}
                        </span>
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Auto-scored</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Level 3 Rubric Grading Modal */}
      <AnimatedModal
        open={Boolean(gradingSub)}
        onClose={() => setGradingSub(null)}
        title={
          gradingSub
            ? `Level 3 Evaluation — ${gradingSub.participantName} (${gradingSub.participantId})`
            : 'Evaluate Level 3'
        }
        maxWidth="max-w-5xl"
      >
        {gradingSub && (
          <div className="space-y-8 text-sm">
            {l3Questions.map((q, idx) => {
              const ans = (gradingSub.answers || []).find((a) => a.questionId === q.questionId);
              const draft = rubricDraft[q.questionId] || { rubricScores: {}, feedback: '' };
              const qSubtotal = (q.rubric || []).reduce(
                (acc, r) => acc + Number(draft.rubricScores?.[r.id] || 0),
                0
              );

              return (
                <div
                  key={q.questionId}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <h4 className="text-base font-bold text-slate-950">
                      {idx + 1}. {q.title}
                    </h4>
                    <span className="font-bold tabular-nums text-blue-900">
                      Assigned: {Number(qSubtotal.toFixed(2))} / {q.marks} Marks
                    </span>
                  </div>

                  {/* Participant Answer Display */}
                  <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
                    <p className="text-xs font-bold text-blue-800">Participant Submission</p>
                    {!ans ? (
                      <p className="mt-2 italic text-slate-500">No response submitted.</p>
                    ) : q.challengeType === 'prompt_builder' ? (
                      <pre className="mt-2 whitespace-pre-wrap font-serif text-sm leading-relaxed text-slate-900">
                        {ans.promptText || '(Empty response)'}
                      </pre>
                    ) : q.challengeType === 'agent_architect' ? (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {AGENT_LABELS.map(([key, label]) => (
                          <div
                            key={key}
                            className="rounded-md border border-slate-200 bg-slate-50/70 p-3"
                          >
                            <p className="text-xs font-bold text-slate-700">{label}</p>
                            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-900">
                              {ans.agentDesign?.[key] || '(Not provided)'}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-3 space-y-3">
                        <div>
                          <p className="text-xs font-bold text-slate-700">Identified Weaknesses</p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
                            {ans.identifiedWeaknesses || '(Not provided)'}
                          </p>
                        </div>
                        <div className="border-t border-slate-200 pt-3">
                          <p className="text-xs font-bold text-slate-700">Optimised Prompt</p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
                            {ans.optimisedPrompt || '(Not provided)'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Rubric Inputs */}
                  <div className="mt-4 space-y-2.5">
                    {(q.rubric || []).map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900">{r.criterion}</p>
                          <p className="text-xs text-slate-600">{r.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={r.maxMarks}
                            value={draft.rubricScores?.[r.id] ?? 0}
                            onChange={(e) =>
                              updateCriterionScore(q.questionId, r.id, r.maxMarks, e.target.value)
                            }
                            className="w-20 rounded-md border border-slate-300 px-2.5 py-1.5 text-right text-sm font-bold tabular-nums outline-none focus:border-blue-700"
                          />
                          <span className="w-12 text-xs tabular-nums text-slate-500">
                            / {r.maxMarks}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3">
                    <label className="block text-xs font-bold text-slate-700">
                      Reviewer Feedback (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.feedback || ''}
                      onChange={(e) => updateFeedback(q.questionId, e.target.value)}
                      placeholder="Concise rubric justification..."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-700"
                    />
                  </div>
                </div>
              );
            })}

            <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-white pt-4">
              <p className="text-base font-bold tabular-nums text-blue-950">
                Level 3 Total: {computeGrandTotal()} / 30 Marks
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGradingSub(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEval}
                  onClick={handleSaveEvaluation}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingEval ? 'Saving...' : 'Save Evaluation'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatedModal>
    </div>
  );
}
