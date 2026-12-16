import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { adminApi, eventApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AdminCompetitionTab() {
  const { adminToken } = useAuth();
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [durations, setDurations] = useState({ level1: 8, level2: 12, level3: 25 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ev, parts] = await Promise.all([
        eventApi.getStatus(),
        adminApi.listParticipants(adminToken),
      ]);
      setEvent(ev);
      setParticipants(parts);
      if (ev?.levelDurations) {
        setDurations({
          level1: Math.round(ev.levelDurations.level1 / 60),
          level2: Math.round(ev.levelDurations.level2 / 60),
          level3: Math.round(ev.levelDurations.level3 / 60),
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (action) => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await eventApi.control(adminToken, action);
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDurations = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await eventApi.updateConfig(adminToken, {
        levelDurations: {
          level1: Number(durations.level1) * 60,
          level2: Number(durations.level2) * 60,
          level3: Number(durations.level3) * 60,
        },
      });
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLeaderboard = async () => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await eventApi.updateConfig(adminToken, {
        leaderboardPublished: !event?.leaderboardPublished,
      });
      setNotice(
        res.data.leaderboardPublished
          ? 'Leaderboard is now published to participants.'
          : 'Leaderboard has been hidden from participants.'
      );
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !event) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-600">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Competition Control</h1>
        <p className="mt-1 text-sm text-slate-600">
          Control live event state, adjust server timing windows, and monitor participant progress.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Lifecycle Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="surface-card rounded-xl p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Current Event State
          </p>
          <p className="mt-1.5 flex items-center gap-2.5 text-2xl font-bold capitalize text-slate-950">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                event?.status === 'active'
                  ? 'bg-emerald-600 shadow-[0_0_0_3px_rgba(5,150,105,0.16)]'
                  : event?.status === 'paused'
                    ? 'bg-amber-500 shadow-[0_0_0_3px_rgba(245,158,11,0.18)]'
                    : event?.status === 'ended'
                      ? 'bg-red-600 shadow-[0_0_0_3px_rgba(220,38,38,0.16)]'
                      : 'bg-slate-400'
              }`}
              aria-hidden="true"
            />
            <span>{(event?.status || 'not_started').replace('_', ' ')}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Pausing immediately freezes all active participant server timers and locks the exam
            canvas until resumed.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy || event?.status === 'active'}
              onClick={() => handleAction('start')}
              className="btn-primary-clean inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white disabled:opacity-45"
            >
              <Play className="h-4 w-4" />
              <span>Start Event</span>
            </button>

            <button
              type="button"
              disabled={busy || event?.status !== 'active'}
              onClick={() => handleAction('pause')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
            >
              <Pause className="h-4 w-4 text-slate-500" />
              <span>Pause Event</span>
            </button>

            <button
              type="button"
              disabled={busy || event?.status !== 'paused'}
              onClick={() => handleAction('resume')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
            >
              <RotateCcw className="h-4 w-4 text-slate-500" />
              <span>Resume Event</span>
            </button>

            <button
              type="button"
              disabled={busy || event?.status === 'ended'}
              onClick={() => handleAction('end')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-45"
            >
              <Square className="h-4 w-4" />
              <span>End Event</span>
            </button>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">Public Leaderboard Visibility</p>
                <p className="text-xs text-slate-600">
                  Currently:{' '}
                  <strong>
                    {event?.leaderboardPublished
                      ? 'Published to Participants'
                      : 'Restricted to Administrators Only'}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleToggleLeaderboard}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                {event?.leaderboardPublished ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    <span>Unpublish Standings</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    <span>Publish Standings</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Timing Configuration */}
        <form
          onSubmit={handleSaveDurations}
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-lg font-bold text-slate-950">Server Level Durations (Minutes)</h2>
          <p className="mt-1 text-sm text-slate-600">
            Default total is 45 minutes (8 + 12 + 25). Adjustments apply authoritatively on the
            server clock.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="dur-l1" className="block text-xs font-bold text-slate-700">
                Level 1 (Minutes)
              </label>
              <input
                id="dur-l1"
                type="number"
                min={1}
                max={120}
                value={durations.level1}
                onChange={(e) => setDurations((d) => ({ ...d, level1: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base tabular-nums outline-none focus:border-blue-700"
              />
            </div>
            <div>
              <label htmlFor="dur-l2" className="block text-xs font-bold text-slate-700">
                Level 2 (Minutes)
              </label>
              <input
                id="dur-l2"
                type="number"
                min={1}
                max={120}
                value={durations.level2}
                onChange={(e) => setDurations((d) => ({ ...d, level2: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base tabular-nums outline-none focus:border-blue-700"
              />
            </div>
            <div>
              <label htmlFor="dur-l3" className="block text-xs font-bold text-slate-700">
                Level 3 (Minutes)
              </label>
              <input
                id="dur-l3"
                type="number"
                min={1}
                max={120}
                value={durations.level3}
                onChange={(e) => setDurations((d) => ({ ...d, level3: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base tabular-nums outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            <p className="text-sm text-slate-600 tabular-nums">
              Configured Total:{' '}
              <strong className="text-slate-950">
                {Number(durations.level1 || 0) +
                  Number(durations.level2 || 0) +
                  Number(durations.level3 || 0)}{' '}
                minutes
              </strong>
            </p>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Save Timing
            </button>
          </div>
        </form>
      </div>

      {/* Live Progress Monitor */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-950">Participant Progress Monitor</h2>
        </div>
        {participants.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No registered participants to monitor yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-bold">Participant</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold">Current Level</th>
                  <th className="px-5 py-3 font-bold">Completed</th>
                  <th className="px-5 py-3 text-right font-bold">Incidents</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {participants.map((p) => (
                  <tr key={p.participantId} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-bold text-slate-950">{p.fullName}</p>
                      <p className="text-xs tabular-nums text-slate-500">{p.participantId}</p>
                    </td>
                    <td className="px-5 py-3 capitalize text-slate-700">
                      {p.status.replace('_', ' ')}
                    </td>
                    <td className="px-5 py-3 tabular-nums text-slate-700">
                      Level {p.currentLevel}
                    </td>
                    <td className="px-5 py-3 tabular-nums text-slate-700">
                      {(p.completedLevels || []).length > 0
                        ? `Levels ${p.completedLevels.join(', ')}`
                        : 'None'}
                    </td>
                    <td className="px-5 py-3 text-right font-bold tabular-nums text-slate-800">
                      {p.violationCount}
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
