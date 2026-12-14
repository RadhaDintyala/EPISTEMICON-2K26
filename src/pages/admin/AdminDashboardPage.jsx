import React, { useState } from 'react';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { PageTransition } from '../../components/MotionPrimitives.jsx';
import { AdminOverviewTab } from './AdminOverviewTab.jsx';
import { AdminCompetitionTab } from './AdminCompetitionTab.jsx';
import { AdminParticipantsTab } from './AdminParticipantsTab.jsx';
import { AdminQuestionsTab } from './AdminQuestionsTab.jsx';
import { AdminEvaluationsTab } from './AdminEvaluationsTab.jsx';
import { AdminViolationsTab } from './AdminViolationsTab.jsx';
import { AdminLeaderboardTab } from './AdminLeaderboardTab.jsx';

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <AdminLayout activeTab={activeTab} onSelectTab={setActiveTab}>
      <PageTransition key={activeTab}>
        {activeTab === 'overview' && <AdminOverviewTab onNavigateTab={setActiveTab} />}
        {activeTab === 'competition' && <AdminCompetitionTab />}
        {activeTab === 'participants' && <AdminParticipantsTab />}
        {activeTab === 'questions' && <AdminQuestionsTab />}
        {activeTab === 'evaluations' && <AdminEvaluationsTab />}
        {activeTab === 'violations' && <AdminViolationsTab />}
        {activeTab === 'leaderboard' && <AdminLeaderboardTab />}
      </PageTransition>
    </AdminLayout>
  );
}
