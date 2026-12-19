import React, { useState } from "react";
import { Sun, Moon, CheckCircle2, AlertCircle, Info, X, Eye, EyeOff } from "lucide-react";

/**
 * Uiverse-adapted Interactive Action Button
 * Brand tokens: Turquoise (#178582), Dark Classic Blue (#0A1828), Champagne Gold (#BFA181).
 */
export function PulseButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
  variant = "primary",
  size = "md",
  ...props
}) {
  const sizes = {
    sm: "px-3.5 py-2 text-xs rounded-lg",
    md: "px-5 py-2.5 text-sm rounded-xl",
    lg: "px-6 py-3 text-sm rounded-xl",
  };

  const variants = {
    primary:
      "bg-[#178582] hover:bg-[#136D6A] text-white border border-[#BFA181]/35 shadow-[0_8px_20px_-6px_rgba(23,133,130,0.45)] hover:shadow-[0_10px_24px_-6px_rgba(23,133,130,0.6)]",
    secondary:
      "bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-alt)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[#178582]/60 shadow-sm",
    outline:
      "bg-transparent border border-[#178582] text-[#178582] hover:bg-[#178582]/10",
    gold:
      "bg-[#BFA181]/15 hover:bg-[#BFA181]/25 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/50",
    danger:
      "bg-[#DC2626]/12 text-[#DC2626] border border-[#DC2626]/40 hover:bg-[#DC2626]/20",
    ghost:
      "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#178582]/10",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`uiverse-pulse-btn inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none active:scale-[0.98] ${
        sizes[size] || sizes.md
      } ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

/**
 * Uiverse-adapted Concentric Medical Radar Scanner Loader
 */
export function RadarLoader({ message = "Processing Radiograph..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-8">
      <div className="relative w-20 h-20 rounded-full border-2 border-[#178582]/40 bg-[#0A1828] flex items-center justify-center overflow-hidden shadow-[0_0_24px_rgba(23,133,130,0.28)]">
        <div className="absolute w-14 h-14 rounded-full border border-[#178582]/30" />
        <div className="absolute w-8 h-8 rounded-full border border-[#BFA181]/35" />
        <div className="absolute w-2.5 h-2.5 rounded-full bg-[#BFA181] shadow-[0_0_10px_rgba(191,161,129,0.85)]" />
        <div
          className="absolute inset-0 origin-center animate-radar-sweep"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(23, 133, 130, 0.55) 360deg)",
          }}
        />
      </div>
      <p className="text-xs font-mono font-medium text-[#178582] dark:text-[#BFA181] tracking-wide">
        {message}
      </p>
    </div>
  );
}

/**
 * React Bits / Uiverse SpotlightCard
 * Tracks cursor radial glow in Turquoise (#178582) with clean Light & Dark surface contrast.
 */
export function SpotlightCard({ children, className = "", onClick }) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`fracture-card relative overflow-hidden rounded-2xl p-5 sm:p-6 ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(360px circle at ${position.x}px ${position.y}px, rgba(23, 133, 130, 0.14), transparent 75%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Uiverse-adapted Theme Switch Toggle (Dark Classic Blue / Clinical Light)
 */
export function UiverseThemeToggle({ isDark, onToggle }) {
  return (
    <button
      onClick={onToggle}
      type="button"
      role="switch"
      aria-checked={!isDark}
      className="relative flex items-center justify-between w-14 h-8 p-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-gold)] cursor-pointer transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#178582]/50 shrink-0"
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      <Moon className="w-3.5 h-3.5 text-[#BFA181] ml-1" />
      <Sun className="w-3.5 h-3.5 text-[#178582] mr-1" />
      <div
        className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-[#178582] shadow-md transition-transform duration-300 ease-in-out flex items-center justify-center ${
          isDark ? "translate-x-0" : "translate-x-6"
        }`}
      >
        {isDark ? (
          <Moon className="w-3.5 h-3.5 text-white" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-white" />
        )}
      </div>
    </button>
  );
}

/**
 * Uiverse-adapted Medical Form Input with optional password visibility control
 */
export function UiverseInput({
  label,
  id,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  hint,
  icon: Icon,
  required = false,
  className = "",
  disabled = false,
  ...props
}) {
  const [revealPassword, setRevealPassword] = useState(false);
  const isPassword = type === "password";
  const effectiveType = isPassword ? (revealPassword ? "text" : "password") : type;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[var(--text-primary)] tracking-tight"
        >
          {label} {required && <span className="text-[#DC2626]">*</span>}
        </label>
      )}
      <div className="relative rounded-xl">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          id={id}
          type={effectiveType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`w-full py-2.5 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border transition-all outline-none focus:ring-2 ${
            error
              ? "border-[#DC2626] focus:ring-[#DC2626]/25"
              : "border-[var(--border-subtle)] focus:border-[#178582] focus:ring-[#178582]/25"
          } ${Icon ? "pl-10" : "pl-3.5"} ${isPassword ? "pr-10" : "pr-3.5"} disabled:opacity-60`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealPassword((prev) => !prev)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)] hover:text-[#178582] transition-colors cursor-pointer"
            aria-label={revealPassword ? "Hide password" : "Show password"}
          >
            {revealPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {hint && !error && (
        <p className="text-[11px] text-[var(--text-muted)]">{hint}</p>
      )}
      {error && (
        <p className="text-xs text-[#DC2626] flex items-center gap-1 mt-1" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Uiverse-adapted 3-Role Segmented Switch (Doctor | Patient | Researcher)
 */
export function UiverseRoleSwitch({ role, onChange, className = "" }) {
  const roles = [
    { id: "Doctor", label: "Doctor" },
    { id: "Patient", label: "Patient" },
    { id: "Researcher", label: "Researcher" },
  ];

  return (
    <div
      className={`grid grid-cols-3 p-1 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] w-full ${className}`}
      role="tablist"
      aria-label="User Role Selection"
    >
      {roles.map((r) => {
        const active = role === r.id;
        return (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(r.id)}
            className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer ${
              active
                ? "bg-[#178582] text-white shadow-sm"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {r.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Functional Status Indicator Badge
 */
export function StatusBadge({ status, size = "md" }) {
  const styles = {
    normal: "bg-[#15803D]/12 text-[#16A34A] border-[#16A34A]/35",
    abnormal: "bg-[#DC2626]/12 text-[#DC2626] border-[#DC2626]/35",
    warning: "bg-[#D97706]/12 text-[#D97706] border-[#D97706]/35",
    pending: "bg-[#D97706]/12 text-[#D97706] border-[#D97706]/35",
    reviewed: "bg-[#178582]/15 text-[#178582] border-[#178582]/40",
    "follow-up recommended": "bg-[#DC2626]/12 text-[#DC2626] border-[#DC2626]/35",
    triage: "bg-[#178582]/15 text-[#178582] border-[#178582]/40",
    completed: "bg-[#178582]/15 text-[#178582] border-[#178582]/40",
    processing: "bg-[#BFA181]/18 text-[#BFA181] border-[#BFA181]/45",
    neutral: "bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  };

  const key = status?.toLowerCase() || "neutral";
  const currentStyle = styles[key] || styles.neutral;
  const padding = size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-semibold border whitespace-nowrap ${padding} ${currentStyle}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status?.toUpperCase()}
    </span>
  );
}

/**
 * Uiverse-adapted Toast Notification
 */
export function Toast({ title, message, type = "info", onClose }) {
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />,
    error: <AlertCircle className="w-4 h-4 text-[#DC2626]" />,
    warning: <AlertCircle className="w-4 h-4 text-[#D97706]" />,
    info: <Info className="w-4 h-4 text-[#178582]" />,
  };

  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 flex items-start gap-3 p-4 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface)] shadow-2xl max-w-sm transition-all duration-300"
    >
      <div className="pt-0.5 shrink-0">{icons[type] || icons.info}</div>
      <div className="flex-1 text-left">
        {title && <h4 className="text-xs font-bold text-[var(--text-primary)]">{title}</h4>}
        <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">{message}</p>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
          aria-label="Close notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
