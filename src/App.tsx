import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { DebugPage } from './pages/DebugPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { SettingsPage } from './pages/SettingsPage';
import { WeeklyPlanningPage } from './pages/WeeklyPlanningPage';
import { WeeklyReviewPage } from './pages/WeeklyReviewPage';
import { CheckinPage } from './pages/CheckinPage';
import { DataPage } from './pages/DataPage';
import { CreateProjectPage } from './pages/CreateProjectPage';
import { MilestoneDetailPage } from './pages/MilestoneDetailPage';

const App = () => (
  <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/projects/new" element={<CreateProjectPage />} />
        <Route path="/project/:id" element={<ProjectDetailPage />} />
        <Route path="/project/:id/milestone/:milestoneId" element={<MilestoneDetailPage />} />
        <Route path="/planning" element={<WeeklyPlanningPage />} />
        <Route path="/review" element={<WeeklyReviewPage />} />
        <Route path="/data" element={<DataPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/debug" element={<DebugPage />} />
        <Route path="/checkin" element={<CheckinPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  </HashRouter>
);

export default App;
