import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth, getDashboardRouteForRole } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import ScrollToTop from "./components/ScrollToTop";

// Public Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";

// Authenticated Role Dashboards & Workflows
import DoctorDashboard from "./pages/DoctorDashboard";
import PatientDashboard from "./pages/PatientDashboard";
import ResearcherDashboard from "./pages/ResearcherDashboard";
import XrayUpload from "./pages/XrayUpload";
import AnalysisProgress from "./pages/AnalysisProgress";
import Results from "./pages/Results";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import DoctorReview from "./pages/DoctorReview";
import XrayComparison from "./pages/XrayComparison";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";

// Research & Reference Pages
import DatasetExplorer from "./pages/DatasetExplorer";
import Methodology from "./pages/Methodology";
import About from "./pages/About";

function DashboardRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
}

function ProtectedShell({ children }) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<LandingPage />} />

      {/* Public Authentication Pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Role-Specific Dashboards */}
      <Route
        path="/doctor/dashboard"
        element={
          <ProtectedShell>
            <DoctorDashboard />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/dashboard"
        element={
          <ProtectedShell>
            <PatientDashboard />
          </ProtectedShell>
        }
      />
      <Route
        path="/researcher/dashboard"
        element={
          <ProtectedShell>
            <ResearcherDashboard />
          </ProtectedShell>
        }
      />
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/portal" element={<DashboardRedirect />} />

      {/* X-Ray Upload, Inference Progress & Results */}
      <Route
        path="/xray-upload"
        element={
          <ProtectedShell>
            <XrayUpload />
          </ProtectedShell>
        }
      />
      <Route
        path="/analysis/:analysisId"
        element={
          <ProtectedShell>
            <AnalysisProgress />
          </ProtectedShell>
        }
      />
      <Route
        path="/results/:analysisId"
        element={
          <ProtectedShell>
            <Results />
          </ProtectedShell>
        }
      />

      {/* Analytics, Reports, Review & Account */}
      <Route
        path="/analytics"
        element={
          <ProtectedShell>
            <Analytics />
          </ProtectedShell>
        }
      />
      <Route path="/comparison" element={<Navigate to="/analytics" replace />} />
      <Route
        path="/reports"
        element={
          <ProtectedShell>
            <Reports />
          </ProtectedShell>
        }
      />
      <Route
        path="/doctor/review"
        element={
          <ProtectedShell>
            <DoctorReview />
          </ProtectedShell>
        }
      />
      <Route
        path="/compare"
        element={
          <ProtectedShell>
            <XrayComparison />
          </ProtectedShell>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedShell>
            <Profile />
          </ProtectedShell>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedShell>
            <Settings />
          </ProtectedShell>
        }
      />

      {/* Research Reference Modules */}
      <Route
        path="/dataset"
        element={
          <ProtectedShell>
            <DatasetExplorer />
          </ProtectedShell>
        }
      />
      <Route
        path="/methodology"
        element={
          <ProtectedShell>
            <Methodology />
          </ProtectedShell>
        }
      />
      <Route
        path="/about"
        element={
          <ProtectedShell>
            <About />
          </ProtectedShell>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ScrollToTop />
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
