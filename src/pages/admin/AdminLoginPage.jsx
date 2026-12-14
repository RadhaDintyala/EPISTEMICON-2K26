import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { adminApi, extractErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { adminToken, loginAdmin, bootstrapAdmin } = useAuth();

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [requiresSetup, setRequiresSetup] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getSetupStatus()
      .then((data) => {
        if (active) setRequiresSetup(Boolean(data.requiresSetup));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (adminToken) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (requiresSetup) {
      if (name.trim().length < 2) {
        setError('Please enter your administrator name.');
        return;
      }
      if (password.length < 8) {
        setError('Administrator password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (requiresSetup) {
        await bootstrapAdmin(name.trim(), email.trim(), password);
      } else {
        await loginAdmin(email.trim(), password);
      }
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            to="/participant"
            className="whitespace-nowrap text-xl font-bold tracking-tight text-blue-900"
          >
            AI OR HUMAN?
          </Link>
          <Link
            to="/participant"
            className="text-sm font-bold text-slate-600 hover:text-blue-800 transition-colors"
          >
            Participant Portal
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <PageTransition className="w-full max-w-md">
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
            {checkingSetup ? (
              <div className="flex flex-col items-center py-12 text-slate-600">
                <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
                <p className="mt-3 text-sm">Checking administrator configuration...</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2.5 text-blue-800">
                  {requiresSetup ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                  <span className="text-sm font-bold">
                    {requiresSetup ? 'Initial Administrator Setup' : 'Restricted Administrator Access'}
                  </span>
                </div>

                <h1 className="mt-2 text-3xl font-bold text-slate-950">
                  {requiresSetup ? 'Claim Administrator Account' : 'Administrator Sign In'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {requiresSetup
                    ? 'No administrator account is configured yet. Create the primary Super Administrator account below to lock initial setup.'
                    : 'Authenticate with your administrator credentials to manage the competition, questions, proctoring logs, and evaluations.'}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {requiresSetup && (
                    <div>
                      <label htmlFor="adminName" className="block text-sm font-bold text-slate-800">
                        Administrator Name
                      </label>
                      <input
                        id="adminName"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Dr. Kavita Rao"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="adminEmail" className="block text-sm font-bold text-slate-800">
                      Administrator Email
                    </label>
                    <input
                      id="adminEmail"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@institution.edu"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="adminPassword"
                      className="block text-sm font-bold text-slate-800"
                    >
                      Password
                    </label>
                    <input
                      id="adminPassword"
                      type="password"
                      required
                      autoComplete={requiresSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={requiresSetup ? 'Minimum 8 characters' : 'Enter password'}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {requiresSetup && (
                    <div>
                      <label
                        htmlFor="adminConfirmPassword"
                        className="block text-sm font-bold text-slate-800"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="adminConfirmPassword"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-base font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{requiresSetup ? 'Creating Account...' : 'Signing In...'}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {requiresSetup ? 'Initialize Administrator & Enter' : 'Sign In to Dashboard'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </PageTransition>
      </main>
    </div>
  );
}
