import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Columns,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  UploadCloud,
  AlertCircle,
  Eye,
  Flame,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getStoredAnalyses,
  getPatientReports,
  getStoredAnalysesAsync,
  getPatientReportsAsync,
} from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, StatusBadge } from "../components/UiverseComponents";
import { EmptyState, MedicalDisclaimerBanner } from "../components/ui/DashboardKit";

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
  return null;
}

function StudyComparePane({
  label,
  studies,
  selectedId,
  onSelectId,
  zoom,
  showBoxes,
  showGradcam,
}) {
  const [naturalDims, setNaturalDims] = useState(null);
  const study = studies.find((s) => s.id === selectedId) || studies[0];

  if (!study) return null;

  const densenet = study.predictions?.densenet169;
  const yolov7 = study.predictions?.yolov7;
  const gradcam = study.gradcam;

  const meta = {
    width: study.imageMeta?.width || naturalDims?.width || 500,
    height: study.imageMeta?.height || naturalDims?.height || 500,
  };

  return (
    <div className="fracture-card rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#BFA181] font-bold">
            {label}
          </span>
          <Link
            to={`/results/${study.id}`}
            className="text-xs font-mono text-[#178582] hover:underline flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Open Study</span>
          </Link>
        </div>

        <select
          value={study.id}
          onChange={(e) => {
            setNaturalDims(null);
            onSelectId(e.target.value);
          }}
          aria-label={`Select ${label}`}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] outline-none focus:border-[#178582] cursor-pointer"
        >
          {studies.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id} — {s.anatomicalRegion} ({new Date(s.date).toLocaleDateString()})
            </option>
          ))}
        </select>
      </div>

      {/* Zoomable Image Canvas */}
      <div className="rounded-2xl bg-[#0A1828] border border-[var(--border-subtle)] overflow-auto h-[320px] sm:h-[360px] flex items-center justify-center p-2">
        <div
          className="relative inline-block transition-transform duration-150 origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          <img
            src={study.imageUrl}
            alt={`${label}: ${study.id}`}
            onLoad={(e) =>
              setNaturalDims({
                width: e.currentTarget.naturalWidth,
                height: e.currentTarget.naturalHeight,
              })
            }
            className="block max-w-full max-h-[320px] object-contain select-none"
          />

          {showGradcam && gradcam?.available && gradcam?.heatmapDataUrl && (
            <img
              src={gradcam.heatmapDataUrl}
              alt={`Grad-CAM ${study.id}`}
              className="absolute inset-0 w-full h-full object-contain opacity-55 pointer-events-none mix-blend-screen"
            />
          )}

          {showBoxes &&
            yolov7?.available !== false &&
            yolov7?.detections?.map((det, idx) => {
              const style = computeBoxStyle(det, meta);
              if (!style) return null;
              return (
                <div
                  key={idx}
                  className="absolute border-2 border-[#DC2626] rounded pointer-events-none"
                  style={style}
                >
                  <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-mono font-bold whitespace-nowrap">
                    {det.label} ({Math.round((det.confidence || 0) * 100)}%)
                  </span>
                </div>
              );
            })}
        </div>
      </div>

      {/* Model Outputs Summary for Selected Image */}
      <div className="space-y-2.5 text-xs pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <span className="text-[var(--text-muted)] font-mono">Inference Source</span>
          <span className="font-mono font-semibold text-[var(--text-primary)]">
            {study.inferenceSource || study.inferenceProvider || "Unavailable"}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[var(--text-muted)] font-mono">DenseNet-169</span>
          {densenet && densenet.available !== false ? (
            <div className="flex items-center gap-2">
              <StatusBadge status={densenet.predictedClass} size="sm" />
              <span className="font-mono text-[#178582] font-bold">
                {Math.round((densenet.confidence || 0) * 100)}%
              </span>
            </div>
          ) : (
            <span className="font-mono text-[#D97706]">Unavailable</span>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[var(--text-muted)] font-mono">YOLOv7 Detections</span>
          {yolov7 && yolov7.available !== false ? (
            <span className="font-mono font-bold text-[var(--text-primary)]">
              {yolov7.detectionsCount ?? 0} box(es)
              {yolov7.maxConfidence ? ` (${Math.round(yolov7.maxConfidence * 100)}% max)` : ""}
            </span>
          ) : (
            <span className="font-mono text-[#D97706]">Unavailable</span>
          )}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[var(--text-muted)] font-mono">Grad-CAM</span>
          <span className="font-mono text-[var(--text-secondary)]">
            {gradcam?.available ? "Available" : "Unavailable"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function XrayComparison() {
  const { user } = useAuth();
  const isPatient = user?.role === "Patient";
  const [studies, setStudies] = useState(() =>
    isPatient ? getPatientReports(user?.patientId || "PT-8821") : getStoredAnalyses()
  );

  const [studyAId, setStudyAId] = useState(() => studies[0]?.id || "");
  const [studyBId, setStudyBId] = useState(() => studies[1]?.id || studies[0]?.id || "");
  const [zoom, setZoom] = useState(1);
  const [showBoxes, setShowBoxes] = useState(true);
  const [showGradcam, setShowGradcam] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loader = isPatient
      ? getPatientReportsAsync(user?.patientId || "PT-8821")
      : getStoredAnalysesAsync();
    loader.then((list) => {
      if (cancelled) return;
      setStudies(list);
      setStudyAId((prev) => (prev && list.some((s) => s.id === prev) ? prev : list[0]?.id || ""));
      setStudyBId((prev) =>
        prev && list.some((s) => s.id === prev) ? prev : list[1]?.id || list[0]?.id || ""
      );
    });
    return () => {
      cancelled = true;
    };
  }, [isPatient, user?.patientId]);

  const studyA = studies.find((s) => s.id === studyAId) || studies[0];
  const studyB = studies.find((s) => s.id === studyBId) || studies[1] || studies[0];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <AnimatedSectionHeading
          badge="SIDE-BY-SIDE INSPECTION"
          title="X-Ray Image Comparison"
          subtitle="Compare two uploaded or recorded radiographs side by side with synchronized zoom and model output inspection."
        />

        <Link to="/xray-upload">
          <PulseButton variant="primary" size="sm">
            <UploadCloud className="w-4 h-4" />
            <span>Upload New X-Ray</span>
          </PulseButton>
        </Link>
      </div>

      {studies.length < 2 ? (
        <EmptyState
          icon={Columns}
          title="At least two studies are required for comparison"
          description="Upload additional radiographs to compare side-by-side images and AI outputs."
          action={
            <Link to="/xray-upload">
              <PulseButton variant="primary" size="sm">
                Upload X-Ray
              </PulseButton>
            </Link>
          }
        />
      ) : (
        <>
          {/* Viewer Controls */}
          <div className="fracture-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[var(--text-muted)] uppercase">
                Zoom Control
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[#178582] cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="1"
                max="2.5"
                step="0.25"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                aria-label="Synchronized zoom level"
                className="w-28 sm:w-36 accent-[#178582] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[#178582] cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono font-bold text-[#178582] w-12">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="inline-flex items-center gap-1 text-xs font-mono text-[var(--text-secondary)] hover:text-[#178582] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={showBoxes}
                  onChange={(e) => setShowBoxes(e.target.checked)}
                  className="accent-[#178582]"
                />
                <span>YOLOv7 Bounding Boxes</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={showGradcam}
                  onChange={(e) => setShowGradcam(e.target.checked)}
                  className="accent-[#178582]"
                />
                <Flame className="w-3.5 h-3.5 text-[#BFA181]" />
                <span>Grad-CAM Overlay (if available)</span>
              </label>
            </div>
          </div>

          {/* Side-by-Side Image Panes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <StudyComparePane
              label="Study A"
              studies={studies}
              selectedId={studyA?.id}
              onSelectId={setStudyAId}
              zoom={zoom}
              showBoxes={showBoxes}
              showGradcam={showGradcam}
            />
            <StudyComparePane
              label="Study B"
              studies={studies}
              selectedId={studyB?.id}
              onSelectId={setStudyBId}
              zoom={zoom}
              showBoxes={showBoxes}
              showGradcam={showGradcam}
            />
          </div>

          {/* Side-by-Side Raw Output Comparison Table */}
          {studyA && studyB && (
            <div className="fracture-card rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                Model Output Comparison ({studyA.id} vs. {studyB.id})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-mono uppercase">
                    <tr>
                      <th className="py-2.5 pr-4">Metric / Field</th>
                      <th className="py-2.5 pr-4">Study A ({studyA.id})</th>
                      <th className="py-2.5">Study B ({studyB.id})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    <tr>
                      <td className="py-2.5 pr-4 font-semibold">Anatomical Region</td>
                      <td className="py-2.5 pr-4">{studyA.anatomicalRegion}</td>
                      <td className="py-2.5">{studyB.anatomicalRegion}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-semibold">DenseNet-169 Prediction</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {studyA.predictions?.densenet169?.available !== false
                          ? `${studyA.predictions?.densenet169?.predictedClass} (${Math.round(
                              (studyA.predictions?.densenet169?.confidence || 0) * 100
                            )}%)`
                          : "Unavailable"}
                      </td>
                      <td className="py-2.5 font-mono">
                        {studyB.predictions?.densenet169?.available !== false
                          ? `${studyB.predictions?.densenet169?.predictedClass} (${Math.round(
                              (studyB.predictions?.densenet169?.confidence || 0) * 100
                            )}%)`
                          : "Unavailable"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-semibold">YOLOv7 Localizations</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {studyA.predictions?.yolov7?.available !== false
                          ? `${studyA.predictions?.yolov7?.detectionsCount ?? 0} box(es)`
                          : "Unavailable"}
                      </td>
                      <td className="py-2.5 font-mono">
                        {studyB.predictions?.yolov7?.available !== false
                          ? `${studyB.predictions?.yolov7?.detectionsCount ?? 0} box(es)`
                          : "Unavailable"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-semibold">Inference Source</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {studyA.inferenceSource || studyA.inferenceProvider || "Unavailable"}
                      </td>
                      <td className="py-2.5 font-mono">
                        {studyB.inferenceSource || studyB.inferenceProvider || "Unavailable"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#BFA181] shrink-0 mt-0.5" />
                <p className="text-[var(--text-secondary)]">
                  Side-by-side comparison presents raw model outputs for the two selected studies
                  only. FractureAI does not evaluate or claim bone healing, deterioration, or
                  clinical progression.
                </p>
              </div>
            </div>
          )}
        </>
      )}

      <MedicalDisclaimerBanner compact />
    </div>
  );
}
