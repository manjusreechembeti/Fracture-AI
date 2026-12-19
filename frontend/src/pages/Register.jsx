import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  User,
  Mail,
  Lock,
  Building,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Stethoscope,
  Microscope,
  Hash,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import ThreeUIBackground from "../components/ThreeUIBackground";
import {
  PulseButton,
  UiverseInput,
  UiverseRoleSwitch,
  UiverseThemeToggle,
} from "../components/UiverseComponents";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [role, setRole] = useState("Doctor");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Minimal role-specific fields (no unnecessary personal/medical info)
  const [institution, setInstitution] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [researchFocus, setResearchFocus] = useState("");
  const [patientId, setPatientId] = useState("");

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    const errors = {};

    if (!fullName.trim()) {
      errors.fullName = "Full name is required.";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (password.length < 6) {
      errors.password = "Password must be at least 6 characters long.";
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    if (!agreeTerms) {
      setErrorMessage("Please acknowledge the clinical decision-support and research notice.");
    }

    if (Object.keys(errors).length > 0 || !agreeTerms) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const res = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        institution: institution.trim(),
        specialty: role === "Doctor" ? specialty.trim() : undefined,
        researchFocus: role === "Researcher" ? researchFocus.trim() : undefined,
        patientId: role === "Patient" ? patientId.trim() : undefined,
      });

      if (res.success) {
        setSuccessMessage("Account created successfully. Redirecting to sign in...");
        setTimeout(() => navigate("/login"), 1200);
      } else {
        setErrorMessage(res.error || "Unable to complete registration.");
      }
    } catch (_) {
      setErrorMessage("An unexpected error occurred during registration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between relative overflow-hidden">
      <ThreeUIBackground variant="subtle" density="subtle" showScanLine={false} />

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

      <main className="relative z-10 flex-1 flex items-center justify-center max-w-2xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="fracture-card w-full rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0A1828] border border-[#BFA181]/45 flex items-center justify-center mx-auto">
              <Activity className="w-6 h-6 text-[#178582]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Create Fracture<span className="text-[#178582]">AI</span> Account
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              Select your role to configure your clinical, patient, or research workspace.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block text-center">
              Select Account Role
            </span>
            <UiverseRoleSwitch role={role} onChange={setRole} />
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

          {successMessage && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/35 text-[#16A34A] text-xs flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <UiverseInput
                label="Full Name"
                id="regFullName"
                type="text"
                icon={User}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={
                  role === "Doctor"
                    ? "Dr. Alex Morgan"
                    : role === "Researcher"
                    ? "Dr. Sarah Jenkins"
                    : "James Miller"
                }
                error={fieldErrors.fullName}
                required
              />

              <UiverseInput
                label="Email Address"
                id="regEmail"
                type="email"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@institution.org"
                error={fieldErrors.email}
                required
              />
            </div>

            {/* Role-specific fields */}
            {role === "Doctor" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <UiverseInput
                  label="Clinical Specialty"
                  id="regSpecialty"
                  type="text"
                  icon={Stethoscope}
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Orthopedics / Radiology"
                />
                <UiverseInput
                  label="Hospital / Clinic"
                  id="regInstitution"
                  type="text"
                  icon={Building}
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="University Hospital"
                />
              </div>
            )}

            {role === "Researcher" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <UiverseInput
                  label="Research Focus"
                  id="regFocus"
                  type="text"
                  icon={Microscope}
                  value={researchFocus}
                  onChange={(e) => setResearchFocus(e.target.value)}
                  placeholder="Musculoskeletal Computer Vision"
                />
                <UiverseInput
                  label="Research Institution / Lab"
                  id="regLab"
                  type="text"
                  icon={Building}
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Medical AI Research Lab"
                />
              </div>
            )}

            {role === "Patient" && (
              <UiverseInput
                label="Patient Reference ID (Optional)"
                id="regPatientId"
                type="text"
                icon={Hash}
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder="Leave blank to auto-assign (e.g., PT-8821)"
                hint="Only a non-identifying study code is used to match your reports."
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <UiverseInput
                label="Password"
                id="regPassword"
                type="password"
                icon={Lock}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                error={fieldErrors.password}
                required
              />

              <UiverseInput
                label="Confirm Password"
                id="regConfirmPassword"
                type="password"
                icon={Lock}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                error={fieldErrors.confirmPassword}
                required
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 rounded accent-[#178582] mt-0.5 shrink-0 cursor-pointer"
              />
              <span>
                I understand FractureAI provides AI-assisted decision-support and research outputs,
                not a confirmed medical diagnosis.
              </span>
            </label>

            <PulseButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              <span>{isSubmitting ? "Creating Account..." : `Create ${role} Account`}</span>
              <ArrowRight className="w-4 h-4" />
            </PulseButton>
          </form>

          <div className="text-center text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#178582] hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 py-3 px-4 text-center text-[11px] text-[var(--text-muted)]">
        FractureAI Clinical Decision-Support &amp; Research Platform
      </footer>
    </div>
  );
}
