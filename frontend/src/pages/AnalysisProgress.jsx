import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { CheckCircle2, Clock, ArrowRight, AlertCircle } from "lucide-react";
import { getAnalysisByIdAsync, canUserAccessStudy } from "../services/analysisService";
import { useAuth, getDashboardRouteForRole } from "../context/AuthContext";
import { RadarLoader, PulseButton, StatusBadge } from "../components/UiverseComponents";

export default function AnalysisProgress() {
  const { analysisId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [study, setStudy] = useState(null);
  const [isLoadingStudy, setIsLoadingStudy] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(1);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let redirectTimer = null;
    let t1 = null;
    let t2 = null;

    setIsLoadingStudy(true);
    setAccessDenied(false);
    getAnalysisByIdAsync(analysisId).then((record) => {
      if (cancelled) return;
      setIsLoadingStudy(false);

      if (!record) {
        setStudy(null);
        redirectTimer = setTimeout(() => navigate(getDashboardRouteForRole(user?.role)), 1500);
        return;
      }

      if (!canUserAccessStudy(user, record)) {
        setStudy(null);
        setAccessDenied(true);
        redirectTimer = setTimeout(() => navigate(getDashboardRouteForRole(user?.role)), 1500);
        return;
      }

      setStudy(record);
      t1 = setTimeout(() => setPipelineStep(2), 500);
      t2 = setTimeout(() => {
        setPipelineStep(3);
        setIsCompleted(true);
      }, 1100);
    });

    return () => {
      cancelled = true;
      if (redirectTimer) clearTimeout(redirectTimer);
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [analysisId, navigate, user]);

  if (isLoadingStudy) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center">
        <RadarLoader message="Locating Study Record..." />
      </div>
    );
  }

  if (!study) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3 text-center px-4">
        <AlertCircle className="w-8 h-8 text-[#D97706]" />
        <p className="text-xs text-[var(--text-secondary)] font-mono">
          {accessDenied
            ? "Access restricted: Patients can only view studies assigned to their own Patient ID. Redirecting..."
            : "Study record not found in storage. Redirecting to dashboard..."}
        </p>
      </div>
    );
  }

  const persistenceError = study?._persistenceError || location.state?.persistenceError || null;

  const activeModels = [
    study.predictions?.densenet169,
    study.predictions?.yolov7,
    study.predictions?.resnet50,
    study.predictions?.efficientnet_b0,
  ].filter(Boolean);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="pb-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#178582]/14 text-[#178582] dark:text-[#BFA181] text-xs font-mono mb-2 border border-[#BFA181]/35">
            <span>{isCompleted ? "INFERENCE COMPLETE" : "PROCESSING RADIOGRAPH"}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Study {study.id}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 font-mono">
            {study.patientName} ({study.patientId}) &bull; {study.anatomicalRegion}
          </p>
        </div>

        {isCompleted && (
          <Link
            to={`/results/${study.id}`}
            state={persistenceError ? { persistenceError } : undefined}
          >
            <PulseButton variant="primary">
              <span>Inspect Results</span>
              <ArrowRight className="w-4 h-4" />
            </PulseButton>
          </Link>
        )}
      </div>

      {persistenceError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#DC2626]/10 border border-[#DC2626]/35 text-[#DC2626] text-xs flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Browser Storage Persistence Error</span>
            <span>{persistenceError}</span>
          </div>
        </div>
      )}

      {/* 3-Step Pipeline Tracker */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { step: 1, title: "Image Preprocessing", desc: "224×224 & 640×640 letterbox normalization" },
          { step: 2, title: "Dual-Model Inference", desc: "DenseNet-169 triage & YOLOv7 localization" },
          { step: 3, title: "Clinical Synthesis", desc: "Urgency & concordance summary" },
        ].map((item) => {
          const done = pipelineStep > item.step || isCompleted;
          const active = pipelineStep === item.step && !isCompleted;
          return (
            <div
              key={item.step}
              className={`fracture-card rounded-2xl p-4 border transition-all ${
                done || active ? "border-[#178582]" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-[#BFA181]">
                  STEP 0{item.step}
                </span>
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#178582]" />
                ) : (
                  <Clock className="w-4 h-4 text-[var(--text-muted)]" />
                )}
              </div>
              <h4 className="text-sm font-bold text-[var(--text-primary)] mt-2">{item.title}</h4>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 fracture-card rounded-3xl p-5 text-center space-y-4">
          {study.imageUrl && (
            <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] max-h-[260px] flex items-center justify-center">
              <img
                src={study.imageUrl}
                alt="Ingested Radiograph"
                className="w-full object-contain max-h-[260px]"
              />
            </div>
          )}

          {!isCompleted ? (
            <RadarLoader message="Finalizing Inference Output..." />
          ) : (
            <div className="py-4 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#178582] mx-auto" />
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Analysis Ready
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Provider: {study.inferenceProvider || "FractureAI Backend"}
                {study.totalLatencyMs ? ` • ${study.totalLatencyMs} ms` : ""}
              </p>
              <Link
                to={`/results/${study.id}`}
                state={persistenceError ? { persistenceError } : undefined}
                className="block pt-1"
              >
                <PulseButton variant="primary" className="w-full">
                  <span>Open Detailed Results</span>
                  <ArrowRight className="w-4 h-4" />
                </PulseButton>
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          <span className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider block">
            Executed Inference Modules
          </span>
          {activeModels.map((model) => (
            <div key={model.modelName} className="fracture-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[var(--text-primary)]">
                    {model.modelName}
                  </h4>
                  <span className="text-xs text-[var(--text-secondary)]">{model.role}</span>
                </div>
                <StatusBadge
                  status={isCompleted ? "Completed" : "Processing"}
                  size="sm"
                />
              </div>
              {model.latencyMs != null && (
                <div className="text-[11px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)] flex justify-between">
                  <span>Prediction: {model.predictedClass}</span>
                  <span>Latency: {model.latencyMs} ms</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
