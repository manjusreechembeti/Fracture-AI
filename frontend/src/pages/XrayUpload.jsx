import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  UploadCloud,
  FileImage,
  X,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Settings as SettingsIcon,
  Sliders,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  runXrayAnalysis,
  checkBackendHealth,
  INITIAL_RESEARCH_ANALYSES,
} from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, UiverseInput, RadarLoader } from "../components/UiverseComponents";
import { MedicalDisclaimerBanner } from "../components/ui/DashboardKit";

export default function XrayUpload() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileSizeKb, setFileSizeKb] = useState(0);
  const [anatomicalRegion, setAnatomicalRegion] = useState("Wrist (XR_WRIST)");
  const [patientIdInput, setPatientIdInput] = useState(
    user?.role === "Patient" ? user?.patientId || "PT-8821" : "PT-9420"
  );
  const [patientNameInput, setPatientNameInput] = useState(
    user?.role === "Patient" ? user?.name || "Patient" : "Clinical Study"
  );
  const [detectionThreshold, setDetectionThreshold] = useState(0.2);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [backendStatus, setBackendStatus] = useState(null);

  useEffect(() => {
    checkBackendHealth().then(setBackendStatus);
  }, []);

  const anatomicalRegions = [
    { id: "XR_WRIST", name: "Wrist (XR_WRIST)", description: "Distal radius/ulna, carpal bones" },
    { id: "XR_ELBOW", name: "Elbow (XR_ELBOW)", description: "Supracondylar, radial head, olecranon" },
    { id: "XR_SHOULDER", name: "Shoulder (XR_SHOULDER)", description: "Humeral head, clavicle, glenoid" },
    { id: "XR_FOREARM", name: "Forearm (XR_FOREARM)", description: "Radial & ulnar diaphyses" },
    { id: "XR_HAND", name: "Hand (XR_HAND)", description: "Metacarpals & phalanges" },
    { id: "XR_HUMERUS", name: "Humerus (XR_HUMERUS)", description: "Humeral shaft & tuberosities" },
    { id: "XR_FINGER", name: "Finger (XR_FINGER)", description: "Proximal, middle & distal phalanges" },
  ];

  const handleFileSelection = (file) => {
    setErrorMessage("");
    if (!file) return;

    const validExtensions = ["png", "jpg", "jpeg", "webp", "bmp"];
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    if (!validExtensions.includes(ext)) {
      setErrorMessage(
        `Unsupported format ".${ext}". Supported formats: PNG, JPG, JPEG, WebP, BMP.`
      );
      return;
    }

    const maxBytes = (backendStatus?.upload_limit_mb || 10) * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage(
        `File exceeds the ${backendStatus?.upload_limit_mb || 10}MB upload limit.`
      );
      return;
    }

    setSelectedFile(file);
    setFileSizeKb(Math.max(1, Math.round(file.size / 1024)));

    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleClearImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileSizeKb(0);
    setErrorMessage("");
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmitAnalysis = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!selectedFile) {
      setErrorMessage("Please select or drop a radiograph image file before running inference.");
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      const record = await runXrayAnalysis({
        file: selectedFile,
        previewUrl,
        anatomicalRegion,
        patientId: patientIdInput.trim() || "PT-9420",
        patientName: patientNameInput.trim() || "Clinical Study",
        threshold: detectionThreshold,
        onUploadProgress: setUploadProgress,
      });

      navigate(`/analysis/${record.id}`);
    } catch (err) {
      setErrorMessage(
        err?.message || "AI inference service unavailable. Please try again later."
      );
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  const isInferenceReady = Boolean(backendStatus?.inference_ready);
  const allModelsReady = Boolean(backendStatus?.all_models_ready);

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <AnimatedSectionHeading
          badge="AI RADIOGRAPH INGESTION"
          title="Upload & Analyze X-Ray"
          subtitle="Submit de-identified upper-extremity radiographs to DenseNet-169 (with Grad-CAM) and YOLOv7 fracture localization."
        />

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                allModelsReady
                  ? "bg-[#178582]"
                  : isInferenceReady
                  ? "bg-[#BFA181]"
                  : "bg-[#D97706]"
              }`}
            />
            <span className="text-[var(--text-primary)]">
              {allModelsReady
                ? `${backendStatus.inference_source || "Server"} • Both Models Ready`
                : isInferenceReady
                ? `${backendStatus.inference_source || "Server"} • Partial Model Ready`
                : backendStatus?.server_online
                ? "AI Models Unavailable"
                : "Backend Offline"}
            </span>
          </div>
          <Link to="/settings">
            <PulseButton variant="secondary" size="sm">
              <SettingsIcon className="w-3.5 h-3.5" />
              <span>Model Status</span>
            </PulseButton>
          </Link>
        </div>
      </div>

      {backendStatus && (!allModelsReady || !isInferenceReady) && (
        <div className="p-4 rounded-2xl bg-[#D97706]/10 border border-[#D97706]/35 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-[var(--text-primary)]">
                {isInferenceReady
                  ? "One AI model is currently unavailable on the server"
                  : "AI inference service unavailable"}
              </p>
              <p className="text-[var(--text-secondary)]">
                {!backendStatus.server_online
                  ? backendStatus.message ||
                    "Backend server is unreachable or starting up. Predictions are never fabricated."
                  : [
                      backendStatus.densenet?.loaded
                        ? null
                        : backendStatus.densenet?.error || "DenseNet-169 checkpoint not loaded.",
                      backendStatus.yolov7_onnx?.loaded
                        ? null
                        : backendStatus.yolov7_onnx?.error || "YOLOv7 ONNX model not loaded.",
                    ]
                      .filter(Boolean)
                      .join(" ")}
              </p>
            </div>
          </div>
          <Link to="/settings" className="shrink-0">
            <PulseButton variant="outline" size="sm">
              View Model Status
            </PulseButton>
          </Link>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#DC2626]/10 border border-[#DC2626]/35 text-[#DC2626] text-xs flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmitAnalysis} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold">
                Radiograph Image File <span className="text-[#DC2626]">*</span>
              </label>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Supported: PNG, JPG, JPEG, WebP, BMP (Max {backendStatus?.upload_limit_mb || 10}MB)
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.bmp,image/png,image/jpeg,image/webp,image/bmp"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
              className="hidden"
            />

            {!previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
                className={`fracture-card relative border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-250 flex flex-col items-center justify-center min-h-[340px] ${
                  isDragging
                    ? "border-[#178582] bg-[#178582]/10"
                    : "border-[var(--border-gold)] hover:border-[#178582]"
                }`}
              >
                <div className="w-16 h-16 rounded-2xl bg-[#178582]/14 border border-[#BFA181]/35 text-[#178582] flex items-center justify-center mb-4">
                  <UploadCloud className="w-8 h-8" />
                </div>

                <h3 className="text-base font-bold text-[var(--text-primary)] mb-1">
                  Drag and drop an X-ray radiograph here
                </h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-sm mb-5 leading-relaxed">
                  De-identified AP, lateral, or oblique upper-extremity projections. Aspect ratio is
                  preserved prior to inference.
                </p>

                <PulseButton type="button" variant="secondary" size="sm">
                  <FileImage className="w-4 h-4 text-[#178582]" />
                  <span>Browse Files</span>
                </PulseButton>
              </div>
            ) : (
              <div className="fracture-card rounded-3xl p-4 sm:p-5 space-y-4">
                <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] flex items-center justify-center min-h-[300px] max-h-[380px]">
                  <img
                    src={previewUrl}
                    alt="Uploaded Radiograph Preview"
                    className="object-contain w-full max-h-[380px]"
                  />

                  {isSubmitting && (
                    <div className="absolute inset-0 bg-[#0A1828]/85 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                      <RadarLoader
                        message={
                          uploadProgress < 100
                            ? `Uploading Radiograph (${uploadProgress}%)...`
                            : "Running DenseNet-169, Grad-CAM & YOLOv7..."
                        }
                      />
                    </div>
                  )}

                  {!isSubmitting && (
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="absolute top-3 right-3 p-2 rounded-full bg-[#0A1828]/80 hover:bg-[#DC2626] text-white transition-colors cursor-pointer"
                      aria-label="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-[#178582] shrink-0" />
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {selectedFile?.name}
                    </span>
                    <span className="text-[var(--text-muted)] font-mono shrink-0">
                      ({fileSizeKb} KB)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[#178582] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#178582]" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleClearImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DC2626]/35 text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2">
              <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block">
                Or inspect stored Stanford MURA reference studies:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {INITIAL_RESEARCH_ANALYSES.map((sample) => (
                  <Link
                    key={sample.id}
                    to={`/results/${sample.id}`}
                    className="fracture-card p-2.5 rounded-xl text-left hover:border-[#178582] transition-all"
                  >
                    <span className="text-[11px] font-mono font-bold text-[#178582] block">
                      {sample.id}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-primary)] block truncate mt-0.5">
                      {sample.categoryKey} &bull; {sample.studyAbnormality}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="fracture-card rounded-3xl p-5 space-y-3">
              <label className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold block">
                Anatomical Region <span className="text-[#DC2626]">*</span>
              </label>
              <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
                {anatomicalRegions.map((region) => {
                  const selected = anatomicalRegion.includes(region.id);
                  return (
                    <label
                      key={region.id}
                      className={`flex items-start gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        selected
                          ? "bg-[#178582]/12 border-[#178582] text-[var(--text-primary)]"
                          : "bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#BFA181]/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="anatomicalRegion"
                        checked={selected}
                        onChange={() => setAnatomicalRegion(region.name)}
                        className="mt-1 accent-[#178582]"
                      />
                      <div>
                        <span className="text-xs font-bold block text-[var(--text-primary)]">
                          {region.name}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] block">
                          {region.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="fracture-card rounded-3xl p-5 space-y-4">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-semibold block">
                Study Reference &amp; Threshold
              </span>

              <UiverseInput
                label="Patient Reference ID"
                id="studyPatientId"
                type="text"
                value={patientIdInput}
                onChange={(e) => setPatientIdInput(e.target.value)}
                placeholder="e.g. PT-9420"
              />

              <UiverseInput
                label="Reference Label"
                id="studyPatientName"
                type="text"
                value={patientNameInput}
                onChange={(e) => setPatientNameInput(e.target.value)}
                placeholder="e.g. Clinical Study"
              />

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-[#BFA181]" />
                    <span>YOLOv7 Confidence Threshold (τ)</span>
                  </span>
                  <span className="font-mono font-bold text-[#178582]">
                    {Math.round(detectionThreshold * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.80"
                  step="0.05"
                  value={detectionThreshold}
                  onChange={(e) => setDetectionThreshold(parseFloat(e.target.value))}
                  className="w-full accent-[#178582] cursor-pointer"
                />
                <span className="text-[10px] text-[var(--text-muted)] block mt-1">
                  Default: 20% (0.20) for confirmatory fracture localization.
                </span>
              </div>
            </div>

            <PulseButton
              type="submit"
              disabled={isSubmitting || !selectedFile}
              variant="primary"
              size="lg"
              className="w-full py-3.5"
            >
              <span>
                {isSubmitting ? "Executing Model Pipeline..." : "Run AI Fracture Analysis"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </PulseButton>
          </div>
        </div>
      </form>

      <MedicalDisclaimerBanner compact />
    </div>
  );
}
