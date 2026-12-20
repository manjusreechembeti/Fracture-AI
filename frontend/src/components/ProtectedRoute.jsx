import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth, getDashboardRouteForRole } from "../context/AuthContext";
import { Activity } from "lucide-react";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#178582]/15 border border-[#BFA181]/40 flex items-center justify-center text-[#178582] mb-3">
          <Activity className="w-6 h-6 animate-pulse" />
        </div>
        <p className="text-xs text-[var(--text-secondary)] font-mono tracking-wide">
          Verifying FractureAI session credentials...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!allowedRoles.includes(user.role)) {
      return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
    }
  }

  return children;
}
