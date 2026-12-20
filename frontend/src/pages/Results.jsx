import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import {
  Activity,
  Eye,
  ZoomIn,
  ShieldAlert,
  BarChart2,
  ArrowLeft,
  CheckSquare,
  UploadCloud,
  Info,
  Cpu,
  Download,
  Flame,
  AlertCircle,
  Columns,
} from "lucide-react";
import { getAnalysisById, getAnalysisByIdAsync, canUserAccessStudy } from "../services/analysisService";
import { generateAnalysisPdfReport } from "../services/pdfReportService";
import { useAuth, getDashboardRouteForRole } from "../context/AuthContext";
import { PulseButton, StatusBadge, Toast } from "../components/UiverseComponents";
import { Modal, MedicalDisclaimerBanner } from "../components/ui/DashboardKit";

function computeBoxStyle(det, imageMeta) {
  const w = imageMeta?.width || 500;
  const h = imageMeta?.height || 500;

  if (det.bbox && det.bbox.length === 4) {
    const [x1, y1, x2, y2] = det.bbox;
    return {
      left: `${(x1 / w) * 100}%`,
      top: `${(y1 / h) * 100}%`,
      width: `${Math.max(0, ((x2 - x1) / w) * 100)}%`,
      height: `${Math.max(0, ((y2 - y1) / h) * 100)}%`,
    };
  }

  if (det.box && det.box.length === 4) {
    const [ymin, xmin, ymax, xmax] = det.box;
    return {
      top: `${(ymin / 500) * 100}%`,
      left: `${(xmin / 500) * 100}%`,
      height: `${((ymax - ymin) / 500) * 100}%`,
      width: `${((xmax - xmin) / 500) * 100}%`,
    };
  }

  return null;
}

