import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Copy, KeyRound, Link2, ShieldAlert } from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function ConfirmationPage() {
  const navigate = useNavigate();
  const { participant, participantToken, freshRegistration } = useAuth();
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  if (!participant || !participantToken) {
    return <Navigate to="/participant/register" replace />;
  }

  const displayToken = freshRegistration?.accessToken || participantToken;
  const restoreUrl = `${window.location.origin}/participant/restore?token=${encodeURIComponent(
    displayToken
  )}`;

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2500);
    } catch {
      setter(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-14">
        <PageTransition className="mx-auto max-w-3xl px-6">
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="flex items-center gap-3 text-emerald-800">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <span className="text-sm font-bold">Registration Confirmed</span>
            </div>

            <h1 className="mt-3 text-3xl font-bold text-slate-950">
              Welcome, {participant.fullName}
            </h1>
            <p className="mt-2 text-base text-slate-600">
              Your seat in <strong>AI OR HUMAN? – Detect • Analyse • Create</strong> is reserved.
              Keep your Participant ID and secure session access key below.
            </p>

            {/* Participant Credential Block */}
            <div className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold text-blue-900">Unique Participant ID</p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-wide text-slate-950">
                  {participant.participantId}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-blue-900">Institution</p>
                <p className="mt-1 text-base font-bold text-slate-900">{participant.college}</p>
                <p className="text-xs text-slate-600">{participant.email}</p>
              </div>
            </div>

            {/* One-Time Access Key Section */}
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/50 p-6">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
                <div>
                  <h2 className="text-base font-bold text-slate-950">
                    Save Your Secure Session Access Key
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    For security, only a cryptographic hash of this key is stored on the server. If
                    your browser refreshes or disconnects, you will need this key or restore link to
                    resume your saved answers without losing progress.
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700">
                  Personal Session Access Key
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <div className="flex flex-1 items-center gap-2 overflow-x-auto rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900">
                    <KeyRound className="h-4 w-4 shrink-0 text-blue-700" />
                    <span className="select-all break-all">{displayToken}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(displayToken, setCopiedKey)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-blue-700 bg-white px-4 py-2.5 text-sm font-bold text-blue-800 transition-colors hover:bg-blue-50"
                  >
                    {copiedKey ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedKey ? 'Copied Key' : 'Copy Key'}</span>
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => copyText(restoreUrl, setCopiedLink)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-blue-800 underline decoration-blue-300 underline-offset-4 hover:text-blue-950"
                >
                  <Link2 className="h-4 w-4" />
                  <span>
                    {copiedLink
                      ? 'Secure Session Restore Link Copied to Clipboard'
                      : 'Copy Direct Session Restore Link'}
                  </span>
                </button>
              </div>
            </div>

            {/* Acknowledgement Checkbox */}
            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-4 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span className="text-sm text-slate-700">
                I have saved my Participant ID and Session Access Key in a secure place so I can
                restore my session if my browser disconnects.
              </span>
            </label>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <Link
                to="/participant"
                className="text-sm font-bold text-slate-600 hover:text-slate-900"
              >
                Return to Event Home
              </Link>
              <button
                type="button"
                disabled={!acknowledged}
                onClick={() => navigate('/participant/instructions')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-base font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Proceed to Competition Instructions</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
