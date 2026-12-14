import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { participant } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/participant', label: 'Overview' },
    { to: '/participant/instructions', label: 'Rules' },
    { to: '/participant/restore', label: 'Restore Session' },
    { to: '/participant/leaderboard', label: 'Standings' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/participant"
          className="whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-blue-900 transition-colors hover:text-blue-700"
        >
          AI OR HUMAN?
        </Link>

        {/* Zone 2: 4 clean single-line text links */}
        <nav
          className="hidden md:flex items-center gap-7 text-[15px] text-slate-600"
          aria-label="Primary Navigation"
        >
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`whitespace-nowrap shrink-0 border-b-2 py-0.5 transition-colors ${
                isActive(item.to)
                  ? 'border-blue-700 font-bold text-blue-900'
                  : 'border-transparent hover:border-blue-200 hover:text-blue-900'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="hidden md:flex items-center shrink-0">
          {participant ? (
            <Link
              to={participant.status === 'submitted' ? '/participant/completed' : '/participant/compete'}
              className="whitespace-nowrap shrink-0 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {participant.status === 'submitted' ? 'View Receipt' : 'Continue Competition'}
            </Link>
          ) : (
            <Link
              to="/participant/register"
              className="whitespace-nowrap shrink-0 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-blue-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Register Now
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`py-2 text-base ${
                  isActive(item.to) ? 'font-bold text-blue-900' : 'text-slate-700'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-100">
              <Link
                to={participant ? '/participant/compete' : '/participant/register'}
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-lg bg-blue-700 px-4 py-2.5 text-center text-sm font-bold text-white"
              >
                {participant ? 'Continue Competition' : 'Register Now'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
