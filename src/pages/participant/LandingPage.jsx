import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Clock,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  FileText,
  Layers,
  Award,
} from 'lucide-react';
import { Navbar } from '../../components/Navbar.jsx';
import { Footer } from '../../components/Footer.jsx';
import {
  AnimatedModal,
  EASE_OUT_EXPO,
  FadeInSection,
  PageTransition,
  StaggerContainer,
  StaggerItem,
} from '../../components/MotionPrimitives.jsx';
import { eventApi } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const LEVEL_DETAILS = [
  {
    number: '01',
    name: 'Level 1 — The Detector',
    duration: '8 Minutes',
    questions: '10 Questions',
    marks: '10 Marks',
    summary:
      'Rapidly classify ten concise text snippets, editorial sentences, and real-world captions as either AI-generated or human-written inside a distraction-free interface.',
    focus: 'Linguistic cadence · Lexical specificity · Rhetorical uniformity',
  },
  {
    number: '02',
    name: 'Level 2 — The Analyst',
    duration: '12 Minutes',
    questions: '6 Text Cases',
    marks: '30 Marks',
    summary:
      'Examine multi-sentence paragraphs and conversational transcripts to distinguish Human, AI, and Hybrid authorship while selecting verifiable textual evidence.',
    focus: 'Hybrid boundary detection · Evidence selection · Structural analysis',
  },
  {
    number: '03',
    name: 'Level 3 — The Prompt Architect',
    duration: '25 Minutes',
    questions: '3 Engineering Challenges',
    marks: '30 Marks',
    summary:
      'Construct a constraint-bound prompt, architect a complete ten-component AI agent specification, and refactor a flawed production prompt under structured rubrics.',
    focus: 'Prompt Builder · Agent Architect · Prompt Optimiser',
  },
];

function formatEventStatusLabel(status) {
  if (status === 'active') return 'Competition Active';
  if (status === 'paused') return 'Competition Paused';
  if (status === 'ended') return 'Competition Concluded';
  return 'Scheduled — Awaiting Start';
}

function getStatusDotClass(status) {
  if (status === 'active') return 'bg-emerald-600 shadow-[0_0_0_3px_rgba(5,150,105,0.16)]';
  if (status === 'paused') return 'bg-amber-500 shadow-[0_0_0_3px_rgba(245,158,11,0.18)]';
  if (status === 'ended') return 'bg-red-600 shadow-[0_0_0_3px_rgba(220,38,38,0.16)]';
  return 'bg-slate-400';
}

