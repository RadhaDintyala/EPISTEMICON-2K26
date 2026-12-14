import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, Eye, EyeOff, Loader2 } from 'lucide-react';
import { adminApi, eventApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AdminLeaderboardTab() {
  const { adminToken } = useAuth();
  const [data, setData] = useState({ published: false, entries: [] });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [toggling, setToggling] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getLeaderboard(adminToken);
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

  const handleTogglePublish = async () => {
    setToggling(true);
    setNotice('');
    setError('');
    try {
      const res = await eventApi.updateConfig(adminToken, {
        leaderboardPublished: !data.published,
      });
      setData((prev) => ({ ...prev, published: Boolean(res.data.leaderboardPublished) }));
      setNotice(
        res.data.leaderboardPublished
          ? 'Standings are now visible on the public participant leaderboard.'
          : 'Standings are now hidden and restricted to administrators.'
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setToggling(false);
    }
  };

  const handleExport = async (type) => {
    setExporting(type);
    setError('');
    try {
      await adminApi.downloadCsv(adminToken, type);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Leaderboard &amp; CSV Exports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Combined objective and manually evaluated rankings with consistent tie-breaking and
            spreadsheet-safe CSV exports.
          </p>
        </div>

        <button
          type="button"
          disabled={toggling}
          onClick={handleTogglePublish}
          className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-colors ${
            data.published
              ? 'border border-blue-700 bg-white text-blue-800 hover:bg-blue-50'
              : 'bg-blue-700 text-white hover:bg-blue-800'
          }`}
        >
          {data.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          <span>{data.published ? 'Unpublish Leaderboard' : 'Publish Leaderboard'}</span>
        </button>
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

      {/* CSV Export Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-950">Export Competition Data (CSV)</h2>
        <p className="mt-1 text-xs text-slate-600">
          Download structured CSV archives for archival, jury sign-off, and reporting.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {[
            { id: 'participants', label: 'Export Participants CSV' },
            { id: 'submissions', label: 'Export Submissions CSV' },
            { id: 'evaluations', label: 'Export Evaluations CSV' },
            { id: 'leaderboard', label: 'Export Leaderboard CSV' },
            { id: 'violations', label: 'Export Proctoring Logs CSV' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              disabled={exporting === btn.id}
              onClick={() => handleExport(btn.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition-colors hover:border-blue-400 hover:bg-blue-50/40 hover:text-blue-900 disabled:opacity-50"
            >
              {exporting === btn.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 text-blue-700" />
              )}
              <span>{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rankings Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
          </div>
        ) : data.entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No participants registered yet.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-5 py-3 font-bold">Rank</th>
                <th className="px-5 py-3 font-bold">Participant</th>
                <th className="px-5 py-3 font-bold">College</th>
                <th className="px-5 py-3 text-right font-bold">L1 (10)</th>
                <th className="px-5 py-3 text-right font-bold">L2 (30)</th>
                <th className="px-5 py-3 text-right font-bold">L3 (30)</th>
                <th className="px-5 py-3 text-right font-bold">Total (70)</th>
                <th className="px-5 py-3 text-right font-bold">Violations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.entries.map((row) => (
                <tr key={row.participantId} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-bold tabular-nums text-blue-900">#{row.rank}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-950">{row.fullName}</p>
                    <p className="text-xs tabular-nums text-slate-500">{row.participantId}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{row.college}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums">{row.level1Score}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums">{row.level2Score}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums">
                    {row.level3Score}
                    {!row.level3Evaluated && row.completedLevels.includes(3) ? ' *' : ''}
                  </td>
                  <td className="px-5 py-3.5 text-right text-base font-bold tabular-nums text-blue-950">
                    {row.totalScore}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                    {row.violationCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
