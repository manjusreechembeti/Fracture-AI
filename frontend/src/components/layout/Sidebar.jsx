import React from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import {
  Activity,
  Home,
  UploadCloud,
  BarChart2,
  FileText,
  CheckSquare,
  User,
  Settings as SettingsIcon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Database,
  BookOpen,
  Globe,
  Columns,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Sidebar({ isCollapsed, onToggleCollapse, onNavigateMobile }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const role = user?.role || "Doctor";

  const doctorLinks = [
    { name: "Doctor Dashboard", path: "/doctor/dashboard", icon: Home },
    { name: "Upload X-Ray", path: "/xray-upload", icon: UploadCloud },
    { name: "Compare X-Rays", path: "/compare", icon: Columns },
    { name: "Review Queue", path: "/doctor/review", icon: CheckSquare },
    { name: "Diagnostic Reports", path: "/reports", icon: FileText },
    { name: "Model Analytics", path: "/analytics", icon: BarChart2 },
  ];

  const patientLinks = [
    { name: "Patient Dashboard", path: "/patient/dashboard", icon: Home },
    { name: "Upload X-Ray", path: "/xray-upload", icon: UploadCloud },
    { name: "Compare X-Rays", path: "/compare", icon: Columns },
    { name: "My Reports", path: "/reports", icon: FileText },
  ];

  const researcherLinks = [
    { name: "Researcher Dashboard", path: "/researcher/dashboard", icon: Home },
    { name: "Model Analytics", path: "/analytics", icon: BarChart2 },
    { name: "Compare X-Rays", path: "/compare", icon: Columns },
    { name: "Dataset Explorer", path: "/dataset", icon: Database },
    { name: "Methodology", path: "/methodology", icon: BookOpen },
    { name: "Upload X-Ray", path: "/xray-upload", icon: UploadCloud },
    { name: "Study History", path: "/reports", icon: FileText },
  ];

  const primaryLinks =
    role === "Patient"
      ? patientLinks
      : role === "Researcher"
        ? researcherLinks
        : doctorLinks;

  const secondaryLinks = [
    { name: "Profile", path: "/profile", icon: User },
    { name: "Settings", path: "/settings", icon: SettingsIcon },
    { name: "Landing Page", path: "/", icon: Globe },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 bottom-0 z-40 bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] transition-all duration-300 flex flex-col justify-between ${isCollapsed ? "w-20" : "w-64"
        }`}
    >
      <div className="overflow-y-auto flex-1">
        {/* Brand Header */}
        <div className="h-20 flex items-center justify-between px-4 border-b border-[var(--border-subtle)]">
          <Link
            to="/"
            onClick={onNavigateMobile}
            className="flex items-center gap-3 overflow-hidden"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0A1828] border border-[#BFA181]/45 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-[#178582]" />
            </div>
            {!isCollapsed && (
              <div className="truncate">
                <span className="font-extrabold text-lg tracking-tight text-[var(--text-primary)] block leading-tight">
                  Fracture<span className="text-[#178582]">AI</span>
                </span>
                <span className="text-[10px] font-mono text-[#BFA181] tracking-wider uppercase block">
                  {role} Portal
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[#178582]/12 transition-colors hidden lg:block cursor-pointer"
            aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Active User Pill */}
        {!isCollapsed && (
          <div className="mx-3 mt-4 p-3 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#178582] text-white flex items-center justify-center text-xs font-bold shrink-0">
              {user?.avatar || (user?.name || "FR").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[var(--text-primary)] block truncate">
                {user?.name || "Clinician"}
              </span>
              <span className="text-[10px] text-[#178582] dark:text-[#BFA181] font-mono block truncate uppercase">
                {role === "Patient" ? `PATIENT • ${user?.patientId || "PT-8821"}` : role}
              </span>
            </div>
          </div>
        )}

        {/* Primary Links */}
        <nav className="p-3 space-y-1 mt-2" aria-label="Workspace Navigation">
          {!isCollapsed && (
            <span className="px-3 text-[10px] font-mono text-[var(--text-muted)] tracking-wider uppercase block mb-1">
              Workspace
            </span>
          )}

          {primaryLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={onNavigateMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${isActive
                    ? "bg-[#178582] text-white font-semibold shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#178582]/10"
                  }`
                }
                title={isCollapsed ? link.name : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">{link.name}</span>}
              </NavLink>
            );
          })}

          <div className="pt-4">
            {!isCollapsed && (
              <span className="px-3 text-[10px] font-mono text-[var(--text-muted)] tracking-wider uppercase block mb-1">
                Account &amp; System
              </span>
            )}
            {secondaryLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end={link.path === "/"}
                  onClick={onNavigateMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all mt-0.5 ${isActive
                      ? "bg-[#178582] text-white font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#178582]/10"
                    }`
                  }
                  title={isCollapsed ? link.name : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCollapsed && <span className="truncate">{link.name}</span>}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Logout */}
      <div className="p-3 border-t border-[var(--border-subtle)]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors cursor-pointer"
          title={isCollapsed ? "Sign Out" : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
