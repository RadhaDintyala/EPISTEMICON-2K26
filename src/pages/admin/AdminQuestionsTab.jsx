import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Loader2, Plus, Trash2 } from 'lucide-react';
import { AnimatedModal } from '../../components/MotionPrimitives.jsx';
import { adminApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const EMPTY_FORM = {
  questionId: '',
  level: 1,
  order: 1,
  title: '',
  challengeType: 'detector',
  content: '',
  secondaryContent: '',
  optionsText: 'AI\nHuman',
  correctAnswer: 'AI',
  requiresEvidence: false,
  evidencePrompt: '',
  evidenceOptionsText: '',
  correctEvidenceText: '',
  marks: 1,
  classificationMarks: 1,
  evidenceMarks: 0,
  constraintsText: '',
  rubric: [],
};

export function AdminQuestionsTab() {
  const { adminToken } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [levelFilter, setLevelFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = levelFilter !== 'all' ? { level: levelFilter } : {};
      const data = await adminApi.listQuestions(adminToken, params);
      setQuestions(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [adminToken, levelFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    const defaultLvl = levelFilter !== 'all' ? Number(levelFilter) : 1;
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      level: defaultLvl,
      order: questions.filter((q) => Number(q.level) === defaultLvl).length + 1,
      challengeType:
        defaultLvl === 1 ? 'detector' : defaultLvl === 2 ? 'analyst' : 'prompt_builder',
      optionsText:
        defaultLvl === 1 ? 'AI\nHuman' : defaultLvl === 2 ? 'Human\nAI\nHybrid' : '',
      correctAnswer: defaultLvl === 1 ? 'AI' : defaultLvl === 2 ? 'Human' : '',
      requiresEvidence: defaultLvl === 2,
      marks: defaultLvl === 1 ? 1 : defaultLvl === 2 ? 5 : 10,
      classificationMarks: defaultLvl === 2 ? 3 : defaultLvl === 1 ? 1 : 0,
      evidenceMarks: defaultLvl === 2 ? 2 : 0,
      rubric:
        defaultLvl === 3
          ? [
              { id: 'r1', criterion: 'Clarity & Completeness', description: '', maxMarks: 5 },
              { id: 'r2', criterion: 'Constraint Compliance', description: '', maxMarks: 5 },
            ]
          : [],
    });
    setModalOpen(true);
  };

  const openEdit = (q) => {
    setEditingId(q.questionId);
    setForm({
      questionId: q.questionId,
      level: Number(q.level),
      order: Number(q.order || 1),
      title: q.title || '',
      challengeType: q.challengeType || 'detector',
      content: q.content || '',
      secondaryContent: q.secondaryContent || '',
      optionsText: (q.options || []).join('\n'),
      correctAnswer: q.correctAnswer || '',
      requiresEvidence: Boolean(q.requiresEvidence),
      evidencePrompt: q.evidencePrompt || '',
      evidenceOptionsText: (q.evidenceOptions || []).join('\n'),
      correctEvidenceText: (q.correctEvidence || []).join('\n'),
      marks: Number(q.marks || 1),
      classificationMarks: Number(q.classificationMarks || 0),
      evidenceMarks: Number(q.evidenceMarks || 0),
      constraintsText: (q.constraints || []).join('\n'),
      rubric: Array.isArray(q.rubric) ? q.rubric : [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        questionId: form.questionId.trim() || undefined,
        level: Number(form.level),
        order: Number(form.order) || 1,
        title: form.title.trim(),
        challengeType: form.challengeType,
        content: form.content.trim(),
        secondaryContent: form.secondaryContent.trim(),
        options: form.optionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        correctAnswer: form.correctAnswer.trim(),
        requiresEvidence: Boolean(form.requiresEvidence),
        evidencePrompt: form.evidencePrompt.trim(),
        evidenceOptions: form.evidenceOptionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        correctEvidence: form.correctEvidenceText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        marks: Number(form.marks),
        classificationMarks: Number(form.classificationMarks),
        evidenceMarks: Number(form.evidenceMarks),
        constraints: form.constraintsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        rubric: form.rubric,
      };

      if (editingId) {
        await adminApi.updateQuestion(adminToken, editingId, payload);
      } else {
        await adminApi.createQuestion(adminToken, payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (questionId) => {
    try {
      await adminApi.deleteQuestion(adminToken, questionId);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const addRubricRow = () => {
    setForm((f) => ({
      ...f,
      rubric: [
        ...f.rubric,
        { id: `r-${Date.now()}`, criterion: '', description: '', maxMarks: 2 },
      ],
    }));
  };

  const updateRubricRow = (idx, patch) => {
    setForm((f) => ({
      ...f,
      rubric: f.rubric.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }));
  };

  const removeRubricRow = (idx) => {
    setForm((f) => ({
      ...f,
      rubric: f.rubric.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Questions &amp; Rubrics</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage competition items across Levels 1, 2, and 3. Answer keys remain strictly on the
            server.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          <span>Add Question</span>
        </button>
      </div>

      {/* Level Filter Tabs */}
      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
        {[
          { id: 'all', label: 'All Levels' },
          { id: '1', label: 'Level 1 · Detector' },
          { id: '2', label: 'Level 2 · Analyst' },
          { id: '3', label: 'Level 3 · Prompt Architect' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setLevelFilter(t.id)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
              levelFilter === t.id
                ? 'bg-white text-blue-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Questions List */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
          </div>
        ) : questions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No questions found for this level. Click &ldquo;Add Question&rdquo; to create one.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-5 py-3 font-bold">ID &amp; Level</th>
                <th className="px-5 py-3 font-bold">Title &amp; Preview</th>
                <th className="px-5 py-3 font-bold">Answer Key / Rubric</th>
                <th className="px-5 py-3 text-right font-bold">Marks</th>
                <th className="px-5 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {questions.map((q) => (
                <tr key={q.questionId} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 align-top">
                    <p className="font-bold tabular-nums text-blue-900">{q.questionId}</p>
                    <p className="text-xs text-slate-500">
                      Level {q.level} · #{q.order}
                    </p>
                  </td>
                  <td className="max-w-md px-5 py-3.5 align-top">
                    <p className="font-bold text-slate-950">{q.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">{q.content}</p>
                  </td>
                  <td className="px-5 py-3.5 align-top text-xs text-slate-700">
                    {Number(q.level) < 3 ? (
                      <>
                        <p>
                          Key: <strong className="text-emerald-800">{q.correctAnswer}</strong>
                        </p>
                        {q.requiresEvidence && (
                          <p className="mt-0.5 text-slate-500">
                            Evidence items: {(q.correctEvidence || []).length}
                          </p>
                        )}
                      </>
                    ) : (
                      <p>
                        Rubric criteria:{' '}
                        <strong className="tabular-nums">{(q.rubric || []).length}</strong>
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3.5 align-top text-right font-bold tabular-nums text-slate-950">
                    {q.marks}
                  </td>
                  <td className="px-5 py-3.5 align-top text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(q)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(q.questionId)}
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Question Modal */}
      <AnimatedModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit Question ${editingId}` : 'Create Competition Question'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Level</label>
              <select
                value={form.level}
                onChange={(e) => {
                  const lvl = Number(e.target.value);
                  setForm((f) => ({
                    ...f,
                    level: lvl,
                    challengeType:
                      lvl === 1 ? 'detector' : lvl === 2 ? 'analyst' : 'prompt_builder',
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-700"
              >
                <option value={1}>Level 1 · Detector</option>
                <option value={2}>Level 2 · Analyst</option>
                <option value={3}>Level 3 · Prompt Architect</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Type</label>
              <select
                value={form.challengeType}
                onChange={(e) => setForm((f) => ({ ...f, challengeType: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-700"
              >
                <option value="detector">Detector</option>
                <option value="analyst">Analyst</option>
                <option value="prompt_builder">Prompt Builder</option>
                <option value="agent_architect">Agent Architect (10 Fields)</option>
                <option value="prompt_optimiser">Prompt Optimiser</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">Marks</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={form.marks}
                  onChange={(e) => setForm((f) => ({ ...f, marks: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Order</label>
                <input
                  type="number"
                  min={1}
                  value={form.order}
                  onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums outline-none focus:border-blue-700"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Question / Scenario Content (Text Only)
            </label>
            <textarea
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-700"
            />
          </div>

          {Number(form.level) < 3 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Options (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.optionsText}
                  onChange={(e) => setForm((f) => ({ ...f, optionsText: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Correct Answer (Server-Only Key)
                </label>
                <input
                  type="text"
                  value={form.correctAnswer}
                  onChange={(e) => setForm((f) => ({ ...f, correctAnswer: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-700"
                />
              </div>
            </div>
          )}

          {Number(form.level) === 2 && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center gap-2 font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={form.requiresEvidence}
                  onChange={(e) => setForm((f) => ({ ...f, requiresEvidence: e.target.checked }))}
                />
                <span>Require Supporting Evidence Identification</span>
              </label>

              {form.requiresEvidence && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Classification Marks
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={form.classificationMarks}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, classificationMarks: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Evidence Marks
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={form.evidenceMarks}
                        onChange={(e) => setForm((f) => ({ ...f, evidenceMarks: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Evidence Options (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={form.evidenceOptionsText}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, evidenceOptionsText: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Correct Evidence Options (exact lines matching above)
                    </label>
                    <textarea
                      rows={2}
                      value={form.correctEvidenceText}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, correctEvidenceText: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {Number(form.level) === 3 && (
            <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Secondary Content (e.g., Flawed Prompt for Optimiser)
                </label>
                <textarea
                  rows={2}
                  value={form.secondaryContent}
                  onChange={(e) => setForm((f) => ({ ...f, secondaryContent: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Constraints (one per line)
                </label>
                <textarea
                  rows={2}
                  value={form.constraintsText}
                  onChange={(e) => setForm((f) => ({ ...f, constraintsText: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Evaluation Rubric</span>
                  <button
                    type="button"
                    onClick={addRubricRow}
                    className="text-xs font-bold text-blue-800 hover:underline"
                  >
                    + Add Criterion
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {form.rubric.map((r, idx) => (
                    <div
                      key={r.id || idx}
                      className="grid grid-cols-12 gap-2 rounded-md border border-slate-200 bg-white p-2.5"
                    >
                      <input
                        type="text"
                        placeholder="Criterion"
                        value={r.criterion}
                        onChange={(e) => updateRubricRow(idx, { criterion: e.target.value })}
                        className="col-span-4 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={r.description}
                        onChange={(e) => updateRubricRow(idx, { description: e.target.value })}
                        className="col-span-5 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={r.maxMarks}
                        onChange={(e) =>
                          updateRubricRow(idx, { maxMarks: Number(e.target.value) })
                        }
                        className="col-span-2 rounded border border-slate-300 px-2 py-1 text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => removeRubricRow(idx)}
                        className="col-span-1 text-xs font-bold text-red-700 hover:underline"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-5 py-2 font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Question'}
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
