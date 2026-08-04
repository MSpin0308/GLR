import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import LoginPage from "@/pages/LoginPage";
import SetupPage from "@/pages/SetupPage";
import AuthCallback from "@/pages/AuthCallback";
import { Toaster } from "@/components/ui/sonner";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";

// Mission Control Pages
import DashboardPage from "@/pages/mission/DashboardPage";
import ModelsPage from "@/pages/mission/ModelsPage";
import LogsPage from "@/pages/mission/LogsPage";
import HistoryPage from "@/pages/mission/HistoryPage";
import ConfigPage from "@/pages/mission/ConfigPage";
import AgentsPage from "@/pages/mission/AgentsPage";
import CostsPage from "@/pages/mission/CostsPage";
import ProvidersPage from "@/pages/mission/ProvidersPage";
import WorkshopPage from "@/pages/mission/WorkshopPage";
import VoiceChatPage from "@/pages/mission/VoiceChatPage";
import MonitoringPage from "@/pages/mission/MonitoringPage";
import SecurityPage from "@/pages/mission/SecurityPage";
import DocuDigestPage from "@/pages/mission/DocuDigestPage";
import CronSchedulerPage from "@/pages/mission/CronSchedulerPage";
import BusinessIntelligencePage from "@/pages/mission/BusinessIntelligencePage";
import ResearchPage from "@/pages/mission/ResearchPage";
import UsersPage from "@/pages/mission/UsersPage";
import SubagentsPage from "@/pages/mission/SubagentsPage";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH

function GlrsRedirect() {
  React.useEffect(() => {
    window.location.href = `${process.env.REACT_APP_BACKEND_URL}/api/cockpit/glrs/`;
  }, []);
  return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'#666'}}>Redirecting to GLRS...</div>;
}

function AppRouter() {
  const location = useLocation();
  
  // Check URL fragment (not query params) for session_id - MUST be synchronous
  // This runs BEFORE ProtectedRoute to prevent race conditions
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }
  
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup" element={<ProtectedRoute><SetupPage /></ProtectedRoute>} />
      
      {/* GLRS Site — Primary interface, redirect root */}
      <Route path="/" element={<GlrsRedirect />} />
      
      {/* Mission Control Routes (Protected) */}
      <Route path="/mission" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/workshop" element={<ProtectedRoute><WorkshopPage /></ProtectedRoute>} />
      <Route path="/voice" element={<ProtectedRoute><VoiceChatPage /></ProtectedRoute>} />
      <Route path="/agents" element={<ProtectedRoute><AgentsPage /></ProtectedRoute>} />
      <Route path="/models" element={<ProtectedRoute><ModelsPage /></ProtectedRoute>} />
      <Route path="/providers" element={<ProtectedRoute><ProvidersPage /></ProtectedRoute>} />
      <Route path="/costs" element={<ProtectedRoute><CostsPage /></ProtectedRoute>} />
      <Route path="/monitoring" element={<ProtectedRoute><MonitoringPage /></ProtectedRoute>} />
      <Route path="/security" element={<ProtectedRoute><SecurityPage /></ProtectedRoute>} />
      <Route path="/logs" element={<ProtectedRoute><LogsPage /></ProtectedRoute>} />
      <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
      <Route path="/config" element={<ProtectedRoute><ConfigPage /></ProtectedRoute>} />
      <Route path="/docs" element={<ProtectedRoute><DocuDigestPage /></ProtectedRoute>} />
      <Route path="/scheduler" element={<ProtectedRoute><CronSchedulerPage /></ProtectedRoute>} />
      <Route path="/insights" element={<ProtectedRoute><BusinessIntelligencePage /></ProtectedRoute>} />
      <Route path="/research" element={<ProtectedRoute><ResearchPage /></ProtectedRoute>} />
      <Route path="/team" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
      <Route path="/subagents" element={<ProtectedRoute><SubagentsPage /></ProtectedRoute>} />
      
      {/* Mission Control legacy redirect */}
      <Route path="/mission/*" element={<Navigate to="/mission" replace />} />
      
      {/* Catch-all: redirect to GLRS site */}
      <Route path="*" element={<GlrsRedirect />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App dark">
      <ErrorBoundary fallbackMessage="The Mission Control dashboard encountered an error.">
        <Toaster data-testid="global-toaster" richColors position="top-center" />
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </ErrorBoundary>
    </div>
  );
}

export default App;
