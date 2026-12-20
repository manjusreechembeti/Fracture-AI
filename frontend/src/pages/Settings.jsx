import React, { useState, useEffect } from "react";
import { Cpu, Sun, Moon, Database, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import {
  checkBackendHealth,
  isBackendModelsLoading,
  resetAnalysesStorageAsync,
  clearAnalysesStorageAsync,
} from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, UiverseThemeToggle, Toast } from "../components/UiverseComponents";

export default function Settings() {
  const { isDark, setTheme, toggleTheme } = useTheme();
  const [backendHealth, setBackendHealth] = useState(null);
  const [isCheckingBackend, setIsCheckingBackend] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const testBackend = async () => {
    setIsCheckingBackend(true);
    const res = await checkBackendHealth();
    setBackendHealth(res);
    setIsCheckingBackend(false);
  };

  useEffect(() => {
    testBackend();
  }, []);

  const handleResetDemoData = async () => {
    try {
      await resetAnalysesStorageAsync();
      setToastMessage({
        title: "Sample Studies Restored",
        message: "Seeded Stanford MURA reference studies into IndexedDB storage.",
        type: "success",
      });
    } catch (err) {
      setToastMessage({
        title: "Restore Failed",
        message: err?.message || "Could not restore reference studies in browser storage.",
        type: "error",
      });
    }
  };

  const handleClearAllData = async () => {
    try {
      await clearAnalysesStorageAsync();
      setToastMessage({
        title: "Local Cache Cleared",
        message: "Removed stored analysis history from IndexedDB and browser storage.",
        type: "warning",
      });
    } catch (err) {
      setToastMessage({
        title: "Clear Failed",
        message: err?.message || "Could not clear IndexedDB study storage.",
        type: "error",
      });
    }
  };

  const isModelsLoading = isBackendModelsLoading(backendHealth);
  const densenet = backendHealth?.densenet;
  const yolo = backendHealth?.yolov7_onnx;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {toastMessage && (
        <Toast
          title={toastMessage.title}
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="pb-5 border-b border-[var(--border-subtle)]">
        <AnimatedSectionHeading
          badge="PLATFORM SETTINGS"
          title="Theme &amp; AI Model Diagnostics"
          subtitle="Configure Light/Dark workspace theme, inspect live DenseNet-169 &amp; YOLOv7 model readiness, and manage local study storage."
        />
      </div>

      {/* Theme Section */}
      <div className="fracture-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Appearance &amp; Theme Mode
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch between Dark Classic Blue (#0A1828) and Clinical Light (#F5F3EF).
            </p>
          </div>
          <UiverseThemeToggle isDark={isDark} onToggle={toggleTheme} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              isDark
                ? "border-[#178582] bg-[#0A1828] text-white"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]"
            }`}
          >
            <div className="flex items-center gap-2 font-bold mb-1 text-[#BFA181]">
              <Moon className="w-4 h-4" />
              <span>Dark Classic Blue Mode</span>
            </div>
            <p className="text-[11px] opacity-80">
              Low-glare #0A1828 canvas with #15283A surfaces for radiograph inspection.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              !isDark
                ? "border-[#178582] bg-white text-[#0A1828]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]"
            }`}
          >
            <div className="flex items-center gap-2 font-bold mb-1 text-[#178582]">
              <Sun className="w-4 h-4" />
              <span>Sophisticated Light Mode</span>
            </div>
            <p className="text-[11px] opacity-80">
              High-clarity #F5F3EF background with #FFFFFF clinical surfaces.
            </p>
          </button>
        </div>
      </div>

      {/* Backend Inference & Model Health Diagnostics */}
      <div className="fracture-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#178582]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Direct AI Inference Server &amp; Model Health
            </h3>
          </div>
          <PulseButton
            variant="secondary"
            size="sm"
            onClick={testBackend}
            disabled={isCheckingBackend}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingBackend ? "animate-spin" : ""}`} />
            <span>Refresh Status</span>
          </PulseButton>
        </div>

        {backendHealth && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    backendHealth.all_models_ready
                      ? "bg-[#178582]"
                      : isModelsLoading
                      ? "bg-[#178582] animate-pulse"
                      : backendHealth.inference_ready
                      ? "bg-[#BFA181]"
                      : "bg-[#D97706]"
                  }`}
                />
                <div>
                  <span className="font-bold text-[var(--text-primary)] block">
                    {backendHealth.all_models_ready
                      ? `All Models Loaded (${backendHealth.inference_source || "Server CPU"})`
                      : isModelsLoading
                      ? "Models Initializing — Loading DenseNet-169 & YOLOv7"
                      : backendHealth.inference_ready
                      ? `Partial Inference Ready (${backendHealth.inference_source || "Server CPU"})`
                      : backendHealth.server_online
                      ? "AI Models Unavailable — Checkpoints Not Loaded"
                      : backendHealth.is_waking_up
                      ? "Hugging Face Space Waking Up"
                      : "Inference Backend Unreachable"}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">
                    {isModelsLoading
                      ? backendHealth.message ||
                        "Downloading and verifying DenseNet-169 & YOLOv7 checkpoints..."
                      : backendHealth.server_online
                      ? `Max upload ${backendHealth.upload_limit_mb || 10} MB • Grad-CAM: ${
                          backendHealth.gradcam_supported ? "Supported" : "Unavailable"
                        }`
                      : backendHealth.message}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-[#178582]/14 text-[#178582] border border-[#178582]/30">
                {(backendHealth.inference_source || "OFFLINE").toUpperCase()}
              </span>
            </div>

            {backendHealth.server_online && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--text-primary)]">
                      DenseNet-169 + Grad-CAM
                    </span>
                    {densenet?.loaded ? (
                      <CheckCircle2 className="w-4 h-4 text-[#178582]" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-[#D97706]" />
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    {densenet?.path || "models/densenet169_epoch5.pth"}
                    {densenet?.size_mb ? ` (${densenet.size_mb} MB)` : ""}
                  </p>
                  <p
                    className={`text-[11px] ${
                      densenet?.loaded ? "text-[#178582]" : "text-[#D97706]"
                    }`}
                  >
                    {densenet?.loaded
                      ? "Loaded in memory (Normal vs Abnormal + Grad-CAM)"
                      : densenet?.error || "Checkpoint not loaded."}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--text-primary)]">
                      YOLOv7-p6 ONNX Localizer
                    </span>
                    {yolo?.loaded ? (
                      <CheckCircle2 className="w-4 h-4 text-[#178582]" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-[#D97706]" />
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    {yolo?.path || "models/yolov7-p6-bonefracture.onnx"}
                    {yolo?.size_mb ? ` (${yolo.size_mb} MB)` : ""}
                  </p>
                  <p className={`text-[11px] ${yolo?.loaded ? "text-[#178582]" : "text-[#D97706]"}`}>
                    {yolo?.loaded
                      ? "ONNX Runtime session active (9 GRAZPEDWRI-DX classes)"
                      : yolo?.error || "ONNX model not loaded."}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Browser Storage Management */}
      <div className="fracture-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-[#BFA181]" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Local Study Storage Management
          </h3>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Restore reference Stanford MURA sample studies or clear locally persisted analysis records.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <PulseButton variant="secondary" size="sm" onClick={handleResetDemoData}>
            <RefreshCw className="w-3.5 h-3.5 text-[#178582]" />
            <span>Restore Reference Sample Studies</span>
          </PulseButton>
          <PulseButton variant="danger" size="sm" onClick={handleClearAllData}>
            Clear Local Study Cache
          </PulseButton>
        </div>
      </div>
    </div>
  );
}
