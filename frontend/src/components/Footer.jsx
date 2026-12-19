import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ExternalLink, Activity } from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="relative z-10 w-full border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] text-sm mt-16">
      {/* Prominent Decision-Support Disclaimer Strip */}
      <div className="border-b border-[var(--border-subtle)] bg-[#178582]/6 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-[#BFA181] shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)] font-semibold">
              Clinical Decision-Support Notice:
            </strong>{" "}
            FractureAI provides research and clinical decision-support insights only. Model
            predictions and bounding-box overlays are not a confirmed medical diagnosis and require
            review by a licensed physician or radiologist.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0A1828] border border-[#BFA181]/45 flex items-center justify-center">
                <Activity className="w-4 h-4 text-[#178582]" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-[var(--text-primary)]">
                Fracture<span className="text-[#178582]">AI</span>
              </span>
              <span className="text-[10px] font-mono text-[#BFA181] uppercase tracking-wider">
                MURA &bull; YOLOv7
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-md">
              AI-assisted musculoskeletal radiograph platform combining DenseNet-169, ResNet-50, and
              EfficientNet-B0 abnormality triage with YOLOv7 fracture localization on the Stanford
              MURA benchmark.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold mb-3">
              Platform Access
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/login" className="hover:text-[#178582] transition-colors">
                  Clinical Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#178582] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/xray-upload" className="hover:text-[#178582] transition-colors">
                  X-Ray Analysis Studio
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="hover:text-[#178582] transition-colors">
                  Benchmark Analytics
                </Link>
              </li>
              <li>
                <Link to="/dataset" className="hover:text-[#178582] transition-colors">
                  MURA Dataset Explorer
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold mb-3">
              Scientific References
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-1.5 hover:text-[#178582] transition-colors">
                <ExternalLink className="w-3.5 h-3.5 text-[#178582] shrink-0" />
                <a href="https://dx.doi.org/10.21037/jmai-2026-1-0041" target="_blank" rel="noreferrer">
                  Jalal et al., JMAI 2026
                </a>
              </li>
              <li className="flex items-center gap-1.5 hover:text-[#178582] transition-colors">
                <ExternalLink className="w-3.5 h-3.5 text-[#178582] shrink-0" />
                <a
                  href="https://stanfordmlgroup.github.io/competitions/mura/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Stanford MURA Dataset
                </a>
              </li>
              <li className="flex items-center gap-1.5 hover:text-[#178582] transition-colors">
                <ExternalLink className="w-3.5 h-3.5 text-[#178582] shrink-0" />
                <a
                  href="https://github.com/mdciri/YOLOv7-Bone-Fracture-Detection"
                  target="_blank"
                  rel="noreferrer"
                >
                  YOLOv7 Bone Fracture Model
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[var(--border-subtle)] mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <p>&copy; {CURRENT_YEAR} FractureAI Platform. All rights reserved.</p>
          <p className="font-mono text-[11px]">
            Triage Sensitivity + Confirmatory Localization Pipeline
          </p>
        </div>
      </div>
    </footer>
  );
}
