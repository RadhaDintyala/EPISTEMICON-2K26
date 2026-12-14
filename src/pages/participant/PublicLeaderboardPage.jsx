import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Loader2, Lock } from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { eventApi } from '../../services/api.js';

export function PublicLeaderboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ published: false, entries: [] });

  useEffect(() => {
    eventApi
      .getPublicLeaderboard()
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-14">
        <PageTransition className="mx-auto max-w-5xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-blue-800">Official Results</p>
              <h1 className="mt-1 text-3xl font-bold text-slate-950">Competition Standings</h1>
            </div>
            <p className="text-sm text-slate-600">
              AI OR HUMAN? · Total Possible Score: <span className="font-bold tabular-nums">70</span>
            </p>
          </div>

          {loading ? (
            <div className="mt-12 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-slate-600">
              <Loader2 className="h-7 w-7 animate-spin text-blue-700" />
              <p className="mt-3 text-sm">Loading standings...</p>
            </div>
          ) : !data.published ? (
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <Lock className="mx-auto h-9 w-9 text-blue-800" />
              <h2 className="mt-4 text-2xl font-bold text-slate-950">
                Standings Pending Publication
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-base leading-relaxed text-slate-600">
                The competition leaderboard remains restricted to administrators until all Level 3
                rubric evaluations are complete and results are officially published.
              </p>
              <div className="mt-7">
                <Link
                  to="/participant"
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-700 px-5 py-2.5 text-sm font-bold text-blue-800 hover:bg-blue-50"
                >
                  Return to Event Overview
                </Link>
              </div>
            </div>
          ) : data.entries.length === 0 ? (
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center">
              <Award className="mx-auto h-8 w-8 text-blue-700" />
              <p className="mt-3 text-base text-slate-700">
                No evaluated submissions are available on the leaderboard yet.
              </p>
            </div>
          ) : (
            <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Rank</th>
                    <th className="px-5 py-3.5 font-bold">Participant</th>
                    <th className="px-5 py-3.5 font-bold">Institution</th>
                    <th className="px-5 py-3.5 text-right font-bold">Level 1</th>
                    <th className="px-5 py-3.5 text-right font-bold">Level 2</th>
                    <th className="px-5 py-3.5 text-right font-bold">Level 3</th>
                    <th className="px-5 py-3.5 text-right font-bold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.entries.map((entry) => (
                    <tr key={entry.participantId} className="hover:bg-blue-50/30">
                      <td className="px-5 py-3.5 font-bold tabular-nums text-blue-900">
                        #{entry.rank}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-950">{entry.fullName}</p>
                        <p className="text-xs tabular-nums text-slate-500">
                          {entry.participantId}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{entry.college}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                        {entry.level1Score}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                        {entry.level2Score}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                        {entry.level3Score}
                      </td>
                      <td className="px-5 py-3.5 text-right text-base font-bold tabular-nums text-blue-950">
                        {entry.totalScore} / {entry.maxScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
