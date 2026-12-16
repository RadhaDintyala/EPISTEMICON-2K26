import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Award,
  ClipboardCheck,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'competition', label: 'Competition Control', icon: PlayCircle },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'questions', label: 'Questions & Rubrics', icon: FileQuestion },
  { id: 'evaluations', label: 'Evaluations', icon: ClipboardCheck },
  { id: 'violations', label: 'Proctoring Logs', icon: ShieldAlert },
  { id: 'leaderboard', label: 'Leaderboard & Export', icon: Award },
];

export function AdminLayout({ activeTab, onSelectTab, children }) {
  const { adminToken, admin, logoutAdmin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!adminToken || !admin) {
    return <Navigate to="/admin" replace />;
  }

  const activeMeta = ADMIN_TABS.find((t) => t.id === activeTab) || ADMIN_TABS[0];

  const renderNav = (closeMobile) => (
    <nav className="space-y-1 px-3 py-4" aria-label="Administrator Navigation">
      {ADMIN_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              onSelectTab(tab.id);
              if (closeMobile) setSidebarOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors ${
              active
                ? 'btn-primary-clean font-bold text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar (256px) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-200 px-6 py-5">
          <Link to="/participant" className="text-lg font-bold tracking-tight text-slate-950">
            AI OR HUMAN?
          </Link>
          <p className="mt-0.5 text-xs text-slate-500">Administrator Console</p>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNav(false)}</div>

        <div className="border-t border-slate-200 p-4 text-xs">
          <p className="truncate font-bold text-slate-900">{admin.name}</p>
          <p className="truncate text-slate-500">{admin.email}</p>
          <button
            type="button"
            onClick={logoutAdmin}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/45"
          />
          <div className="relative z-10 flex w-64 flex-col border-r border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <span className="text-base font-bold text-slate-950">AI OR HUMAN?</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="p-1 text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNav(true)}</div>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={logoutAdmin}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 truncate text-sm">
              <span className="text-slate-500">Admin</span>
              <span aria-hidden="true" className="text-slate-400">
                /
              </span>
              <span className="truncate font-bold text-slate-950">{activeMeta.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 text-sm">
            <Link
              to="/participant"
              className="hidden sm:inline text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-800"
            >
              Participant Portal
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
