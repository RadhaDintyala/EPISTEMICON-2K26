import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-10 md:flex-row md:items-center">
        <div>
          <p className="text-lg font-bold text-slate-950">AI OR HUMAN?</p>
          <p className="mt-1 text-sm text-slate-600">
            Detect • Analyse • Create — Individual Technical Competition · 45 Minutes · 70 Marks
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
          <Link to="/participant" className="hover:text-slate-950 transition-colors">
            Event Home
          </Link>
          <Link to="/participant/register" className="hover:text-slate-950 transition-colors">
            Registration
          </Link>
          <Link to="/participant/restore" className="hover:text-slate-950 transition-colors">
            Restore Session
          </Link>
          <Link to="/participant/leaderboard" className="hover:text-slate-950 transition-colors">
            Published Standings
          </Link>
          <Link to="/admin" className="hover:text-slate-950 transition-colors">
            Administrator Portal
          </Link>
        </nav>
      </div>
    </footer>
  );
}
