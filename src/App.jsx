import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext.jsx';
import { ButtonScrollTriggerController } from './hooks/useButtonScrollTriggers.js';
import { LandingPage } from './pages/participant/LandingPage.jsx';
import { RegisterPage } from './pages/participant/RegisterPage.jsx';
import { ConfirmationPage } from './pages/participant/ConfirmationPage.jsx';
import { RestoreSessionPage } from './pages/participant/RestoreSessionPage.jsx';
import { InstructionsPage } from './pages/participant/InstructionsPage.jsx';
import { CompetitionPage } from './pages/participant/CompetitionPage.jsx';
import { CompletedPage } from './pages/participant/CompletedPage.jsx';
import { PublicLeaderboardPage } from './pages/participant/PublicLeaderboardPage.jsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.jsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <ButtonScrollTriggerController />
          <Routes>
            {/* Default entry points to Participant Event Portal */}
            <Route path="/" element={<Navigate to="/participant" replace />} />

            {/* Participant Portal Routes */}
            <Route path="/participant" element={<LandingPage />} />
            <Route path="/participant/register" element={<RegisterPage />} />
            <Route path="/participant/confirmation" element={<ConfirmationPage />} />
            <Route path="/participant/restore" element={<RestoreSessionPage />} />
            <Route path="/participant/instructions" element={<InstructionsPage />} />
            <Route path="/participant/compete" element={<CompetitionPage />} />
            <Route path="/participant/completed" element={<CompletedPage />} />
            <Route path="/participant/leaderboard" element={<PublicLeaderboardPage />} />

            {/* Administrator Portal Routes */}
            <Route path="/admin" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/participant" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
