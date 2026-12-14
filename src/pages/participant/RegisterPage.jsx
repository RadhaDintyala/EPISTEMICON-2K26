import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { extractErrorMessage, participantApi } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setRegisteredSession } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    college: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    if (form.fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    const cleanMobile = form.mobile.replace(/[\s\-()]/g, '');
    if (!/^\+?[0-9]{10,15}$/.test(cleanMobile)) {
      errors.mobile = 'Please enter a valid mobile number (10 to 15 digits).';
    }
    if (form.college.trim().length < 2) {
      errors.college = 'Please enter your college or institution name.';
    }
    return errors;
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      const res = await participantApi.register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        college: form.college.trim(),
      });
      setRegisteredSession(res.data.accessToken, res.data.participant);
      navigate('/participant/confirmation', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1 bg-slate-50/50 py-14">
        <PageTransition className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left Guidance Column */}
            <div className="lg:col-span-5">
              <p className="text-sm font-bold text-blue-800">Participant Registration</p>
              <h1 className="mt-2 text-3xl font-bold text-slate-950">
                Register for AI OR HUMAN?
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Complete your participant details below. No account password is needed—upon
                confirmation, the server issues your unique Participant ID and a cryptographically
                secure session access key.
              </p>

              <div className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                  <p>
                    <strong className="text-slate-900">One entry per participant:</strong> Email
                    address and mobile number are verified to prevent duplicate registrations.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                  <p>
                    <strong className="text-slate-900">Hashed access security:</strong> Only a
                    cryptographic hash of your session key is stored on the server. Save your key on
                    the confirmation screen to restore your session if needed.
                  </p>
                </div>
              </div>

              <div className="mt-8 border-t border-slate-200 pt-6 text-sm text-slate-600">
                Already registered?{' '}
                <Link
                  to="/participant/restore"
                  className="font-bold text-blue-800 underline decoration-blue-300 underline-offset-4 hover:text-blue-950"
                >
                  Restore your session here
                </Link>
                .
              </div>
            </div>

            {/* Right Form Card */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8"
              >
                <h2 className="text-xl font-bold text-slate-950">Participant Details</h2>
                <p className="mt-1 text-sm text-slate-600">
                  All fields are mandatory and appear on official evaluation sheets.
                </p>

                {serverError && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{serverError}</span>
                  </div>
                )}

                <div className="mt-6 space-y-5">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-sm font-bold text-slate-800"
                    >
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      value={form.fullName}
                      onChange={handleChange('fullName')}
                      placeholder="e.g., Ananya Deshmukh"
                      className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-base text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${
                        fieldErrors.fullName ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs text-red-700">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-bold text-slate-800">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={handleChange('email')}
                      placeholder="e.g., ananya.deshmukh@university.edu"
                      className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-base text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${
                        fieldErrors.email ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="mobile" className="block text-sm font-bold text-slate-800">
                      Mobile Number
                    </label>
                    <input
                      id="mobile"
                      type="tel"
                      autoComplete="tel"
                      value={form.mobile}
                      onChange={handleChange('mobile')}
                      placeholder="e.g., +91 9876543210"
                      className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-base tabular-nums text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${
                        fieldErrors.mobile ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.mobile && (
                      <p className="mt-1 text-xs text-red-700">{fieldErrors.mobile}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="college" className="block text-sm font-bold text-slate-800">
                      College / Institution Name
                    </label>
                    <input
                      id="college"
                      type="text"
                      autoComplete="organization"
                      value={form.college}
                      onChange={handleChange('college')}
                      placeholder="e.g., National Institute of Technology"
                      className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-base text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${
                        fieldErrors.college ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                    {fieldErrors.college && (
                      <p className="mt-1 text-xs text-red-700">{fieldErrors.college}</p>
                    )}
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-end gap-4 border-t border-slate-200 pt-6">
                  <Link
                    to="/participant"
                    className="rounded-lg px-4 py-2.5 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-base font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Registering...</span>
                      </>
                    ) : (
                      <>
                        <span>Complete Registration</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
