import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  Plus, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Lock, 
  Mail, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2, 
  Info, 
  Activity, 
  Cpu, 
  Sparkles,
  HelpCircle,
  X,
  UserCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, demoAccounts } = useAuth();

  const [identifier, setIdentifier] = useState("researcher@mura-ai.org");
  const [password, setPassword] = useState("mura2026");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // If already authenticated, redirect to /dashboard
  useEffect(() => {
    if (isAuthenticated) {
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const cleanId = identifier.trim();
    const cleanPw = password.trim();

    if (!cleanId) {
      setErrorMessage("Please enter your institutional email or research username.");
      return;
    }

    if (!cleanPw) {
      setErrorMessage("Please enter your access password.");
      return;
    }

    // Basic format check if contains @
    if (cleanId.includes("@") && !/\S+@\S+\.\S+/.test(cleanId)) {
      setErrorMessage("Please enter a valid email format (e.g., name@institution.org).");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login(cleanId, cleanPw, rememberMe);
      if (res.success) {
        const destination = location.state?.from?.pathname || "/dashboard";
        navigate(destination, { replace: true });
      } else {
        setErrorMessage(res.error || "Authentication failed. Check your credentials.");
      }
    } catch (err) {
      setErrorMessage("Unable to connect to the authentication service.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (account) => {
    setIdentifier(account.email);
    setPassword(account.password);
    setErrorMessage("");
  };

  return (
    <div className="min-h-screen bg-[#0c1519] text-[#f1f5f9] flex flex-col justify-between relative overflow-hidden font-sans">

      {/* ====================================================================
          BACKGROUND MEDICAL RADIOGRAPH & SCANNING GRID (No Purple)
          ==================================================================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {/* Subtle grid mesh */}
        <div 
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #14b8a6 1px, transparent 0)`,
            backgroundSize: "28px 28px"
          }}
        />

        {/* Ambient Teal Radial Glows */}
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[#00a884]/15 blur-[120px]" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 rounded-full bg-[#14b8a6]/10 blur-[130px]" />
        <div className="absolute -bottom-20 left-1/3 w-80 h-80 rounded-full bg-[#00a884]/10 blur-[100px]" />

        {/* Subtle Horizontal Medical Scanning Laser Line */}
        <div className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#00a884]/40 to-transparent top-1/4 animate-pulse opacity-70" />
      </div>

      {/* ====================================================================
          TOP CLINICAL BRANDING HEADER
          ==================================================================== */}
      <header className="relative z-10 w-full px-6 py-5 border-b border-[#14b8a6]/15 bg-[#091114]/80 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#00a884] flex items-center justify-center text-white font-bold text-xl shadow-[0_0_18px_rgba(0,168,132,0.45)]">
            <Plus className="w-5 h-5 stroke-[3]" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight leading-tight flex items-center gap-2">
              <span>X-ray AI Comparison</span>
              <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00a884]/20 text-[#5eead4] border border-[#00a884]/30 font-semibold">
                RESEARCH WORKSTATION
              </span>
            </h1>
            <p className="text-[11px] text-[#94a3b8] leading-none hidden md:block mt-0.5">
              Comparative Evaluation of Open-Source AI Models for Bone Abnormality Classification & Fracture Detection
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#94a3b8]">
          <span className="flex items-center gap-1.5 font-mono text-[11px] bg-[#132227] px-3 py-1.5 rounded-lg border border-[#14b8a6]/20">
            <span className="w-2 h-2 rounded-full bg-[#10b981] animate-ping" />
            <span className="text-[#f1f5f9] font-semibold">MURA v1.1 Dataset</span>
          </span>
        </div>
      </header>

      {/* ====================================================================
          MAIN LOGIN WORKSPACE CONTAINER
          ==================================================================== */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md sm:max-w-lg space-y-6">

          {/* Login Card */}
          <div className="bg-[#132227]/90 backdrop-blur-xl border border-[#14b8a6]/25 rounded-2xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">

            {/* Header / Icon */}
            <div className="text-center mb-6">
              <div className="inline-flex w-12 h-12 rounded-2xl bg-[#00a884]/15 border border-[#00a884]/30 items-center justify-center text-[#00a884] mb-3 shadow-[0_0_15px_rgba(0,168,132,0.2)]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#f1f5f9]">
                Clinical Researcher Sign In
              </h2>
              <p className="text-xs text-[#94a3b8] mt-1">
                Access the dual-model inference workstation (DenseNet-169 & YOLOv7 ONNX)
              </p>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#ef4444]/15 border border-[#ef4444]/30 text-xs text-[#fca5a5] flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ef4444]" />
                <div className="flex-1 font-medium">{errorMessage}</div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Identifier Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#f1f5f9] flex items-center justify-between">
                  <span>Institutional Email / Username</span>
                  <span className="text-[10px] text-[#94a3b8] font-mono">e.g. researcher@mura-ai.org</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="Enter research email or username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0c1519] border border-[#14b8a6]/30 text-xs text-[#f1f5f9] placeholder-[#64748b] focus:outline-none focus:border-[#00a884] focus:ring-1 focus:ring-[#00a884] transition-all"
                    autoComplete="username"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#f1f5f9]">
                    Security Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[11px] text-[#00a884] hover:text-[#5eead4] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#0c1519] border border-[#14b8a6]/30 text-xs text-[#f1f5f9] placeholder-[#64748b] focus:outline-none focus:border-[#00a884] focus:ring-1 focus:ring-[#00a884] transition-all font-mono"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94a3b8] hover:text-[#f1f5f9] transition-colors cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded bg-[#0c1519] border-[#14b8a6]/30 text-[#00a884] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#00a884]"
                  />
                  <span className="text-xs text-[#94a3b8]">Remember this workstation</span>
                </label>
                <span className="text-[10px] text-[#00a884] font-mono font-medium">Session: 30 days</span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 h-11 rounded-xl bg-[#00a884] hover:bg-[#008f70] disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(0,168,132,0.35)] hover:shadow-[0_4px_25px_rgba(0,168,132,0.5)] transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    <span>Verifying Clinical Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Workstation</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Credentials Section */}
            <div className="mt-6 pt-5 border-t border-[#14b8a6]/15">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#00a884]" />
                  <span>Verified Demo Accounts</span>
                </span>
                <span className="text-[10px] text-[#5eead4]">Click to auto-fill</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleQuickFill(acc)}
                    className="p-2.5 rounded-lg bg-[#0c1519] hover:bg-[#0f2327] border border-[#14b8a6]/25 hover:border-[#00a884] text-left transition-all cursor-pointer group"
                  >
                    <span className="text-[11px] font-bold text-[#f1f5f9] block group-hover:text-[#5eead4] truncate">
                      {acc.name.split(" ")[1] || acc.name}
                    </span>
                    <span className="text-[9px] text-[#94a3b8] block truncate">{acc.role}</span>
                    <span className="text-[9px] font-mono text-[#00a884] block mt-0.5 truncate">
                      pw: {acc.password}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Academic Notice Box */}
            <div className="mt-5 p-3 rounded-xl bg-[#0c2226] border border-[#14b8a6]/20 text-[10px] leading-relaxed text-[#5eead4] flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#00a884]" />
              <p>
                <strong>Academic Prototype Notice:</strong> Frontend and local demo authentication is designed for research inspection and peer review. For clinical PACS integration, configure institutional OAuth2/SAML.
              </p>
            </div>

          </div>

          {/* Security & Citation Badge */}
          <div className="text-center text-[11px] text-[#64748b] space-y-1">
            <p>Stanford MURA Upper Extremity Radiographs (N = 40,005)</p>
            <p>DenseNet-169 Sensitivity: 88% • YOLOv7 ONNX Specificity: 92% • McNemar P = 0.55</p>
          </div>

        </div>
      </main>

      {/* ====================================================================
          FOOTER
          ==================================================================== */}
      <footer className="relative z-10 px-6 py-4 border-t border-[#14b8a6]/15 bg-[#091114]/80 text-[11px] text-[#64748b] flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          &copy; {new Date().getFullYear()} X-ray AI Comparison. Published in <em>Journal of Medical Artificial Intelligence</em> (JMAI 2026).
        </div>
        <div className="flex items-center gap-4 text-[#94a3b8]">
          <span>Stanford ML Group Baseline</span>
          <span>•</span>
          <span>GRAZPEDWRI-DX YOLOv7</span>
        </div>
      </footer>

      {/* ====================================================================
          FORGOT PASSWORD MODAL
          ==================================================================== */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#091114] border border-[#14b8a6]/30 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#14b8a6]/20 pb-3">
              <div className="flex items-center gap-2 text-[#00a884] font-bold text-sm">
                <HelpCircle className="w-5 h-5" />
                <span>Password Reset & Recovery</span>
              </div>
              <button 
                onClick={() => setShowForgotModal(false)}
                className="text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-[#94a3b8]">
              <p>
                In this local development and research environment, credentials are authenticated using institutional demo accounts:
              </p>
              <div className="p-3 rounded-lg bg-[#0c1519] border border-[#14b8a6]/20 font-mono space-y-1.5 text-[11px]">
                <div className="text-[#5eead4]"><strong>Default Research User:</strong> researcher@mura-ai.org</div>
                <div className="text-[#f1f5f9]"><strong>Password:</strong> mura2026</div>
                <div className="text-[#94a3b8] text-[10px] pt-1">Alternative: doctor@hospital.org / medical2026</div>
              </div>
              <p>
                To configure custom users or integrate institutional Active Directory / LDAP, modify <code className="text-[#00a884]">backend/app.py</code> under <code className="text-[#00a884]">DEMO_USERS</code>.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setIdentifier("researcher@mura-ai.org");
                  setPassword("mura2026");
                  setShowForgotModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#00a884] text-white text-xs font-semibold cursor-pointer"
              >
                Auto-fill & Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
