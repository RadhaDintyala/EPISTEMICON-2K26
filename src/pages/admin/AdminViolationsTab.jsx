import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { adminApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const VIOLATION_TYPES = [
  { id: '', label: 'All Incidents' },
  { id: 'tab_switch', label: 'Tab Switch' },
  { id: 'fullscreen_exit', label: 'Fullscreen Exit' },
  { id: 'copy_attempt', label: 'Copy Attempt' },
  { id: 'paste_attempt', label: 'Paste Attempt' },
  { id: 'cut_attempt', label: 'Cut Attempt' },
];

export function AdminViolationsTab() {
  const { adminToken } = useAuth();
  const [rows, setRows] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [participantFilter, setParticipantFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.listViolations(adminToken, {
        type: typeFilter || undefined,
        participantId: participantFilter.trim() || undefined,
      });
      setRows(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [adminToken, typeFilter, participantFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Proctoring Incidents</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browser-recorded tab switches, clipboard attempts, and fullscreen exits for human
            review. Participants are never automatically disqualified on a single incident.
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

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {VIOLATION_TYPES.map((t) => (
            <button
              key={t.id || 'all'}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                typeFilter === t.id
                  ? 'bg-white text-blue-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={participantFilter}
          onChange={(e) => setParticipantFilter(e.target.value)}
          placeholder="Filter by exact Participant ID..."
          className="w-64 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-700"
        />
      </div>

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
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No proctoring incidents match your filters.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-5 py-3 font-bold">Timestamp</th>
                <th className="px-5 py-3 font-bold">Participant</th>
                <th className="px-5 py-3 font-bold">Level</th>
                <th className="px-5 py-3 font-bold">Incident Type</th>
                <th className="px-5 py-3 font-bold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((v, idx) => (
                <tr key={v._id || idx} className="hover:bg-slate-50">
                  <td className="px-5 py-3 text-xs tabular-nums text-slate-600">
                    {new Date(v.timestamp).toLocaleString()}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-bold text-slate-950">{v.participantName}</p>
                    <p className="text-xs tabular-nums text-blue-800">{v.participantId}</p>
                  </td>
                  <td className="px-5 py-3 tabular-nums">Level {v.level}</td>
                  <td className="px-5 py-3 font-bold capitalize text-red-800">
                    {v.type.replace('_', ' ')}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-700">{v.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
