import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Activity } from "lucide-react";
import { AuthProvider, useAuth, getDashboardRouteForRole } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import ScrollToTop from "./components/ScrollToTop";

// Route-level code splitting for faster mobile & initial load
const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));

const DoctorDashboard = lazy(() => import("./pages/DoctorDashboard"));
const PatientDashboard = lazy(() => import("./pages/PatientDashboard"));
const ResearcherDashboard = lazy(() => import("./pages/ResearcherDashboard"));
const XrayUpload = lazy(() => import("./pages/XrayUpload"));
const AnalysisProgress = lazy(() => import("./pages/AnalysisProgress"));
const Results = lazy(() => import("./pages/Results"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Reports = lazy(() => import("./pages/Reports"));
const DoctorReview = lazy(() => import("./pages/DoctorReview"));
const XrayComparison = lazy(() => import("./pages/XrayComparison"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));

const DatasetExplorer = lazy(() => import("./pages/DatasetExplorer"));
const Methodology = lazy(() => import("./pages/Methodology"));
const About = lazy(() => import("./pages/About"));

function RouteLoadingFallback() {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-11 h-11 rounded-2xl bg-[#178582]/14 border border-[#BFA181]/40 flex items-center justify-center text-[#178582] mb-3">
        <Activity className="w-5 h-5 animate-pulse" />
      </div>
      <p className="text-xs font-mono text-[var(--text-secondary)]">
        Loading FractureAI workspace...
      </p>
    </div>
  );
}

function DashboardRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
}

function ProtectedShell({ children, allowedRoles }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <DashboardLayout>
        <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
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
          <ProtectedShell allowedRoles={["Doctor"]}>
            <DoctorDashboard />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/dashboard"
        element={
          <ProtectedShell allowedRoles={["Patient"]}>
            <PatientDashboard />
          </ProtectedShell>
        }
      />
      <Route
        path="/researcher/dashboard"
        element={
          <ProtectedShell allowedRoles={["Researcher"]}>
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
          <ProtectedShell allowedRoles={["Doctor", "Researcher"]}>
            <Analytics />
          </ProtectedShell>
        }
      />
      <Route path="/comparison" element={<Navigate to="/analytics" replace />} />
      <Route
        path="/reports"
        element={
          <ProtectedShell allowedRoles={["Doctor", "Patient", "Researcher"]}>
            <Reports />
          </ProtectedShell>
        }
      />
      <Route
        path="/doctor/review"
        element={
          <ProtectedShell allowedRoles={["Doctor"]}>
            <DoctorReview />
          </ProtectedShell>
        }
      />
      <Route
        path="/compare"
        element={
          <ProtectedShell allowedRoles={["Doctor", "Patient", "Researcher"]}>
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
          <ProtectedShell allowedRoles={["Doctor", "Researcher"]}>
            <DatasetExplorer />
          </ProtectedShell>
        }
      />
      <Route
        path="/methodology"
        element={
          <ProtectedShell allowedRoles={["Doctor", "Researcher"]}>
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
    </Suspense>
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
