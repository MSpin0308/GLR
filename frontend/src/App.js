import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import LoginPage from "@/pages/LoginPage";
import SetupPage from "@/pages/SetupPage";
import AuthCallback from "@/pages/AuthCallback";
import { Toaster } from "@/components/ui/sonner";

// Mission Control Pages
import DashboardPage from "@/pages/mission/DashboardPage";
import ModelsPage from "@/pages/mission/ModelsPage";
import LogsPage from "@/pages/mission/LogsPage";
import HistoryPage from "@/pages/mission/HistoryPage";
import ConfigPage from "@/pages/mission/ConfigPage";
import AgentsPage from "@/pages/mission/AgentsPage";
import CostsPage from "@/pages/mission/CostsPage";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH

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
      <Route path="/setup" element={<SetupPage />} />
      
      {/* Mission Control Routes - Main Landing */}
      <Route path="/" element={<DashboardPage />} />
      <Route path="/agents" element={<AgentsPage />} />
      <Route path="/models" element={<ModelsPage />} />
      <Route path="/costs" element={<CostsPage />} />
      <Route path="/logs" element={<LogsPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="/config" element={<ConfigPage />} />
      
      {/* Legacy routes redirect */}
      <Route path="/mission" element={<Navigate to="/" replace />} />
      <Route path="/mission/*" element={<Navigate to="/" replace />} />
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App dark">
      <Toaster data-testid="global-toaster" richColors position="top-center" />
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </div>
  );
}

export default App;
