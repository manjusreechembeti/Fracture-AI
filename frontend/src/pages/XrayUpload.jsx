import React, { useState, useRef, useEffect, useCallback } from "react";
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
  isBackendModelsLoading,
  INITIAL_RESEARCH_ANALYSES,
} from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, UiverseInput, RadarLoader } from "../components/UiverseComponents";
import { MedicalDisclaimerBanner } from "../components/ui/DashboardKit";

export default function XrayUpload() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const submittingRef = useRef(false);
  const activeReaderRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileSizeKb, setFileSizeKb] = useState(0);
  const isPatientRole = user?.role === "Patient";
  const lockedPatientId = user?.patientId || "PT-8821";
  const [anatomicalRegion, setAnatomicalRegion] = useState("Wrist (XR_WRIST)");
  const [patientIdInput, setPatientIdInput] = useState(
    isPatientRole ? lockedPatientId : "PT-9420"
  );
  const [patientNameInput, setPatientNameInput] = useState(
    isPatientRole ? user?.name || "Patient" : "Clinical Study"
  );
  const [detectionThreshold, setDetectionThreshold] = useState(0.2);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isReadingPreview, setIsReadingPreview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [backendStatus, setBackendStatus] = useState(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const healthCheckInFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  const revokePreviewObjectUrl = () => {
    if (objectUrlRef.current) {
      try {
        URL.revokeObjectURL(objectUrlRef.current);
      } catch {
        // Ignore revoke errors
      }
      objectUrlRef.current = null;
    }
  };

  const refreshBackendHealth = useCallback(async () => {
    if (healthCheckInFlightRef.current) return;
    healthCheckInFlightRef.current = true;
    if (isMountedRef.current) setIsCheckingHealth(true);
    try {
      const status = await checkBackendHealth();
      if (isMountedRef.current) setBackendStatus(status);
    } finally {
      healthCheckInFlightRef.current = false;
      if (isMountedRef.current) setIsCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    refreshBackendHealth();
    return () => {
      isMountedRef.current = false;
      submittingRef.current = false;
      try {
        activeReaderRef.current?.abort();
      } catch {
        // Ignore cleanup abort errors
      }
      activeReaderRef.current = null;
      revokePreviewObjectUrl();
    };
  }, [refreshBackendHealth]);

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
    if (submittingRef.current || isSubmitting) return;
    setErrorMessage("");
    if (!file) return;

    const validExtensions = ["png", "jpg", "jpeg", "webp", "bmp"];
    const validMimeTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/bmp"];
    const heicMimeTypes = ["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"];
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    const mime = (file.type || "").toLowerCase();

    if (ext === "heic" || ext === "heif" || heicMimeTypes.includes(mime)) {
      setErrorMessage(
        "HEIC/HEIF photos (common on iOS/Android cameras) are not supported directly. Please select or export a PNG, JPG/JPEG, WebP, or BMP radiograph without re-encoding inside the app."
      );
      return;
    }

    const isAllowedExt = validExtensions.includes(ext);
    const isAllowedMimeFallback = !ext && validMimeTypes.includes(mime);
    if (!isAllowedExt && !isAllowedMimeFallback) {
      setErrorMessage(
        `Unsupported format ".${ext || mime || "unknown"}". Supported formats: PNG, JPG, JPEG, WebP, BMP.`
      );
      return;
    }

    if (file.size === 0) {
      setErrorMessage("Selected file is empty (0 bytes). Please select a valid radiograph image.");
      return;
    }

    const maxBytes = (backendStatus?.upload_limit_mb || 10) * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage(
        `File exceeds the ${backendStatus?.upload_limit_mb || 10}MB upload limit.`
      );
      return;
    }

    if (activeReaderRef.current) {
      try {
        activeReaderRef.current.abort();
      } catch {
        // Ignore previous reader abort errors
      }
    }
    revokePreviewObjectUrl();

    let nextObjectUrl = null;
    try {
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        nextObjectUrl = URL.createObjectURL(file);
        objectUrlRef.current = nextObjectUrl;
      }
    } catch {
      nextObjectUrl = null;
    }

    setSelectedFile(file);
    setPreviewObjectUrl(nextObjectUrl);
    setPreviewUrl(null);
    setFileSizeKb(Math.max(1, Math.round(file.size / 1024)));
    setIsReadingPreview(true);

    const reader = new FileReader();
    activeReaderRef.current = reader;

    reader.onload = () => {
      if (activeReaderRef.current !== reader) return;
      activeReaderRef.current = null;
      setPreviewUrl(reader.result);
      setIsReadingPreview(false);
    };

    reader.onerror = () => {
      if (activeReaderRef.current !== reader) return;
      activeReaderRef.current = null;
      revokePreviewObjectUrl();
      setIsReadingPreview(false);
      setSelectedFile(null);
      setPreviewObjectUrl(null);
      setPreviewUrl(null);
      setFileSizeKb(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setErrorMessage("Could not read the selected radiograph file from disk. Please choose another file.");
    };

    reader.onabort = () => {
      if (activeReaderRef.current !== reader) return;
      activeReaderRef.current = null;
      setIsReadingPreview(false);
    };

    try {
      reader.readAsDataURL(file);
    } catch {
      activeReaderRef.current = null;
      revokePreviewObjectUrl();
      setIsReadingPreview(false);
      setSelectedFile(null);
      setPreviewObjectUrl(null);
      setPreviewUrl(null);
      setFileSizeKb(0);
      setErrorMessage("Unable to preview the selected file.");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (submittingRef.current || isSubmitting) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleClearImage = () => {
    if (submittingRef.current || isSubmitting) return;
    if (activeReaderRef.current) {
      try {
        activeReaderRef.current.abort();
      } catch {
        // Ignore abort errors on clear
      }
      activeReaderRef.current = null;
    }
    revokePreviewObjectUrl();
    setIsReadingPreview(false);
    setSelectedFile(null);
    setPreviewObjectUrl(null);
    setPreviewUrl(null);
    setFileSizeKb(0);
    setErrorMessage("");
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmitAnalysis = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setErrorMessage("");

    if (!selectedFile) {
      setErrorMessage("Please select or drop a radiograph image file before running inference.");
      return;
    }

    if (isReadingPreview) {
      setErrorMessage("Radiograph preview is still loading. Please wait a moment and try again.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      const record = await runXrayAnalysis({
        file: selectedFile,
        previewUrl,
        anatomicalRegion,
        patientId: isPatientRole ? lockedPatientId : patientIdInput.trim() || "PT-9420",
        patientName: patientNameInput.trim() || "Clinical Study",
        threshold: detectionThreshold,
        onUploadProgress: setUploadProgress,
      });

      navigate(`/analysis/${record.id}`, {
        state: record._persistenceError ? { persistenceError: record._persistenceError } : undefined,
      });
    } catch (err) {
      setErrorMessage(
        err?.message || "AI inference service unavailable. Please try again later."
      );
      setUploadProgress(0);
      refreshBackendHealth();
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const isInferenceReady = Boolean(backendStatus?.inference_ready);
  const allModelsReady = Boolean(backendStatus?.all_models_ready);
  const isModelsLoading = isBackendModelsLoading(backendStatus);
  const shouldAutoRefreshHealth =
    !backendStatus || !allModelsReady || isModelsLoading;

  useEffect(() => {
    if (!shouldAutoRefreshHealth) return undefined;

    const pollIntervalMs = isModelsLoading ? 6000 : 12000;
    const intervalId = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      refreshBackendHealth();
    }, pollIntervalMs);

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        refreshBackendHealth();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      clearInterval(intervalId);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [shouldAutoRefreshHealth, isModelsLoading, refreshBackendHealth]);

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
              className={`w-2 h-2 rounded-full ${allModelsReady
                ? "bg-[#178582]"
                : isModelsLoading
                  ? "bg-[#178582] animate-pulse"
                  : isInferenceReady
                    ? "bg-[#BFA181]"
                    : "bg-[#D97706]"
                }`}
            />
            <span className="text-[var(--text-primary)]">
              {!backendStatus
                ? "Checking AI Server..."
                : allModelsReady
                  ? `${backendStatus.inference_source || "Server"} • Both Models Ready`
                  : isModelsLoading
                    ? "Models Initializing"
                    : isInferenceReady
                      ? `${backendStatus.inference_source || "Server"} • Partial Model Ready`
                      : backendStatus.server_online
                        ? "AI Models Unavailable"
                        : backendStatus.is_waking_up
                          ? "Space Waking Up"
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

      {(!backendStatus || !allModelsReady || !isInferenceReady || isModelsLoading) && (
        <div
          className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isModelsLoading
              ? "bg-[#178582]/10 border-[#178582]/35"
              : "bg-[#D97706]/10 border-[#D97706]/35"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {isModelsLoading ? (
              <RefreshCw className="w-4 h-4 text-[#178582] animate-spin shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-bold text-[var(--text-primary)]">
                {!backendStatus
                  ? "Connecting to AI inference backend..."
                  : isModelsLoading
                    ? "Models Initializing"
                    : !backendStatus.server_online
                      ? backendStatus.is_waking_up
                        ? "Hugging Face Space is waking up"
                        : "AI inference service unavailable"
                      : isInferenceReady
                        ? "One AI model is currently unavailable on the server"
                        : "AI Models Unavailable"}
              </p>
              <p className="text-[var(--text-secondary)]">
                {!backendStatus
                  ? "Checking DenseNet-169 and YOLOv7 status. Free Hugging Face Spaces sleep after inactivity and may take 30–60 seconds to wake up."
                  : isModelsLoading
                    ? backendStatus.message ||
                      "DenseNet-169 and YOLOv7 checkpoints are loading into memory on the Hugging Face Space. This page checks automatically until inference is ready."
                    : !backendStatus.server_online
                      ? backendStatus.message ||
                        "The free Hugging Face inference Space may be sleeping after inactivity and typically takes 30–60 seconds to start. Predictions are never fabricated."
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
          <div className="flex items-center gap-2 shrink-0">
            <PulseButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={refreshBackendHealth}
              disabled={isCheckingHealth}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingHealth ? "animate-spin" : ""}`} />
              <span>{isCheckingHealth ? "Checking Backend..." : "Retry / Wake Backend"}</span>
            </PulseButton>
            <Link to="/settings" className="shrink-0">
              <PulseButton variant="outline" size="sm">
                View Model Status
              </PulseButton>
            </Link>
          </div>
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
              accept="image/png,image/jpeg,image/webp,image/bmp,.png,.jpg,.jpeg,.webp,.bmp"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
              className="hidden"
            />

            {!selectedFile ? (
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
                className={`fracture-card relative border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-250 flex flex-col items-center justify-center min-h-[340px] ${isDragging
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
                  {(previewObjectUrl || previewUrl) ? (
                    <img
                      src={previewObjectUrl || previewUrl}
                      alt="Uploaded Radiograph Preview"
                      className="object-contain w-full max-h-[380px]"
                    />
                  ) : (
                    <RadarLoader message="Generating Radiograph Preview..." />
                  )}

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
                      className="absolute top-3 right-3 min-w-[44px] min-h-[44px] p-2.5 rounded-full bg-[#0A1828]/80 hover:bg-[#DC2626] text-white transition-colors cursor-pointer flex items-center justify-center"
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
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[#178582] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#178582]" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleClearImage}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#DC2626]/35 text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer disabled:opacity-50"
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
                {INITIAL_RESEARCH_ANALYSES.filter(
                  (sample) =>
                    !isPatientRole ||
                    (sample.patientId || "").toLowerCase() === lockedPatientId.toLowerCase()
                ).map((sample) => (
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
                      className={`flex items-start gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${selected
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
                value={isPatientRole ? lockedPatientId : patientIdInput}
                onChange={(e) => {
                  if (!isPatientRole) setPatientIdInput(e.target.value);
                }}
                readOnly={isPatientRole}
                disabled={isPatientRole}
                hint={
                  isPatientRole
                    ? "Locked to your authenticated Patient Portal ID."
                    : undefined
                }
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
              disabled={isSubmitting || isReadingPreview || !selectedFile}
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
