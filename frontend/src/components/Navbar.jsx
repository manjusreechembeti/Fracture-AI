import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Activity, Menu, X, ArrowRight, LogOut, LayoutDashboard } from "lucide-react";
import { useAuth, getDashboardRouteForRole } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { UiverseThemeToggle, PulseButton } from "./UiverseComponents";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLanding = location.pathname === "/";
  const dashboardRoute = getDashboardRouteForRole(user?.role);

  const sectionLinks = [
    { label: "Product", href: "#product" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Features", href: "#features" },
    { label: "AI Technology", href: "#technology" },
    { label: "Research", href: "#validation" },
  ];

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 sm:h-20 gap-4">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-[#0A1828] border border-[#BFA181]/45 flex items-center justify-center shadow-sm group-hover:border-[#178582] transition-colors">
              <Activity className="w-5 h-5 text-[#178582]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-[var(--text-primary)]">
                  Fracture<span className="text-[#178582]">AI</span>
                </span>
                <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#BFA181]/16 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/40">
                  CLINICAL AI
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] hidden md:block">
                Musculoskeletal Radiograph Intelligence
              </p>
            </div>
          </Link>

          {/* Desktop Section Links (Landing) */}
          {isLanding && (
            <nav className="hidden lg:flex items-center gap-6" aria-label="Landing Navigation">
              {sectionLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[#178582] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}

          {/* Desktop Controls */}
          <div className="hidden sm:flex items-center gap-3">
            <UiverseThemeToggle isDark={isDark} onToggle={toggleTheme} />

            {isAuthenticated && user ? (
              <div className="flex items-center gap-2.5 pl-2 border-l border-[var(--border-subtle)]">
                <Link to={dashboardRoute}>
                  <PulseButton variant="primary" size="sm">
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>{user.role} Workspace</span>
                  </PulseButton>
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[#DC2626] hover:border-[#DC2626]/40 transition-colors cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:text-[#178582] transition-colors"
                >
                  Sign In
                </Link>
                <Link to="/register">
                  <PulseButton variant="primary" size="sm">
                    <span>Get Started</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </PulseButton>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex sm:hidden items-center gap-2">
            <UiverseThemeToggle isDark={isDark} onToggle={toggleTheme} />
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-3">
          {isLanding && (
            <div className="grid grid-cols-2 gap-2 pb-2 border-b border-[var(--border-subtle)]">
              {sectionLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[#178582]/10 hover:text-[#178582]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          )}

          {isAuthenticated && user ? (
            <div className="space-y-2">
              <Link
                to={dashboardRoute}
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full"
              >
                <PulseButton variant="primary" className="w-full">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Open {user.role} Workspace</span>
                </PulseButton>
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#DC2626]/35 text-xs font-semibold text-[#DC2626] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <PulseButton variant="secondary" className="w-full" size="sm">
                  Sign In
                </PulseButton>
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                <PulseButton variant="primary" className="w-full" size="sm">
                  Get Started
                </PulseButton>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
