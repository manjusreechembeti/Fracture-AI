import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Activity } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import ThreeUIBackground from "../components/ThreeUIBackground";
import { PulseButton, UiverseInput, UiverseThemeToggle } from "../components/UiverseComponents";

export default function ForgotPassword() {
  const { isDark, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between relative overflow-hidden">
      <ThreeUIBackground variant="subtle" density="subtle" showScanLine={false} />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 flex items-center justify-between">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#178582] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sign In</span>
        </Link>
        <UiverseThemeToggle isDark={isDark} onToggle={toggleTheme} />
      </div>

      <main className="relative z-10 flex-1 flex items-center justify-center max-w-md mx-auto w-full px-4 py-8">
        <div className="fracture-card w-full p-6 sm:p-8 rounded-3xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0A1828] border border-[#BFA181]/45 flex items-center justify-center mx-auto">
              <Activity className="w-6 h-6 text-[#178582]" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Reset Access Credentials
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter your registered email address to request password recovery instructions.
            </p>
          </div>

          {submitted ? (
            <div className="p-5 rounded-2xl bg-[#178582]/10 border border-[#178582]/35 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#178582] mx-auto" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Recovery Request Recorded
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                If an account exists for{" "}
                <strong className="text-[#178582]">{email}</strong>, password recovery instructions
                will be dispatched. Note: In local prototype mode without an email server, you may
                also sign in using the verified demo credentials on the login page.
              </p>
              <div className="pt-2">
                <Link to="/login" className="block">
                  <PulseButton variant="primary" className="w-full">
                    <ArrowLeft className="w-4 h-4" />
                    <span>Return to Sign In</span>
                  </PulseButton>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/35 text-[#DC2626] text-xs flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <UiverseInput
                label="Email Address"
                id="resetEmail"
                type="email"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="doctor@hospital.org"
                required
              />

              <PulseButton type="submit" variant="primary" size="lg" className="w-full">
                <span>Send Recovery Instructions</span>
              </PulseButton>

              <div className="text-center pt-3 border-t border-[var(--border-subtle)]">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#178582] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 py-3 px-4 text-center text-[11px] text-[var(--text-muted)]">
        FractureAI Password Recovery Service
      </footer>
    </div>
  );
}