export default function Results() {
  const { analysisId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const initialSyncStudy = getAnalysisById(analysisId);
  const [study, setStudy] = useState(() =>
    initialSyncStudy && canUserAccessStudy(user, initialSyncStudy) ? initialSyncStudy : null
  );
  const [isLoadingStudy, setIsLoadingStudy] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [showBoundingBoxes, setShowBoundingBoxes] = useState(true);
  const [yoloViewMode, setYoloViewMode] = useState("side-by-side"); // 'side-by-side' | 'overlay'
  const [gradcamOpacity, setGradcamOpacity] = useState(0.55);
  const [showEnlargeModal, setShowEnlargeModal] = useState(false);
  const [naturalDims, setNaturalDims] = useState(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [toast, setToast] = useState(null);

  const dashboardHome = getDashboardRouteForRole(user?.role);

  useEffect(() => {
    let cancelled = false;
    let redirectTimer = null;

    setIsLoadingStudy(true);
    setAccessDenied(false);
    getAnalysisByIdAsync(analysisId).then((record) => {
      if (cancelled) return;
      setIsLoadingStudy(false);
      if (!record) {
        setStudy(null);
        redirectTimer = setTimeout(() => navigate(dashboardHome), 1500);
        return;
      }
      if (!canUserAccessStudy(user, record)) {
        setStudy(null);
        setAccessDenied(true);
        redirectTimer = setTimeout(() => navigate(dashboardHome), 1500);
        return;
      }
      setStudy(record);
    });

    return () => {
      cancelled = true;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [analysisId, navigate, dashboardHome, user]);

  if (isLoadingStudy && !study) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-[#178582]/15 border border-[#BFA181]/40 flex items-center justify-center text-[#178582]">
          <Activity className="w-5 h-5 animate-pulse" />
        </div>
        <p className="text-xs text-[var(--text-secondary)] font-mono">
          Retrieving Study Results...
        </p>
      </div>
    );
  }

  if (!study) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3 text-center px-4">
        <AlertCircle className="w-8 h-8 text-[#D97706]" />
        <p className="text-xs text-[var(--text-secondary)] font-mono">
          {accessDenied
            ? "Access restricted: Patients can only view studies assigned to their own Patient ID. Returning to portal..."
            : "Study record not found. Returning to dashboard..."}
        </p>
      </div>
    );
  }

  const persistenceError = study?._persistenceError || location.state?.persistenceError || null;

  const { predictions } = study;
  const densenet = predictions?.densenet169;
  const resnet = predictions?.resnet50;
  const efficientnet = predictions?.efficientnet_b0;
  const yolov7 = predictions?.yolov7;
  const gradcam = study.gradcam;

  const classifiers = [densenet, resnet, efficientnet].filter(
    (m) => m && m.available !== false
  );

  const effectiveMeta = {
    width: study.imageMeta?.width || naturalDims?.width || 500,
    height: study.imageMeta?.height || naturalDims?.height || 500,
  };

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      await generateAnalysisPdfReport(study);
      setToast({
        title: "PDF Report Generated",
        message: `Downloaded FractureAI_Report_${study.id}.pdf`,
        type: "success",
      });
    } catch (err) {
      setToast({
        title: "PDF Export Failed",
        message: err?.message || "Unable to build PDF report.",
        type: "error",
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const renderBoundingBoxes = () =>
    showBoundingBoxes &&
    yolov7?.available !== false &&
    yolov7?.detections?.map((det, idx) => {
      const style = computeBoxStyle(det, effectiveMeta);
      if (!style) return null;
      return (
        <div
          key={idx}
          className="absolute border-2 border-[#DC2626] rounded pointer-events-none shadow-[0_0_12px_rgba(220,38,38,0.45)]"
          style={style}
        >
          <span className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-mono font-bold whitespace-nowrap">
            {det.label} ({Math.round((det.confidence || 0) * 100)}%)
          </span>
        </div>
      );
    });

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {toast && (
        <Toast
          title={toast.title}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <Link
              to={dashboardHome}
              className="text-xs text-[#178582] hover:underline flex items-center gap-1 font-mono"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
            <span className="text-[var(--text-muted)] text-xs">&bull;</span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Study ID: {study.id}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            AI Analysis Results: {study.anatomicalRegion}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Reference: {study.patientName} ({study.patientId}) &bull;{" "}
            {new Date(study.date).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PulseButton
            variant="gold"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
          >
            <Download className="w-4 h-4" />
            <span>{isExportingPdf ? "Generating PDF..." : "Download PDF Report"}</span>
          </PulseButton>

          <Link to="/compare">
            <PulseButton variant="secondary" size="sm">
              <Columns className="w-4 h-4 text-[#178582]" />
              <span>Compare X-Rays</span>
            </PulseButton>
          </Link>

          <Link to="/xray-upload">
            <PulseButton variant="secondary" size="sm">
              <UploadCloud className="w-4 h-4" />
              <span>Analyze Another</span>
            </PulseButton>
          </Link>

          {user?.role === "Doctor" && (
            <Link to="/doctor/review">
              <PulseButton variant="primary" size="sm">
                <CheckSquare className="w-4 h-4" />
                <span>Doctor Review</span>
              </PulseButton>
            </Link>
          )}
        </div>
      </div>

      <MedicalDisclaimerBanner />

      {persistenceError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#DC2626]/10 border border-[#DC2626]/35 text-[#DC2626] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Storage Persistence Error</span>
              <span>{persistenceError}</span>
            </div>
          </div>
          <PulseButton
            variant="gold"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isExportingPdf ? "Generating PDF..." : "Download PDF Now"}</span>
          </PulseButton>
        </div>
      )}

      {/* Clinical Synthesis Banner */}
      <div
        className={`fracture-card rounded-2xl p-4 sm:p-5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${study.consensusType === "abnormal"
          ? "border-[#DC2626]/45"
          : study.consensusType === "warning"
            ? "border-[#D97706]/45"
            : "border-[#178582]/45"
          }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`p-2.5 rounded-xl shrink-0 ${study.consensusType === "abnormal"
              ? "bg-[#DC2626]/14 text-[#DC2626]"
              : study.consensusType === "warning"
                ? "bg-[#D97706]/14 text-[#D97706]"
                : "bg-[#178582]/14 text-[#178582]"
              }`}
          >
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {study.consensusLabel}
              </h2>
              <StatusBadge status={study.studyAbnormality} size="sm" />
              {study.urgency && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  URGENCY: {study.urgency}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              {study.findingsSummary}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-left sm:text-right font-mono text-[11px]">
          <div className="text-[#178582] dark:text-[#BFA181] font-bold">
            Source: {study.inferenceSource || study.inferenceProvider || "Unknown"}
          </div>
          {study.totalLatencyMs != null && (
            <div className="text-[var(--text-muted)]">Latency: {study.totalLatencyMs} ms</div>
          )}
        </div>
      </div>

      {/* ================================================================
          FEATURE 2: YOLOV7 LOCALIZATION (ORIGINAL VS ANNOTATED) & MODEL OUTPUTS
          ================================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4">
          <div className="fracture-card rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-[var(--text-primary)] uppercase tracking-wide flex items-center gap-1.5 font-semibold">
                <Eye className="w-4 h-4 text-[#178582]" />
                <span>YOLOv7 Fracture Localization</span>
              </span>

              <div className="flex items-center gap-2">
                <div className="flex p-0.5 rounded-lg bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setYoloViewMode("side-by-side")}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${yoloViewMode === "side-by-side"
                      ? "bg-[#178582] text-white font-semibold"
                      : "text-[var(--text-secondary)]"
                      }`}
                  >
                    Side by Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setYoloViewMode("overlay")}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${yoloViewMode === "overlay"
                      ? "bg-[#178582] text-white font-semibold"
                      : "text-[var(--text-secondary)]"
                      }`}
                  >
                    Single View
                  </button>
                </div>

                {yolov7?.detections?.length > 0 && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#178582] cursor-pointer font-mono select-none">
                    <input
                      type="checkbox"
                      checked={showBoundingBoxes}
                      onChange={(e) => setShowBoundingBoxes(e.target.checked)}
                      className="accent-[#178582] rounded"
                    />
                    <span>Boxes</span>
                  </label>
                )}
              </div>
            </div>

            {yoloViewMode === "side-by-side" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-[var(--text-muted)] block">
                    Original Radiograph
                  </span>
                  <div className="rounded-2xl overflow-hidden bg-[#0A1828] flex items-center justify-center min-h-[240px]">
                    <img
                      src={study.imageUrl}
                      alt={`Original radiograph ${study.id}`}
                      onLoad={(e) =>
                        setNaturalDims({
                          width: e.currentTarget.naturalWidth,
                          height: e.currentTarget.naturalHeight,
                        })
                      }
                      className="block max-w-full max-h-[300px] object-contain"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-[#178582] block">
                    Annotated YOLOv7 Output
                  </span>
                  <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] flex items-center justify-center min-h-[240px]">
                    <div className="relative inline-block max-w-full">
                      <img
                        src={study.imageUrl}
                        alt={`Annotated radiograph ${study.id}`}
                        className="block max-w-full max-h-[300px] object-contain select-none"
                      />
                      {renderBoundingBoxes()}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEnlargeModal(true)}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#0A1828]/80 hover:bg-[#178582] text-white transition-colors cursor-pointer"
                      aria-label="Enlarge radiograph"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] flex items-center justify-center">
                <div className="relative inline-block max-w-full">
                  <img
                    src={study.imageUrl}
                    alt={`Radiograph for ${study.id}`}
                    onLoad={(e) =>
                      setNaturalDims({
                        width: e.currentTarget.naturalWidth,
                        height: e.currentTarget.naturalHeight,
                      })
                    }
                    className="block max-w-full max-h-[420px] object-contain select-none"
                  />
                  {renderBoundingBoxes()}
                </div>
                <button
                  type="button"
                  onClick={() => setShowEnlargeModal(true)}
                  className="absolute top-3 right-3 p-2 rounded-xl bg-[#0A1828]/80 hover:bg-[#178582] text-white transition-colors cursor-pointer"
                  aria-label="Enlarge radiograph"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* YOLOv7 Detections List or Unavailable/Empty State */}
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                <span>
                  {yolov7?.modelName || "YOLOv7 Localization"} &bull; Candidate Localization (Requires Clinician Review)
                </span>
                {yolov7?.confidenceThreshold != null && (
                  <span>τ = {Math.round(yolov7.confidenceThreshold * 100)}%</span>
                )}
              </div>

              {yolov7?.available === false ? (
                <div className="p-3 rounded-xl bg-[#D97706]/10 border border-[#D97706]/35 text-xs text-[#D97706] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{yolov7.error || "YOLOv7 localization model is unavailable."}</span>
                </div>
              ) : yolov7?.detections?.length > 0 ? (
                <div className="space-y-1.5">
                  {yolov7.detections.map((d, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
                        <span className="font-bold text-[var(--text-primary)] capitalize">
                          #{i + 1} {d.label}
                        </span>
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          [{(d.bbox || d.box || []).join(", ")}]
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#DC2626]">
                        {Math.round((d.confidence || 0) * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)] font-mono p-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                  No fracture bounding boxes detected above confidence threshold.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Column 2: Model Outputs */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold">
                Classification Screening Output
              </span>
              <Link
                to="/analytics"
                className="text-xs text-[#178582] hover:underline flex items-center gap-1 font-mono"
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>Benchmark Reference</span>
              </Link>
            </div>

            {densenet?.available === false ? (
              <div className="fracture-card rounded-2xl p-4 border border-[#D97706]/40 text-xs text-[#D97706] flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{densenet.error || "DenseNet-169 classification unavailable."}</span>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 ${classifiers.length > 1 ? "sm:grid-cols-3" : "sm:grid-cols-2"
                  } gap-4`}
              >
                {classifiers.map((model) => {
                  const abnPct = Math.round((model.abnormalProbability || 0) * 100);
                  const isAbn = model.predictedClass === "ABNORMAL";
                  return (
                    <div
                      key={model.modelName}
                      className="fracture-card rounded-2xl p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {model.modelName}
                        </h4>
                        <span className="text-[10px] font-mono text-[#BFA181] shrink-0">
                          TRIAGE
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between">
                        <span
                          className={`text-base font-extrabold font-mono ${isAbn ? "text-[#DC2626]" : "text-[#178582]"
                            }`}
                        >
                          {model.predictedClass}
                        </span>
                        <span className="text-xs font-mono text-[var(--text-secondary)]">
                          {abnPct}% Abn.
                        </span>
                      </div>

                      <div className="w-full bg-[var(--bg-surface-alt)] h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isAbn ? "bg-[#DC2626]" : "bg-[#178582]"
                            }`}
                          style={{ width: `${Math.max(4, abnPct)}%` }}
                        />
                      </div>

                      <div className="text-[10px] font-mono text-[var(--text-muted)] flex justify-between pt-1">
                        <span>Conf: {Math.round((model.confidence || 0) * 100)}%</span>
                        {model.latencyMs != null && <span>{model.latencyMs} ms</span>}
                      </div>
                    </div>
                  );
                })}

                {classifiers.length === 1 && yolov7?.available !== false && yolov7 && (
                  <div className="fracture-card rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {yolov7.modelName}
                      </h4>
                      <span className="text-[10px] font-mono text-[#178582] shrink-0">
                        LOCALIZATION
                      </span>
                    </div>
                    <span
                      className={`text-base font-extrabold font-mono block ${yolov7.detectionsCount > 0 ? "text-[#DC2626]" : "text-[#178582]"
                        }`}
                    >
                      {yolov7.predictedClass}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] block">
                      Candidate Localization (Requires Clinician Review)
                    </span>
                    <div className="text-xs font-mono text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)] flex justify-between">
                      <span>Detections: {yolov7.detectionsCount}</span>
                      <span>
                        Max Conf:{" "}
                        {yolov7.maxConfidence ? `${Math.round(yolov7.maxConfidence * 100)}%` : "0%"}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Model Execution Table */}
          <div className="fracture-card rounded-2xl p-5 space-y-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#178582]" />
              <span>Model Output Breakdown</span>
            </span>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[var(--text-muted)] font-mono border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="pb-2.5">Model</th>
                    <th className="pb-2.5">Status / Prediction</th>
                    <th className="pb-2.5">Confidence</th>
                    <th className="pb-2.5 text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {classifiers.map((m) => (
                    <tr key={m.modelName}>
                      <td className="py-2.5 font-bold text-[var(--text-primary)]">{m.modelName}</td>
                      <td className="py-2.5">
                        <StatusBadge status={m.predictedClass} size="sm" />
                      </td>
                      <td className="py-2.5 font-mono text-[#178582]">
                        {Math.round((m.confidence || 0) * 100)}%
                      </td>
                      <td className="py-2.5 text-right font-mono text-[var(--text-muted)]">
                        {m.latencyMs != null ? `${m.latencyMs} ms` : "—"}
                      </td>
                    </tr>
                  ))}
                  {yolov7 && (
                    <tr>
                      <td className="py-2.5 font-bold text-[var(--text-primary)]">
                        {yolov7.modelName}
                      </td>
                      <td className="py-2.5">
                        {yolov7.available === false ? (
                          <StatusBadge status="unavailable" size="sm" />
                        ) : (
                          <StatusBadge
                            status={yolov7.detectionsCount > 0 ? "abnormal" : "normal"}
                            size="sm"
                          />
                        )}
                      </td>
                      <td className="py-2.5 font-mono text-[#178582]">
                        {yolov7.available === false
                          ? "Unavailable"
                          : yolov7.maxConfidence
                            ? `${Math.round(yolov7.maxConfidence * 100)}%`
                            : "0%"}
                      </td>
                      <td className="py-2.5 text-right font-mono text-[var(--text-muted)]">
                        {yolov7.latencyMs != null ? `${yolov7.latencyMs} ms` : "—"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Physician Review Notes */}
          <div className="fracture-card rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#178582] font-semibold flex items-center gap-2">
                <Info className="w-4 h-4" />
                <span>Clinical Interpretation &amp; Review</span>
              </span>
              <StatusBadge status={study.reviewStatus} size="sm" />
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {study.doctorNotes ||
                "No physician impression recorded yet. Qualified clinician validation is required before any clinical decision."}
            </p>
            {study.reviewerName && (
              <p className="text-[11px] font-mono text-[var(--text-muted)]">
                Reviewed by {study.reviewerName}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================
          FEATURE 1: GRAD-CAM EXPLAINABLE AI VISUALIZATION
          ================================================================ */}
      <section className="fracture-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#BFA181]" />
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Grad-CAM Explainable AI (DenseNet-169)
              </h2>
              {gradcam?.available && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#178582]/14 text-[#178582] border border-[#178582]/35">
                  {gradcam.targetLayer || "features.norm5"}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              This visualization highlights image regions that influenced the model&apos;s prediction.
              It is an explainability aid and does not represent a confirmed fracture location.
            </p>
          </div>

          {gradcam?.available && gradcam?.heatmapDataUrl && (
            <div className="flex items-center gap-3 min-w-[220px]">
              <span className="text-xs font-mono text-[var(--text-muted)] whitespace-nowrap">
                Heatmap Opacity
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={gradcamOpacity}
                onChange={(e) => setGradcamOpacity(parseFloat(e.target.value))}
                aria-label="Grad-CAM heatmap opacity"
                className="flex-1 accent-[#178582] cursor-pointer"
              />
              <span className="text-xs font-mono font-bold text-[#178582] w-10 text-right">
                {Math.round(gradcamOpacity * 100)}%
              </span>
            </div>
          )}
        </div>

        {gradcam?.available && (gradcam?.heatmapDataUrl || gradcam?.overlayDataUrl) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <span className="text-[11px] font-mono uppercase text-[var(--text-muted)] block">
                Original Uploaded X-Ray
              </span>
              <div className="rounded-2xl overflow-hidden bg-[#0A1828] border border-[var(--border-subtle)] flex items-center justify-center min-h-[280px]">
                <img
                  src={study.imageUrl}
                  alt="Original X-Ray for Grad-CAM comparison"
                  className="max-h-[360px] object-contain"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-mono uppercase text-[#178582] block">
                Grad-CAM Activation Overlay ({gradcam.targetClass || "Target Class"})
              </span>
              <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] border border-[#BFA181]/35 flex items-center justify-center min-h-[280px]">
                <div className="relative inline-block max-w-full">
                  <img
                    src={study.imageUrl}
                    alt="Base X-Ray under Grad-CAM"
                    className="block max-w-full max-h-[360px] object-contain"
                  />
                  {gradcam.heatmapDataUrl ? (
                    <img
                      src={gradcam.heatmapDataUrl}
                      alt="DenseNet-169 Grad-CAM Heatmap"
                      style={{ opacity: gradcamOpacity }}
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none mix-blend-screen"
                    />
                  ) : (
                    <img
                      src={gradcam.overlayDataUrl}
                      alt="DenseNet-169 Grad-CAM Overlay"
                      style={{ opacity: gradcamOpacity }}
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] flex items-start gap-3 text-xs">
            <AlertCircle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-[var(--text-primary)] block">
                Grad-CAM Visualization Unavailable
              </span>
              <p className="text-[var(--text-secondary)]">
                {gradcam?.error ||
                  "Grad-CAM heatmaps require a live DenseNet-169 PyTorch forward/backward pass through Hugging Face ZeroGPU, Server CPU fallback, or local checkpoint weights."}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Enlarge Modal */}
      <Modal
        isOpen={showEnlargeModal}
        onClose={() => setShowEnlargeModal(false)}
        title={`${study.id} • ${study.anatomicalRegion}`}
        subtitle={study.imageFileName}
        maxWidth="max-w-4xl"
      >
        <div className="flex items-center justify-center bg-[#0A1828] rounded-2xl p-3">
          <div className="relative inline-block max-w-full">
            <img
              src={study.imageUrl}
              alt="Enlarged Radiograph"
              className="max-h-[70vh] object-contain rounded-xl"
            />
            {renderBoundingBoxes()}
          </div>
        </div>
      </Modal>
    </div>
  );
}
