import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Loader2, Search } from 'lucide-react';
import { AnimatedModal } from '../../components/MotionPrimitives.jsx';
import { adminApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const STATUS_FILTERS = [
  { id: '', label: 'All' },
  { id: 'registered', label: 'Registered' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'submitted', label: 'Submitted' },
];

export function AdminParticipantsTab() {
  const { adminToken } = useAuth();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listParticipants(adminToken, {
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setRows(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [adminToken, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [load]);

  const openDetail = async (participantId) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const data = await adminApi.getParticipantDetail(adminToken, participantId);
      setDetailData(data);
    } catch (err) {
      setError(extractErrorMessage(err));
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Participant Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search registrants by name, email, mobile, or Participant ID and inspect individual
          submissions and proctoring logs.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, mobile, college, or ID..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id || 'all'}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === f.id
                  ? 'bg-white text-blue-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Participant Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No participants match your current search or filter criteria.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-5 py-3 font-bold">Participant</th>
                <th className="px-5 py-3 font-bold">Contact &amp; College</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 text-right font-bold">Score</th>
                <th className="px-5 py-3 text-right font-bold">Violations</th>
                <th className="px-5 py-3 text-right font-bold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((p) => (
                <tr key={p.participantId} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-950">{p.fullName}</p>
                    <p className="text-xs tabular-nums text-blue-800">{p.participantId}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-slate-800">{p.college}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {p.email} · {p.mobile}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 capitalize text-slate-700">
                    <span>{p.status.replace('_', ' ')}</span>
                    {p.terminatedForViolation && (
                      <span className="ml-2 inline-block rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold normal-case text-red-800">
                        Terminated
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold tabular-nums text-slate-950">
                    {p.totalScore} / 70
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                    {p.violationCount}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(p.participantId)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-blue-700 px-3 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Participant Detail Modal */}
      <AnimatedModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={
          detailData?.participant
            ? `${detailData.participant.fullName} (${detailData.participant.participantId})`
            : 'Participant Details'
        }
        maxWidth="max-w-3xl"
      >
        {detailLoading || !detailData ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
          </div>
        ) : (
          <div className="space-y-6 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-bold text-slate-900">{detailData.participant.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Mobile</p>
                <p className="font-bold tabular-nums text-slate-900">
                  {detailData.participant.mobile}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">College</p>
                <p className="font-bold text-slate-900">{detailData.participant.college}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="font-bold capitalize text-slate-900">
                  {detailData.participant.status.replace('_', ' ')} · Completed:{' '}
                  {(detailData.participant.completedLevels || []).join(', ') || 'None'}
                </p>
              </div>
            </div>

            {/* Submissions Breakdown */}
            <div>
              <h4 className="font-bold text-slate-950">Submissions &amp; Scores</h4>
              {detailData.submissions.length === 0 ? (
                <p className="mt-2 text-slate-600">No submissions recorded yet.</p>
              ) : (
                <div className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200">
                  {detailData.submissions.map((s) => (
                    <div
                      key={`${s.participantId}-${s.level}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                    >
                      <div>
                        <p className="font-bold text-slate-900">Level {s.level}</p>
                        <p className="text-xs text-slate-600 capitalize">
                          {s.status} · {s.evaluationStatus.replace('_', ' ')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold tabular-nums text-blue-900">
                          {s.totalScore} / {s.maxScore || (s.level === 1 ? 10 : 30)}
                        </p>
                        {s.submittedAt && (
                          <p className="text-xs tabular-nums text-slate-500">
                            {new Date(s.submittedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Proctoring Incidents */}
            <div>
              <h4 className="font-bold text-slate-950">
                Proctoring Incidents ({detailData.violations.length})
              </h4>
              {detailData.violations.length === 0 ? (
                <p className="mt-2 text-slate-600">No proctoring notices logged.</p>
              ) : (
                <div className="mt-2 max-h-48 overflow-y-auto divide-y divide-slate-200 rounded-lg border border-slate-200">
                  {detailData.violations.map((v, idx) => (
                    <div
                      key={v._id || idx}
                      className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold capitalize text-red-800">
                          {v.type.replace('_', ' ')} · Level {v.level}
                        </p>
                        <p className="text-slate-600">{v.details}</p>
                      </div>
                      <span className="shrink-0 tabular-nums text-slate-500">
                        {new Date(v.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AnimatedModal>
    </div>
  );
}
