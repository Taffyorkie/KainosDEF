/**
 * Root application component: context providers and client-side routing.
 * Protected routes require an authenticated user (role-checked in AuthContext).
 * The `/login` route is the demo user switcher entry point.
 * @module App
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppConfigProvider } from './context/AppConfigContext';
import { AIProvider } from './context/AIContext';
import PageLayout from './components/layout/PageLayout';
import Login from './pages/Login';
import ProjectIndex from './pages/ProjectIndex';
import ProjectDetail from './pages/ProjectDetail';
import PillarDetail from './pages/PillarDetail';
import RAIDDManagement from './pages/RAIDDManagement';
import AuditCapture from './pages/AuditCapture';
import SectorReport from './pages/SectorReport';
import ActionTracker from './pages/ActionTracker';
import AIChat from './pages/AIChat';
import Admin from './pages/Admin';
import './App.css';

function AppRoutes() {
  return (
    <Routes>
      {/* Root → portfolio index */}
      <Route path="/" element={<Navigate to="/projects" replace />} />

      {/* Demo user switcher */}
      <Route path="/login" element={<Login />} />

      {/* Portfolio: all projects with RAG roll-up */}
      <Route
        path="/projects"
        element={
          <PageLayout>
            <ProjectIndex />
          </PageLayout>
        }
      />

      {/* Single project dashboard — all 9 pillars */}
      <Route
        path="/projects/:projectId"
        element={
          <PageLayout>
            <ProjectDetail />
          </PageLayout>
        }
      />

      {/* Deep-dive on one pillar for a project */}
      <Route
        path="/projects/:projectId/pillars/:pillarId"
        element={
          <PageLayout>
            <PillarDetail />
          </PageLayout>
        }
      />

      {/* RAIDD register for a project */}
      <Route
        path="/projects/:projectId/raidd"
        element={
          <PageLayout>
            <RAIDDManagement />
          </PageLayout>
        }
      />

      {/* Monthly self-audit form */}
      <Route
        path="/projects/:projectId/audit"
        element={
          <PageLayout>
            <AuditCapture />
          </PageLayout>
        }
      />

      {/* Sector Leadership Report */}
      <Route
        path="/sector-report"
        element={
          <PageLayout>
            <SectorReport />
          </PageLayout>
        }
      />

      {/* Action tracker (leadership actions) */}
      <Route
        path="/actions"
        element={
          <PageLayout>
            <ActionTracker />
          </PageLayout>
        }
      />

      {/* AI chat assistant */}
      <Route
        path="/ai-chat"
        element={
          <PageLayout>
            <AIChat />
          </PageLayout>
        }
      />

      {/* Admin — Kainos Admin role only */}
      <Route
        path="/admin"
        element={
          <PageLayout>
            <Admin />
          </PageLayout>
        }
      />

      {/* Fallback → portfolio */}
      <Route path="*" element={<Navigate to="/projects" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppConfigProvider>
      <AIProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </AIProvider>
    </AppConfigProvider>
  );
}
