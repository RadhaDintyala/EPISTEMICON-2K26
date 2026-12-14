import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import { adminApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AdminOverviewTab({ onNavigateTab }) {
  const { adminToken } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.overview(adminToken);
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-6"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error}
      </div>
    );
  }

  const m = data?.metrics || {};
  const eventStatus = data?.event?.status || 'not_started';
  const statusLabelMap = {
    not_started: 'Scheduled (Not Started)',
    active: 'Active (Live)',
    paused: 'Paused',
    ended: 'Ended',
  };

  const kpis = [
    { label: 'Total Registrations', value: m.totalRegistrations ?? 0, sub: 'Unique verified entries' },
    { label: 'Participants Started', value: m.startedCount ?? 0, sub: 'Active or completed attempts' },
    { label: 'Participants Submitted', value: m.submittedCount ?? 0, sub: 'Completed all levels' },
    { label: 'Pending Evaluations', value: m.pendingEvaluations ?? 0, sub: 'Level 3 awaiting rubric grading' },
    { label: 'Completed Evaluations', value: m.completedEvaluations ?? 0, sub: 'Auto + manually scored' },
    { label: 'Competition Status', value: statusLabelMap[eventStatus] || eventStatus, sub: `Questions active: ${m.totalQuestions ?? 0}` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Competition Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time registration, participation, evaluation, and integrity summary.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <p className="text-xs font-bold text-slate-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-blue-950">{item.value}</p>
            <p className="mt-1.5 text-xs text-slate-600">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-950">Submissions by Level</h2>
          <p className="mt-1 text-xs text-slate-600">
            Submitted vs in-progress drafts across all three competition stages.
          </p>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.levelProgressChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="level" tick={{ fill: '#334155', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#334155', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="submitted" name="Submitted" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="inProgress" name="In Progress" fill="#93C5FD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-950">Proctoring Incidents by Type</h2>
          <p className="mt-1 text-xs text-slate-600">
            Total logged browser proctoring notices: <strong className="tabular-nums">{m.totalViolations ?? 0}</strong>
          </p>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.violationSummary || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="type" tick={{ fill: '#334155', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#334155', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Incidents" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Participants Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-950">Recent Registrations</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('participants')}
            className="text-sm font-bold text-blue-800 hover:text-blue-950"
          >
            View All Participants
          </button>
        </div>
        {(data?.recentParticipants || []).length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No participants have registered yet. Share <span className="font-mono">/participant</span> to begin onboarding.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-6 py-3 font-bold">Participant ID</th>
                  <th className="px-6 py-3 font-bold">Full Name</th>
                  <th className="px-6 py-3 font-bold">College</th>
                  <th className="px-6 py-3 font-bold">Status</th>
                  <th className="px-6 py-3 text-right font-bold">Levels Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.recentParticipants.map((p) => (
                  <tr key={p.participantId} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-bold tabular-nums text-blue-900">
                      {p.participantId}
                    </td>
                    <td className="px-6 py-3 font-bold text-slate-900">{p.fullName}</td>
                    <td className="px-6 py-3 text-slate-700">{p.college}</td>
                    <td className="px-6 py-3 capitalize text-slate-700">
                      {p.status.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums text-slate-700">
                      {(p.completedLevels || []).length} / 3
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
