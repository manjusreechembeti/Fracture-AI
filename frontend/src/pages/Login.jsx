import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Activity,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Layers,
  Cpu,
  BarChart2,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { useAuth, getDashboardRouteForRole } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import ThreeUIBackground from "../components/ThreeUIBackground";
import ThreeUIHeroVisual from "../components/ThreeUIHeroVisual";
import { SplitText, DecryptedText } from "../components/ReactBitsText";
import {
  PulseButton,
  UiverseInput,
  UiverseRoleSwitch,
  UiverseThemeToggle,
} from "../components/UiverseComponents";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, user, demoAccounts } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [selectedRole, setSelectedRole] = useState("Doctor");
  const [identifier, setIdentifier] = useState("doctor@hospital.org");
  const [password, setPassword] = useState("medical2026");
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const defaultDest = getDashboardRouteForRole(user.role);
      const from = location.state?.from?.pathname;
      navigate(from && from !== "/login" ? from : defaultDest, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location]);

  const handleRoleChange = (nextRole) => {
    setSelectedRole(nextRole);
    const matchingDemo = demoAccounts.find((a) => a.role === nextRole);
    if (matchingDemo && demoAccounts.some((a) => a.email === identifier.trim().toLowerCase())) {
      setIdentifier(matchingDemo.email);
      setPassword(matchingDemo.password);
    }
    setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    const errors = {};

    const cleanId = identifier.trim();
    const cleanPw = password.trim();

    if (!cleanId) {
      errors.identifier = "Institutional email or username is required.";
    }
    if (!cleanPw) {
      errors.password = "Password is required.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const res = await login(cleanId, cleanPw, rememberMe, selectedRole);
      if (res.success) {
        navigate(getDashboardRouteForRole(res.user.role), { replace: true });
      } else {
        setErrorMessage(res.error || "Authentication failed. Please verify your credentials.");
      }
    } catch (_) {
      setErrorMessage("Unable to connect to the authentication service.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (account) => {
    setIdentifier(account.email);
    setPassword(account.password);
    setSelectedRole(account.role || "Doctor");
    setFieldErrors({});
    setErrorMessage("");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between relative overflow-hidden">
      <ThreeUIBackground variant="hero" density="normal" showScanLine={true} />

      {/* Top minimal navigation bar */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#178582] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to FractureAI</span>
        </Link>
        <UiverseThemeToggle isDark={isDark} onToggle={toggleTheme} />
      </div>

      <main className="relative z-10 flex-1 flex items-center justify-center max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Panel: Medical Imaging Showcase */}
          <div className="hidden lg:flex lg:col-span-6 fracture-card rounded-3xl p-8 xl:p-10 flex-col justify-between relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0A1828] border border-[#BFA181]/45 flex items-center justify-center">
                  <Activity className="w-6 h-6 text-[#178582]" />
                </div>
                <div>
                  <span className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    Fracture<span className="text-[#178582]">AI</span>
                  </span>
                  <p className="text-[11px] font-mono text-[#BFA181]">
                    CLINICAL IMAGING WORKSPACE
                  </p>
                </div>
              </div>

              <SplitText
                text="Intelligent musculoskeletal triage and localization."
                highlightText="triage"
                delay={20}
                as="h2"
                className="text-2xl xl:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] leading-snug pt-2"
              />
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-md">
                Sign in to access role-calibrated radiology review queues, patient study portals, or
                Stanford MURA and YOLOv7 comparative validation metrics.
              </p>
            </div>

            <div className="py-4 flex flex-col items-center justify-center">
              <ThreeUIHeroVisual size={220} />
              <DecryptedText
                text="3D CORTICAL BONE LATTICE • THREEUI"
                className="text-[10px] tracking-widest text-[#178582] dark:text-[#BFA181] mt-2"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                <Layers className="w-4 h-4 text-[#178582] mb-1" />
                <span className="text-xs font-bold block text-[var(--text-primary)]">
                  Multi-Model
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">4 AI Backbones</span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                <Cpu className="w-4 h-4 text-[#BFA181] mb-1" />
                <span className="text-xs font-bold block text-[var(--text-primary)]">
                  YOLOv7 Boxes
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">92% Specificity</span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                <BarChart2 className="w-4 h-4 text-[#178582] mb-1" />
                <span className="text-xs font-bold block text-[var(--text-primary)]">
                  MURA Data
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">40,005 X-Rays</span>
              </div>
            </div>
          </div>

          {/* Right Panel: High-Contrast Login Card */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <div className="fracture-card w-full max-w-lg rounded-3xl p-6 sm:p-8 lg:p-10 space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono text-[#178582] dark:text-[#BFA181] uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Role-Aware Portal Sign In</span>
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Sign in to FractureAI
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  Select your workspace role and enter your credentials to continue.
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                  Active Workspace Role
                </span>
                <UiverseRoleSwitch role={selectedRole} onChange={handleRoleChange} />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/35 text-[#DC2626] text-xs flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <UiverseInput
                  label="Email or Username"
                  id="loginIdentifier"
                  type="text"
                  icon={Mail}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="doctor@hospital.org"
                  error={fieldErrors.identifier}
                  required
                />

                <UiverseInput
                  label="Password"
                  id="loginPassword"
                  type="password"
                  icon={Lock}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  error={fieldErrors.password}
                  required
                />

                <div className="flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-secondary)] select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#178582] cursor-pointer"
                    />
                    <span>Remember me</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="font-semibold text-[#178582] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <PulseButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full"
                >
                  <span>{isSubmitting ? "Signing In..." : `Sign In as ${selectedRole}`}</span>
                  <ArrowRight className="w-4 h-4" />
                </PulseButton>
              </form>

              {/* Verified Demo Quick-Fill Credentials */}
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Demo Credentials (Click to Quick-Fill)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => handleQuickFill(acc)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        identifier.toLowerCase() === acc.email.toLowerCase()
                          ? "border-[#178582] bg-[#178582]/10"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:border-[#BFA181]/60"
                      }`}
                    >
                      <span className="text-[10px] font-mono uppercase font-bold text-[#178582] block">
                        {acc.role}
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-primary)] block truncate mt-0.5">
                        {acc.name}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] block truncate">
                        {acc.username} / {acc.password}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-center text-xs text-[var(--text-secondary)] pt-2">
                New to FractureAI?{" "}
                <Link to="/register" className="font-semibold text-[#178582] hover:underline">
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 py-3 px-4 text-center text-[11px] text-[var(--text-muted)]">
        FractureAI Clinical Decision-Support &amp; Research Platform &bull; Outputs require
        qualified physician review.
      </footer>
    </div>
  );
}
