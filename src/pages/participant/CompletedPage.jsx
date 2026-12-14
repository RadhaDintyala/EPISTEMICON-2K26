import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Award, CheckCircle2, Clock, FileCheck2 } from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { participantApi } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function CompletedPage() {
  const { participant, participantToken } = useAuth();
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    if (!participantToken) return;
    participantApi
      .getMySubmissions(participantToken)
      .then((data) => setSubmissions(data || []))
      .catch(() => {});
  }, [participantToken]);

  if (!participant || !participantToken) {
    return <Navigate to="/participant" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-16">
        <PageTransition className="mx-auto max-w-3xl px-6">
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="flex items-center gap-3 text-emerald-800">
              <CheckCircle2 className="h-7 w-7 shrink-0" />
              <span className="text-sm font-bold">Final Submission Recorded</span>
            </div>

            <h1 className="mt-3 text-3xl font-bold text-slate-950">
              Thank You for Competing in AI OR HUMAN?
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              All completed competition levels for <strong>{participant.fullName}</strong> have been
              securely submitted and timestamped on the competition server.
            </p>

            {/* Participant Receipt Metadata */}
            <div className="mt-7 grid grid-cols-1 gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-6 sm:grid-cols-3">
              <div>
                <p className="text-xs font-bold text-blue-900">Participant ID</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">
                  {participant.participantId}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-blue-900">Institution</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{participant.college}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-blue-900">Final Submission Time</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
                  {participant.submittedAt
                    ? new Date(participant.submittedAt).toLocaleString()
                    : 'Recorded'}
                </p>
              </div>
            </div>

            {/* Level Receipt Table */}
            <div className="mt-7">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                <FileCheck2 className="h-4 w-4 text-blue-700" />
                <span>Level Submission Summary</span>
              </h2>
              <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
                {[1, 2, 3].map((lvl) => {
                  const sub = submissions.find((s) => Number(s.level) === lvl);
                  const names = {
                    1: 'Level 1 — The Detector',
                    2: 'Level 2 — The Analyst',
                    3: 'Level 3 — The Prompt Architect',
                  };
                  return (
                    <div
                      key={lvl}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{names[lvl]}</p>
                        <p className="text-xs text-slate-600">
                          {lvl === 3
                            ? 'Evaluated manually against published challenge rubrics'
                            : 'Automatically evaluated against server answer keys'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-800">
                          {sub?.status === 'submitted' ? 'Submitted' : 'Recorded'}
                        </p>
                        {sub?.submittedAt && (
                          <p className="text-xs tabular-nums text-slate-500">
                            {new Date(sub.submittedAt).toLocaleTimeString()}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
              <p>
                Official scores and rankings remain confidential until Level 3 manual rubric
                evaluations are finalised and administrators publish the leaderboard.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <Link
                to="/participant"
                className="text-sm font-bold text-slate-600 hover:text-slate-900"
              >
                Return to Event Home
              </Link>
              <Link
                to="/participant/leaderboard"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-800"
              >
                <Award className="h-4 w-4" />
                <span>Check Published Standings</span>
              </Link>
            </div>
          </div>
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
