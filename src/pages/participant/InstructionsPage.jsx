import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Maximize2,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { eventApi, extractErrorMessage, participantApi } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function InstructionsPage() {
  const navigate = useNavigate();
  const { participant, participantToken, setParticipant } = useAuth();
  const [eventInfo, setEventInfo] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = () => {
      eventApi
        .getStatus()
        .then((data) => {
          if (active) setEventInfo(data);
        })
        .catch(() => {});
    };
    load();
    const interval = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const nextLevel = (() => {
    if (!participant) return 1;
    const done = participant.completedLevels || [];
    if (!done.includes(1)) return 1;
    if (!done.includes(2)) return 2;
    if (!done.includes(3)) return 3;
    return null;
  })();

  const handleLaunchCompetition = async () => {
    if (!participantToken || !nextLevel) return;
    setStarting(true);
    setError('');
    try {
      // Request fullscreen before starting the active competition interface
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen();
        } catch {
          // If the embedded browser blocks fullscreen API, CompetitionPage displays an explicit fullscreen enforcement prompt
        }
      }

      const res = await participantApi.startLevel(participantToken, nextLevel);
      setParticipant(res.data.participant);
      navigate('/participant/compete');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  const canStart =
    Boolean(participant && participantToken && nextLevel) &&
    eventInfo?.status === 'active' &&
    agreed;

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-14">
        <PageTransition className="mx-auto max-w-4xl px-6">
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
              <div>
                <p className="text-sm font-bold text-blue-800">Competition Briefing</p>
                <h1 className="mt-1 text-3xl font-bold text-slate-950">
                  Rules &amp; Examination Guidelines
                </h1>
              </div>
              {participant && (
                <div className="text-right text-sm">
                  <p className="font-bold text-slate-900">{participant.fullName}</p>
                  <p className="tabular-nums text-slate-600">{participant.participantId}</p>
                </div>
              )}
            </div>

            {/* Level Timing & Marks Table */}
            <div className="mt-8">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                <Clock className="h-4 w-4 text-blue-700" />
                <span>Level Breakdown (Total 45 Minutes · 70 Marks)</span>
              </h2>

              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-bold">Level</th>
                      <th className="px-4 py-3 font-bold">Format</th>
                      <th className="px-4 py-3 text-right font-bold">Duration</th>
                      <th className="px-4 py-3 text-right font-bold">Marks</th>
                      <th className="px-4 py-3 font-bold">Evaluation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="px-4 py-3 font-bold text-slate-900">Level 1 · The Detector</td>
                      <td className="px-4 py-3 text-slate-700">10 text snippets (AI / Human)</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {Math.round((eventInfo?.levelDurations?.level1 || 480) / 60)} min
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-slate-900">
                        10
                      </td>
                      <td className="px-4 py-3 text-slate-600">Automated</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-bold text-slate-900">Level 2 · The Analyst</td>
                      <td className="px-4 py-3 text-slate-700">
                        6 text cases (Human / AI / Hybrid + Evidence)
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {Math.round((eventInfo?.levelDurations?.level2 || 720) / 60)} min
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-slate-900">
                        30
                      </td>
                      <td className="px-4 py-3 text-slate-600">Automated rules</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        Level 3 · The Prompt Architect
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        Prompt Builder, 10-field Agent Architect, Prompt Optimiser
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {Math.round((eventInfo?.levelDurations?.level3 || 1500) / 60)} min
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-slate-900">
                        30
                      </td>
                      <td className="px-4 py-3 text-slate-600">Manual rubric</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Proctoring & Fair Play Rules */}
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-5">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-950">
                  <ShieldCheck className="h-4 w-4 text-blue-700" />
                  <span>Browser Proctoring Notice</span>
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700">
                  <li>
                    <strong>Fullscreen Mode:</strong> Required prior to launching an active level.
                    Exiting fullscreen displays a warning and logs an incident.
                  </li>
                  <li>
                    <strong>Tab-Switch Monitoring:</strong> Switching browser tabs or minimising the
                    window is recorded with a timestamp via the Page Visibility API.
                  </li>
                  <li>
                    <strong>Clipboard Restrictions:</strong> Copy, cut, and paste actions are
                    blocked within the competition interface and logged.
                  </li>
                  <li>
                    <strong>Fair Review:</strong> Browser monitoring aids integrity review and does
                    not automatically disqualify you on a single incident; administrators review all
                    logs in context.
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-slate-200 p-5">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-950">
                  <CheckCircle2 className="h-4 w-4 text-blue-700" />
                  <span>Submission &amp; Timing Protocol</span>
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700">
                  <li>
                    <strong>Server Authority:</strong> All timers, deadlines, and marks are
                    enforced strictly by the server.
                  </li>
                  <li>
                    <strong>Auto-Save Protection:</strong> Draft responses save automatically so
                    accidental refreshes or session restoration preserve your progress.
                  </li>
                  <li>
                    <strong>Sequential Locking:</strong> Once a level is submitted, answers for that
                    level are locked and cannot be re-submitted.
                  </li>
                  <li>
                    <strong>Auto-Submit on Expiry:</strong> If a level&apos;s countdown reaches zero,
                    your saved answers submit automatically.
                  </li>
                </ul>
              </div>
            </div>

            {/* Live Event Status Notice */}
            {eventInfo && eventInfo.status !== 'active' && (
              <div className="mt-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <strong className="block">
                    {eventInfo.status === 'not_started'
                      ? 'Competition Has Not Started Yet'
                      : eventInfo.status === 'paused'
                        ? 'Competition Is Currently Paused'
                        : 'Competition Has Concluded'}
                  </strong>
                  <span>
                    {eventInfo.status === 'ended'
                      ? 'Submissions are closed. You may view published standings once released by the administrators.'
                      : 'Please remain on this page; it checks automatically for administrator updates.'}
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Action Area */}
            <div className="mt-8 border-t border-slate-200 pt-6">
              {!participant ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">
                    Register or restore your session to start the competition.
                  </p>
                  <div className="flex items-center gap-4">
                    <Link
                      to="/participant/restore"
                      className="text-sm font-bold text-blue-800 underline underline-offset-4"
                    >
                      Restore Session
                    </Link>
                    <Link
                      to="/participant/register"
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                    >
                      <span>Register Now</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ) : nextLevel === null ? (
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-emerald-800">
                    You have completed and submitted all three levels.
                  </p>
                  <Link
                    to="/participant/completed"
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    <span>View Final Confirmation</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-5">
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    <span className="text-sm text-slate-700">
                      I understand the competition rules, server-controlled timing, and browser
                      proctoring policies (fullscreen mode, tab-switch logging, and clipboard
                      restrictions), and I am ready to enter Level {nextLevel}.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <span className="flex items-center gap-2 text-xs text-slate-600">
                      <Maximize2 className="h-3.5 w-3.5 text-blue-700" />
                      <span>Clicking launch requests Fullscreen mode automatically.</span>
                    </span>
                    <button
                      type="button"
                      disabled={!canStart || starting}
                      onClick={handleLaunchCompetition}
                      className="inline-flex items-center gap-2.5 rounded-lg bg-blue-700 px-7 py-3 text-base font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {starting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Launching Level {nextLevel}...</span>
                        </>
                      ) : (
                        <>
                          <span>Enter Fullscreen &amp; Start Level {nextLevel}</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
