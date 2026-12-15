import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, KeyRound, Loader2 } from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function RestoreSessionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { restoreParticipantSession, clearParticipantSession } = useAuth();

  const [participantId, setParticipantId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const routeAfterRestore = (data) => {
    const p = data?.participant;
    if (!p) {
      navigate('/participant/instructions', { replace: true });
      return;
    }
    if (p.terminatedForViolation) {
      clearParticipantSession();
      navigate('/participant', {
        replace: true,
        state: {
          cheatingTerminated: {
            participantId: p.participantId,
            fullName: p.fullName,
            level: p.currentLevel,
            reason:
              p.terminationReason ||
              'Cheating detected: repeated exit from fullscreen mode, tab switching, or window minimisation.',
            terminatedAt: p.submittedAt,
          },
        },
      });
      return;
    }
    if (p.status === 'submitted') {
      navigate('/participant/completed', { replace: true });
    } else if (p.status === 'in_progress') {
      navigate('/participant/compete', { replace: true });
    } else {
      navigate('/participant/instructions', { replace: true });
    }
  };

  // Support secure session links (?token=...) and immediately strip token from URL history
  useEffect(() => {
    const urlToken = searchParams.get('token');
    if (!urlToken) return;

    window.history.replaceState({}, document.title, '/participant/restore');
    setLoading(true);
    setError('');
    restoreParticipantSession(urlToken)
      .then((data) => routeAfterRestore(data))
      .catch((err) => {
        setError(extractErrorMessage(err));
        setLoading(false);
      });
  }, [searchParams, restoreParticipantSession]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accessToken.trim()) {
      setError('Please enter your Session Access Key.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await restoreParticipantSession(accessToken.trim(), participantId.trim());
      routeAfterRestore(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-16">
        <PageTransition className="mx-auto max-w-xl px-6">
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-2.5 text-blue-800">
              <KeyRound className="h-5 w-5" />
              <span className="text-sm font-bold">Secure Session Restoration</span>
            </div>

            <h1 className="mt-2 text-3xl font-bold text-slate-950">Restore Your Session</h1>
            <p className="mt-2 text-base leading-relaxed text-slate-600">
              Enter the Session Access Key issued at registration. Your saved answers and
              server-synchronized timer will be restored automatically.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="accessToken" className="block text-sm font-bold text-slate-800">
                  Session Access Key
                </label>
                <input
                  id="accessToken"
                  type="text"
                  value={accessToken}
                  onChange={(e) => {
                    setAccessToken(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Paste your secure access key"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-4 py-2.5 font-mono text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="participantId" className="block text-sm font-bold text-slate-800">
                  Participant ID <span className="font-normal text-slate-500">(Optional check)</span>
                </label>
                <input
                  id="participantId"
                  type="text"
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  placeholder="e.g., AOH-2026-4F9A1C"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-base tabular-nums text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-base font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Session Key...</span>
                  </>
                ) : (
                  <>
                    <span>Restore Competition Session</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
              Haven&apos;t registered yet?{' '}
              <Link
                to="/participant/register"
                className="font-bold text-blue-800 underline decoration-blue-300 underline-offset-4 hover:text-blue-950"
              >
                Register as a new participant
              </Link>
            </div>
          </div>
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
