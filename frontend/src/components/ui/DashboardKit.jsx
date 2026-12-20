import React, { useState, useRef, useEffect } from "react";
import { Search, ChevronDown, X, ShieldAlert, Info } from "lucide-react";
import { SpotlightCard, StatusBadge } from "../UiverseComponents";
import { CountUp } from "../ReactBitsText";

/**
 * Reusable KPI Statistics Card
 */
export function StatCard({
  label,
  value,
  suffix = "",
  decimals = 0,
  subtitle,
  icon: Icon,
  accent = "turquoise", // 'turquoise' | 'gold' | 'error' | 'warning'
  isNumeric = true,
}) {
  const accentStyles = {
    turquoise: "bg-[#178582]/14 text-[#178582] border-[#178582]/30",
    gold: "bg-[#BFA181]/16 text-[#BFA181] border-[#BFA181]/35",
    error: "bg-[#DC2626]/12 text-[#DC2626] border-[#DC2626]/30",
    warning: "bg-[#D97706]/12 text-[#D97706] border-[#D97706]/30",
  };

  return (
    <SpotlightCard className="p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
        {Icon && (
          <div className={`p-2 rounded-xl border ${accentStyles[accent] || accentStyles.turquoise}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] mt-3 font-mono">
        {isNumeric ? <CountUp to={value} decimals={decimals} suffix={suffix} /> : value}
      </div>
      {subtitle && (
        <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 font-mono truncate">
          {subtitle}
        </p>
      )}
    </SpotlightCard>
  );
}

/**
 * Reusable Analysis Study Card
 */
export function AnalysisCard({ study, actionSlot }) {
  return (
    <div className="fracture-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-bold text-[#178582]">{study.id}</span>
            <StatusBadge status={study.studyAbnormality} size="sm" />
          </div>
          <h4 className="text-sm font-bold text-[var(--text-primary)] mt-1.5 truncate">
            {study.anatomicalRegion}
          </h4>
          <p className="text-xs text-[var(--text-secondary)] truncate">
            {study.patientName} ({study.patientId})
          </p>
        </div>
        {study.imageUrl && (
          <img
            src={study.imageUrl}
            alt={study.anatomicalRegion}
            className="w-14 h-14 rounded-xl object-cover border border-[var(--border-subtle)] bg-[#0A1828] shrink-0"
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)]">
        <span>{new Date(study.date).toLocaleDateString()}</span>
        <StatusBadge status={study.reviewStatus} size="sm" />
      </div>

      {actionSlot && <div className="pt-1">{actionSlot}</div>}
    </div>
  );
}

/**
 * Reusable Responsive Data Table
 */
export function DataTable({ columns, rows, emptyState, rowKey = "id" }) {
  if (!rows || rows.length === 0) {
    return emptyState || null;
  }

  return (
    <div className="fracture-card rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              {columns.map((col) => (
                <th key={col.key} className={`py-3.5 px-4 font-semibold ${col.className || ""}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map((row) => (
              <tr
                key={row[rowKey]}
                className="hover:bg-[#178582]/6 transition-colors"
              >
                {columns.map((col) => (
                  <td key={col.key} className={`py-3.5 px-4 align-middle ${col.cellClassName || ""}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Reusable Search & Filter Bar
 */
export function SearchFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search studies, patient ID, or region...",
  filters = [],
}) {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#178582] focus:ring-2 focus:ring-[#178582]/20 transition-all"
        />
      </div>
      {filters.map((filter) => (
        <select
          key={filter.key}
          value={filter.value}
          onChange={(e) => filter.onChange(e.target.value)}
          aria-label={filter.label}
          className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] outline-none focus:border-[#178582] cursor-pointer"
        >
          {filter.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}

/**
 * Reusable Dropdown Menu
 */
export function DropdownMenu({ trigger, children, align = "right" }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleOpen = () => setOpen((o) => !o);

  const enhancedTrigger = React.isValidElement(trigger) ? (
    React.cloneElement(trigger, {
      "aria-expanded": open,
      "aria-haspopup": "menu",
      onClick: (e) => {
        trigger.props?.onClick?.(e);
        toggleOpen();
      },
    })
  ) : (
    <button
      type="button"
      onClick={toggleOpen}
      aria-expanded={open}
      aria-haspopup="menu"
    >
      {trigger}
    </button>
  );

  return (
    <div className="relative" ref={menuRef}>
      {enhancedTrigger}
      {open && (
        <div
          role="menu"
          onClick={() => setOpen(false)}
          className={`absolute ${
            align === "left" ? "left-0" : "right-0"
          } mt-2 min-w-[14rem] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] shadow-2xl p-2 z-50 transition-all duration-150`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Reusable Modal Dialog
 */
export function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = "max-w-2xl" }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A1828]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`fracture-card w-full ${maxWidth} rounded-3xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            {title && <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">{title}</h3>}
            {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[#178582]/10 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}

/**
 * Reusable Accessible Tooltip
 */
export function Tooltip({ text, children }) {
  return (
    <span className="relative inline-flex items-center group">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-[#0A1828] text-white border border-[#BFA181]/40 text-[11px] font-mono whitespace-nowrap shadow-xl z-40"
      >
        {text}
      </span>
    </span>
  );
}

/**
 * Reusable Loading Skeleton
 */
export function SkeletonCard({ lines = 3, className = "" }) {
  return (
    <div className={`fracture-card rounded-2xl p-5 space-y-3 ${className}`} aria-hidden="true">
      <div className="h-3 w-1/3 rounded uiverse-skeleton" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded uiverse-skeleton ${idx === lines - 1 ? "w-2/3" : "w-full"}`}
        />
      ))}
    </div>
  );
}

/**
 * Reusable Empty State
 */
export function EmptyState({ icon: Icon = Info, title, description, action }) {
  return (
    <div className="fracture-card rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[#178582]/12 border border-[#BFA181]/30 flex items-center justify-center text-[#178582]">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">{title}</h3>
      {description && (
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

/**
 * Reusable Chart Container Card
 */
export function ChartCard({ title, subtitle, badge, rightControl, children }) {
  return (
    <div className="fracture-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">{title}</h3>
            {badge && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#BFA181]/18 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/40">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
        </div>
        {rightControl}
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}

/**
 * Prominent Clinical Decision-Support Disclaimer Banner
 */
export function MedicalDisclaimerBanner({ compact = false }) {
  return (
    <div
      className={`rounded-2xl border border-[#BFA181]/45 bg-[#178582]/8 dark:bg-[#15283A] ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      } flex items-start gap-3.5`}
    >
      <div className="p-2 rounded-xl bg-[#BFA181]/18 text-[#BFA181] shrink-0">
        <ShieldAlert className="w-5 h-5" />
      </div>
      <div className="space-y-1 text-xs leading-relaxed">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-[var(--text-primary)]">
            Clinical Decision-Support & Research Notice
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#BFA181]/18 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/40">
            NOT A DIAGNOSIS
          </span>
        </div>
        <p className="text-[var(--text-secondary)]">
          AI predictions and localization overlays generated by FractureAI are research and
          decision-support outputs only. They do not represent a confirmed medical diagnosis and
          must be reviewed and validated by a qualified physician or radiologist.
        </p>
      </div>
    </div>
  );
}
