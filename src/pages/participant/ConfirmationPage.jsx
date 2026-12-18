import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function ConfirmationPage() {
  const navigate = useNavigate();
  const { participant, participantToken } = useAuth();

  if (!participant || !participantToken) {
    return <Navigate to="/participant/register" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-14">
        <PageTransition className="mx-auto max-w-3xl px-6">
          <div className="surface-card rounded-xl p-8 sm:p-10">
            <div className="flex items-center gap-3 text-emerald-800">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <span className="text-sm font-bold">Registration Confirmed</span>
            </div>

            <h1 className="mt-3 text-3xl font-bold text-slate-950">
              Welcome, {participant.fullName}
            </h1>
            <p className="mt-2 text-base text-slate-600">
              Your seat in <strong>AI OR HUMAN? – Detect • Analyse • Create</strong> is reserved.
              Keep your Participant ID below for your records.
            </p>

            {/* Participant Metadata Block */}
            <div className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Unique Participant ID
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-wide text-slate-950">
                  {participant.participantId}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Institution
                </p>
                <p className="mt-1 text-base font-bold text-slate-900">{participant.college}</p>
                <p className="text-xs text-slate-600">{participant.email}</p>
              </div>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-slate-600">
              Proceed to the competition instructions below when you are ready to begin Level 1.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <Link
                to="/participant"
                className="text-sm font-bold text-slate-600 hover:text-slate-900"
              >
                Return to Event Home
              </Link>
              <button
                type="button"
                onClick={() => navigate('/participant/instructions')}
                className="btn-primary-clean inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-bold text-white transition-all active:scale-[0.98]"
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