export function LandingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { participant } = useAuth();
  const [eventInfo, setEventInfo] = useState(null);
  const [cheatingNotice, setCheatingNotice] = useState(() => location.state?.cheatingTerminated || null);

  useEffect(() => {
    if (location.state?.cheatingTerminated) {
      setCheatingNotice(location.state.cheatingTerminated);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    let active = true;
    eventApi
      .getStatus()
      .then((data) => {
        if (active) setEventInfo(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1">
        <PageTransition>
          {/* Hero Section */}
          <section className="relative overflow-hidden border-b border-slate-200 bg-editorial-grid">
            <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
                <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
                  {/* Left Narrative Anchor */}
                  <div className="flex flex-col justify-center lg:col-span-7">
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600"
                    >
                      <span className="font-bold text-slate-900">Individual Technical Competition</span>
                      <span aria-hidden="true">·</span>
                      <span>Detect • Analyse • Create</span>
                      {eventInfo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                            <span
                              className={`h-2 w-2 rounded-full ${getStatusDotClass(eventInfo.status)}`}
                              aria-hidden="true"
                            />
                            {formatEventStatusLabel(eventInfo.status)}
                          </span>
                        </>
                      )}
                    </motion.div>

                    <motion.h1
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.06, ease: EASE_OUT_EXPO }}
                      className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem]"
                    >
                      AI OR HUMAN?
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT_EXPO }}
                      className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600"
                    >
                      A structured, three-level assessment testing your ability to discern synthetic
                      writing, dissect hybrid human-machine transcripts, and architect disciplined
                      prompts and AI agent specifications within 45 timed minutes.
                    </motion.p>

                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.18, ease: EASE_OUT_EXPO }}
                      className="mt-9 flex flex-wrap items-center gap-4"
                    >
                      {participant ? (
                        <Link
                          to={
                            participant.status === 'submitted'
                              ? '/participant/completed'
                              : '/participant/instructions'
                          }
                          className="btn-primary-clean inline-flex items-center gap-2.5 rounded-lg px-7 py-3.5 text-base font-bold text-white transition-all active:scale-[0.98]"
                        >
                          <span>
                            {participant.status === 'submitted'
                              ? 'View Submission Receipt'
                              : 'Resume Your Session'}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <Link
                          to="/participant/register"
                          className="btn-primary-clean inline-flex items-center gap-2.5 rounded-lg px-7 py-3.5 text-base font-bold text-white transition-all active:scale-[0.98]"
                        >
                          <span>Register for Competition</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}

                      <Link
                        to="/participant/restore"
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 hover:text-slate-950"
                      >
                        <KeyRound className="h-4 w-4 text-slate-500" />
                        <span>Restore Existing Session</span>
                      </Link>
                    </motion.div>
                  </div>

                  {/* Right Architectural Schedule Panel (Pure CSS & Typography — Zero Images) */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.14, ease: EASE_OUT_EXPO }}
                    className="lg:col-span-5"
                  >
                    <div className="surface-card flex h-full flex-col justify-between rounded-xl p-7">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Competition Blueprint
                        </p>
                        <h2 className="mt-2 text-2xl font-bold text-slate-950">
                          Three Progressive Stages
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          Each level is independently timed and enforced by the competition server.
                          Complete levels sequentially with automatic draft saving.
                        </p>
                      </div>

                      <div className="my-6 divide-y divide-slate-200 border-y border-slate-200">
                        <div className="flex items-center justify-between py-3.5 text-sm">
                          <span className="font-bold text-slate-900">Level 1 · The Detector</span>
                          <span className="tabular-nums text-slate-600">8 min · 10 marks</span>
                        </div>
                        <div className="flex items-center justify-between py-3.5 text-sm">
                          <span className="font-bold text-slate-900">Level 2 · The Analyst</span>
                          <span className="tabular-nums text-slate-600">12 min · 30 marks</span>
                        </div>
                        <div className="flex items-center justify-between py-3.5 text-sm">
                          <span className="font-bold text-slate-900">
                            Level 3 · The Prompt Architect
                          </span>
                          <span className="tabular-nums text-slate-600">25 min · 30 marks</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 pt-1">
                        <div>
                          <p className="text-2xl font-bold tabular-nums text-slate-950">45</p>
                          <p className="text-xs text-slate-600">Total Minutes</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold tabular-nums text-slate-950">70</p>
                          <p className="text-xs text-slate-600">Total Marks</p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold tabular-nums text-slate-950">19</p>
                          <p className="text-xs text-slate-600">Tasks & Cases</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
            </div>
          </section>

          {/* Four-Column Specification Strip */}
          <section className="border-b border-slate-200 bg-slate-50">
            <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-slate-200 px-6 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
              <div className="py-7 sm:pr-6">
                <div className="flex items-center gap-2 text-slate-900">
                  <Clock className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="text-sm font-bold">Server-Controlled Timing</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Every countdown and submission window is validated against the central event
                  clock.
                </p>
              </div>
              <div className="py-7 sm:px-6">
                <div className="flex items-center gap-2 text-slate-900">
                  <KeyRound className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="text-sm font-bold">Passwordless Session Key</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Register once without creating passwords. Receive a cryptographic key to restore
                  progress securely.
                </p>
              </div>
              <div className="py-7 sm:px-6">
                <div className="flex items-center gap-2 text-slate-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="text-sm font-bold">Transparent Proctoring</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Fullscreen enforcement, tab-switch monitoring, and clipboard restrictions preserve
                  fair competition.
                </p>
              </div>
              <div className="py-7 sm:pl-6">
                <div className="flex items-center gap-2 text-slate-900">
                  <Award className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="text-sm font-bold">Objective + Rubric Scoring</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Automated evaluation for Levels 1 & 2 combined with expert manual rubric review
                  for Level 3.
                </p>
              </div>
            </div>
          </section>

          {/* Detailed Three-Level Curriculum */}
          <section className="mx-auto max-w-6xl px-6 py-20">
            <FadeInSection>
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Competition Structure
                </p>
                <h2 className="mt-2 text-3xl font-bold text-slate-950">
                  Progressive Evaluation Across Three Disciplines
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Participants advance from instinctive detection to forensic textual evidence and
                  finally to applied prompt and agent engineering.
                </p>
              </div>
            </FadeInSection>

            <StaggerContainer className="mt-12 space-y-6">
              {LEVEL_DETAILS.map((lvl) => (
                <StaggerItem key={lvl.number}>
                  <div className="surface-card grid grid-cols-1 gap-6 rounded-xl p-7 transition-colors duration-200 hover:border-slate-300 lg:grid-cols-12">
                    <div className="lg:col-span-4">
                      <p className="text-xs font-bold uppercase tracking-wider tabular-nums text-slate-500">
                        Stage {lvl.number}
                      </p>
                      <h3 className="mt-1.5 text-2xl font-bold text-slate-950">{lvl.name}</h3>
                      <p className="mt-3 text-sm tabular-nums text-slate-600">
                        {lvl.duration} · {lvl.questions} · {lvl.marks}
                      </p>
                    </div>
                    <div className="flex flex-col justify-between lg:col-span-8 lg:border-l lg:border-slate-200 lg:pl-8">
                      <p className="text-base leading-relaxed text-slate-700">{lvl.summary}</p>
                      <p className="mt-4 text-sm text-slate-500">{lvl.focus}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>

          {/* Level 3 Challenge Spotlight */}
          <section className="border-y border-slate-200 bg-slate-50 py-20">
            <div className="mx-auto max-w-6xl px-6">
              <FadeInSection>
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Capstone Stage
                    </p>
                    <h2 className="mt-2 text-3xl font-bold text-slate-950">
                      Inside Level 3: The Prompt Architect
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600">
                      The final 25 minutes evaluate practical AI engineering craftsmanship across
                      three structured challenges, scored manually by competition judges against
                      published rubrics.
                    </p>
                    <div className="mt-8">
                      <Link
                        to="/participant/instructions"
                        className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900"
                      >
                        <span>Review full competition rules</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>

                  <div className="surface-card divide-y divide-slate-200 rounded-xl lg:col-span-7">
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                          <FileText className="h-4 w-4 text-slate-500" />
                          <span>Challenge 1 · Prompt Builder</span>
                        </h3>
                        <span className="text-sm font-bold tabular-nums text-slate-700">
                          10 Marks
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Draft a complete production prompt tailored to a real-world scenario,
                        satisfying exact output schema, guardrail, and edge-case constraints.
                      </p>
                    </div>

                    <div className="p-6">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                          <Layers className="h-4 w-4 text-slate-500" />
                          <span>Challenge 2 · Agent Architect</span>
                        </h3>
                        <span className="text-sm font-bold tabular-nums text-slate-700">
                          10 Marks
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Specify a 10-part AI agent blueprint covering Role, Scenario, Objective,
                        Instructions, Constraints, Tools, Workflow, Model Name, Temperature Setting,
                        and Technical Justification.
                      </p>
                    </div>

                    <div className="p-6">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                          <CheckCircle2 className="h-4 w-4 text-slate-500" />
                          <span>Challenge 3 · Prompt Optimiser</span>
                        </h3>
                        <span className="text-sm font-bold tabular-nums text-slate-700">
                          10 Marks
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Diagnose operational weaknesses in an ambiguous prompt and rewrite it into a
                        structured, safe, high-reliability specification.
                      </p>
                    </div>
                  </div>
                </div>
              </FadeInSection>
            </div>
          </section>

          {/* Bottom Call to Action */}
          <section className="mx-auto max-w-6xl px-6 py-20">
            <FadeInSection>
              <div className="surface-card flex flex-col items-start justify-between gap-8 rounded-xl p-8 sm:p-10 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <h2 className="text-2xl font-bold text-slate-950 sm:text-3xl">
                    Ready to enter AI OR HUMAN?
                  </h2>
                  <p className="mt-2 text-base text-slate-600">
                    Registration takes under one minute. No password required—your unique
                    Participant ID and secure session key are generated immediately.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-4">
                  <Link
                    to="/participant/register"
                    className="btn-primary-clean inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-bold text-white transition-all active:scale-[0.98]"
                  >
                    <span>Begin Registration</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </FadeInSection>
          </section>
        </PageTransition>
      </main>

      <Footer />

      {/* Cheating Detected / Session Ended Popup */}
      <AnimatedModal
        open={Boolean(cheatingNotice)}
        onClose={() => setCheatingNotice(null)}
        title="Cheating Detected — Session Ended"
      >
        <div className="space-y-4 text-sm text-slate-700">
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            <div>
              <p className="font-bold">Your competition session has been terminated.</p>
              <p className="mt-1 leading-relaxed">
                {cheatingNotice?.reason ||
                  'Repeated exit from fullscreen mode, tab switching, or window minimisation was detected after your final warning.'}
              </p>
            </div>
          </div>

          <p className="leading-relaxed text-slate-600">
            In accordance with competition rules, your session has ended and only your responses and
            score recorded up to the moment before the second rule violation have been saved.
          </p>

          {(cheatingNotice?.participantId || cheatingNotice?.totalScoreSoFar !== undefined) && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
              {cheatingNotice?.participantId && (
                <div>
                  <p className="text-xs text-slate-500">Participant ID</p>
                  <p className="font-bold tabular-nums text-slate-900">
                    {cheatingNotice.participantId}
                  </p>
                </div>
              )}
              {cheatingNotice?.totalScoreSoFar !== undefined && (
                <div>
                  <p className="text-xs text-slate-500">Score Recorded Before Violation</p>
                  <p className="font-bold tabular-nums text-slate-900">
                    {cheatingNotice.totalScoreSoFar}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setCheatingNotice(null)}
              className="rounded-lg bg-red-700 px-5 py-2 font-bold text-white transition-colors hover:bg-red-800"
            >
              Acknowledge
            </button>
          </div>
        </div>
      </AnimatedModal>
    </div>
  );
}
