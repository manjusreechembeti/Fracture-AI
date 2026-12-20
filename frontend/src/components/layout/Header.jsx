import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Menu, Bell, User, Calendar, LogOut, Settings as SettingsIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import {
  checkBackendHealth,
  isBackendModelsLoading,
  getStoredAnalysesAsync,
} from "../../services/analysisService";
import { UiverseThemeToggle } from "../UiverseComponents";
import { DropdownMenu } from "../ui/DashboardKit";

export default function Header({ onToggleMobileMenu }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [backendStatus, setBackendStatus] = useState({
    status: "checking",
    mode_label: "Checking API...",
  });
  const [recentNotifications, setRecentNotifications] = useState([]);

  const [currentDate] = useState(() =>
    new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  );

  const latestBackendRef = useRef(backendStatus);

  useEffect(() => {
    let mounted = true;
    let timerId = null;
    let inFlight = false;

    const scheduleNext = (statusObj) => {
      if (!mounted) return;
      if (timerId) clearTimeout(timerId);
      const loading = isBackendModelsLoading(statusObj);
      const delayMs = loading ? 6000 : statusObj?.all_models_ready ? 60000 : 12000;
      timerId = setTimeout(checkHealth, delayMs);
    };

    async function checkHealth() {
      if (!mounted || inFlight) return;
      if (typeof document !== "undefined" && document.hidden) {
        scheduleNext(latestBackendRef.current);
        return;
      }
      inFlight = true;
      try {
        const res = await checkBackendHealth();
        if (!mounted) return;
        latestBackendRef.current = res;
        setBackendStatus(res);
        scheduleNext(res);
      } finally {
        inFlight = false;
      }
    }

    const handleVisibilityChange = () => {
      if (
        typeof document !== "undefined" &&
        !document.hidden &&
        !latestBackendRef.current?.all_models_ready
      ) {
        checkHealth();
      }
    };

    checkHealth();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      mounted = false;
      if (timerId) clearTimeout(timerId);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    getStoredAnalysesAsync()
      .then((studies) => {
        if (!mounted) return;
        setRecentNotifications(
          studies.slice(0, 3).map((s) => ({
            id: s.id,
            text: `${s.id} (${s.anatomicalRegion}): ${s.studyAbnormality} • ${s.reviewStatus}`,
            time: new Date(s.date).toLocaleDateString(),
            link: `/results/${s.id}`,
          }))
        );
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  const routeTitles = {
    "/doctor/dashboard": "Doctor Clinical Dashboard",
    "/patient/dashboard": "Patient Health Portal",
    "/researcher/dashboard": "Researcher Validation Workspace",
    "/xray-upload": "X-Ray Upload & Inference Studio",
    "/analytics": "Model Performance Analytics",
    "/reports": "Diagnostic Reports Archive",
    "/doctor/review": "Clinical Verification Queue",
    "/compare": "X-Ray Image Comparison",
    "/dataset": "Stanford MURA Dataset Explorer",
    "/methodology": "Experimental Methodology",
    "/about": "Platform Documentation",
    "/profile": "User Profile",
    "/settings": "Platform & Inference Settings",
    "/portal": "Research Overview",
  };

  const currentTitle =
    routeTitles[location.pathname] ||
    (location.pathname.startsWith("/analysis/")
      ? "AI Inference Progress"
      : location.pathname.startsWith("/results/")
      ? "Analysis & Localization Results"
      : "FractureAI");

  return (
    <header className="sticky top-0 z-30 h-20 bg-[var(--bg-header)] backdrop-blur-md border-b border-[var(--border-subtle)] px-4 sm:px-6 transition-colors">
      <div className="h-full flex items-center justify-between gap-3">
        {/* Left: Mobile drawer trigger + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleMobileMenu}
            className="min-w-[44px] min-h-[44px] p-2 rounded-xl text-[var(--text-primary)] hover:bg-[#178582]/12 lg:hidden cursor-pointer flex items-center justify-center"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[#178582] font-semibold hidden sm:inline">
                FractureAI
              </span>
              <span className="text-[var(--text-muted)] text-xs hidden sm:inline">/</span>
              <h1 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight truncate">
                {currentTitle}
              </h1>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] hidden md:block">
              AI-Assisted Musculoskeletal Radiograph Decision Support
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)]">
            <Calendar className="w-3.5 h-3.5 text-[#BFA181]" />
            <span>{currentDate}</span>
          </div>

          <Link
            to="/settings"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[#178582]/50 text-xs font-mono transition-colors"
            title={backendStatus.message || backendStatus.mode_label}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus.inference_ready
                  ? "bg-[#178582]"
                  : isBackendModelsLoading(backendStatus)
                  ? "bg-[#178582] animate-pulse"
                  : "bg-[#D97706]"
              }`}
            />
            <span className="text-[var(--text-primary)] text-[11px]">
              {backendStatus.status === "checking"
                ? "Checking AI..."
                : backendStatus.inference_ready
                ? `${backendStatus.inference_source || "AI"} Ready`
                : isBackendModelsLoading(backendStatus)
                ? "Models Initializing"
                : backendStatus.server_online
                ? "AI Unavailable"
                : backendStatus.is_waking_up
                ? "Space Waking..."
                : "API Offline"}
            </span>
          </Link>

          <UiverseThemeToggle isDark={isDark} onToggle={toggleTheme} />

          {/* Notifications Dropdown */}
          <DropdownMenu
            trigger={
              <button
                type="button"
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[#178582] hover:border-[#178582]/50 transition-colors relative cursor-pointer"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4" />
                {recentNotifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#178582]" />
                )}
              </button>
            }
          >
            <div className="px-2 py-1.5 border-b border-[var(--border-subtle)] mb-1.5">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Recent Study Activity
              </span>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {recentNotifications.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] px-2 py-3">
                  No recent studies recorded.
                </p>
              ) : (
                recentNotifications.map((n) => (
                  <Link
                    key={n.id}
                    to={n.link}
                    className="block p-2.5 rounded-xl bg-[var(--bg-surface-alt)] hover:bg-[#178582]/10 border border-[var(--border-subtle)] text-xs transition-colors"
                  >
                    <p className="text-[var(--text-primary)] leading-snug">{n.text}</p>
                    <span className="text-[10px] font-mono text-[#178582] mt-1 block">
                      {n.time}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </DropdownMenu>

          {/* Profile Menu Dropdown */}
          <DropdownMenu
            trigger={
              <button
                type="button"
                className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[#178582]/50 transition-all cursor-pointer"
                aria-label="Open profile menu"
              >
                <div className="w-7 h-7 rounded-lg bg-[#178582] text-white flex items-center justify-center text-xs font-bold">
                  {user?.avatar || (user?.name || "FR").slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left">
                  <span className="text-xs font-semibold text-[var(--text-primary)] block leading-none">
                    {user?.name?.split(" ")[0] || "User"}
                  </span>
                  <span className="text-[10px] font-mono text-[#178582] dark:text-[#BFA181] leading-none mt-1 block">
                    {user?.role || "Doctor"}
                  </span>
                </div>
              </button>
            }
          >
            <div className="px-3 py-2 border-b border-[var(--border-subtle)] mb-1">
              <p className="text-xs font-bold text-[var(--text-primary)] truncate">{user?.name}</p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">{user?.email}</p>
            </div>
            <Link
              to="/profile"
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[var(--text-secondary)] hover:bg-[#178582]/10 hover:text-[var(--text-primary)]"
            >
              <User className="w-4 h-4 text-[#178582]" />
              <span>Profile Details</span>
            </Link>
            <Link
              to="/settings"
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[var(--text-secondary)] hover:bg-[#178582]/10 hover:text-[var(--text-primary)]"
            >
              <SettingsIcon className="w-4 h-4 text-[#BFA181]" />
              <span>Inference Settings</span>
            </Link>
            <div className="my-1 border-t border-[var(--border-subtle)]" />
            <button
              onClick={async () => {
                await logout();
                navigate("/login", { replace: true });
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#DC2626] hover:bg-[#DC2626]/10 flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
