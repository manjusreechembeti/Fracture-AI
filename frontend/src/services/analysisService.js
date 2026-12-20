/**
 * FractureAI - Analysis Service & Inference Integration Layer
 * Supports both Hugging Face Gradio ZeroGPU Spaces (/gradio_api/*)
 * and local/production Flask REST API (/api/status, /api/analyze).
 * Never fabricates AI classifications, confidence scores, bounding boxes, or Grad-CAM maps.
 */

import {
  initAnalysisStorage,
  getAllAnalysesAsync,
  getAnalysisByIdAsync as fetchAnalysisByIdFromIdb,
  saveAnalysisAsync as persistAnalysisToIdb,
  deleteAnalysisAsync as removeAnalysisFromIdb,
  resetAnalysesStorageAsync as resetIdbStorage,
  clearAnalysesStorageAsync as clearIdbStorage,
  getStoredAnalysesSync,
  getAnalysisByIdSync,
} from "./analysisStorage";

const DEFAULT_HF_SPACE_URL = "https://24fe1a4439-fractureai-backend.hf.space";
const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
const ENV_BACKEND_TYPE = (import.meta.env.VITE_BACKEND_TYPE || "").trim().toLowerCase();

const isLocalFlaskOrigin =
  typeof window !== "undefined" &&
  (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") &&
  window.location.port === "5000";

export const API_BASE_URL =
  ENV_API_BASE || (isLocalFlaskOrigin ? "" : DEFAULT_HF_SPACE_URL);

export function isGradioBackend(baseUrl = API_BASE_URL) {
  if (ENV_BACKEND_TYPE === "gradio") return true;
  if (ENV_BACKEND_TYPE === "flask") return false;
  return Boolean(baseUrl && baseUrl.includes(".hf.space"));
}

export const INITIAL_RESEARCH_ANALYSES = [
  {
    id: "XR-2026-9042",
    patientId: "PT-8821",
    patientName: "James R. Miller",
    date: "2026-10-24T14:32:00Z",
    anatomicalRegion: "Wrist (XR_WRIST)",
    categoryKey: "Wrist",
    imageUrl:
      "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=800&q=80",
    imageFileName: "study1_wrist_positive.png",
    fileSizeKb: 642,
    imageMeta: { width: 500, height: 500, format: "PNG" },
    studyAbnormality: "ABNORMAL",
    consensusLabel: "High Consensus Abnormality (Reference Sample)",
    consensusType: "abnormal",
    urgency: "HIGH",
    inferenceProvider: "Stanford MURA Benchmark Reference",
    inferenceSource: "Reference Sample",
    totalLatencyMs: 83.0,
    isSimulated: true,
    isDemoSample: true,
    reviewStatus: "Pending",
    doctorNotes: "",
    reviewerName: "",
    reviewedAt: null,
    gradcam: {
      available: false,
      error: "Grad-CAM is generated live on uploaded X-rays via DenseNet-169.",
    },
    predictions: {
      densenet169: {
        available: true,
        modelName: "DenseNet-169",
        role: "MURA Abnormality Triage",
        predictedClass: "ABNORMAL",
        abnormalProbability: 0.924,
        normalProbability: 0.076,
        confidence: 0.924,
        latencyMs: 38.2,
        status: "Completed",
      },
      resnet50: {
        available: true,
        modelName: "ResNet-50",
        role: "Residual Feature Extraction",
        predictedClass: "ABNORMAL",
        abnormalProbability: 0.881,
        confidence: 0.881,
        latencyMs: 31.0,
        status: "Completed",
      },
      efficientnet_b0: {
        available: true,
        modelName: "EfficientNet-B0",
        role: "Edge-Optimized Triage",
        predictedClass: "ABNORMAL",
        abnormalProbability: 0.865,
        confidence: 0.865,
        latencyMs: 22.4,
        status: "Completed",
      },
      yolov7: {
        available: true,
        modelName: "YOLOv7 ONNX",
        role: "Bounding-Box Fracture Localization",
        predictedClass: "FRACTURE DETECTED",
        detectionsCount: 1,
        maxConfidence: 0.874,
        confidenceThreshold: 0.2,
        latencyMs: 44.8,
        status: "Completed",
        detections: [
          {
            bbox: [160, 180, 240, 320],
            confidence: 0.874,
            label: "Fracture",
            subRegion: "Distal Radius Metaphysis",
          },
        ],
      },
    },
    findingsSummary:
      "Reference MURA benchmark sample demonstrating DenseNet-169 abnormality screening with YOLOv7 candidate localization.",
  },
  {
    id: "XR-2026-9038",
    patientId: "PT-4412",
    patientName: "Emma Watson",
    date: "2026-10-23T11:15:00Z",
    anatomicalRegion: "Elbow (XR_ELBOW)",
    categoryKey: "Elbow",
    imageUrl:
      "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=800&q=80",
    imageFileName: "study2_elbow_supracondylar.png",
    fileSizeKb: 720,
    imageMeta: { width: 500, height: 500, format: "PNG" },
    studyAbnormality: "ABNORMAL",
    consensusLabel: "High Consensus Abnormality (Reference Sample)",
    consensusType: "abnormal",
    urgency: "HIGH",
    inferenceProvider: "Stanford MURA Benchmark Reference",
    inferenceSource: "Reference Sample",
    totalLatencyMs: 83.3,
    isSimulated: true,
    isDemoSample: true,
    reviewStatus: "Reviewed",
    doctorNotes:
      "Confirmed supracondylar fracture with posterior fat pad sign. Splint applied; orthopedic referral confirmed.",
    reviewerName: "Dr. Sarah Jenkins",
    reviewedAt: "2026-10-23T12:00:00Z",
    gradcam: {
      available: false,
      error: "Grad-CAM is generated live on uploaded X-rays via DenseNet-169.",
    },
    predictions: {
      densenet169: {
        available: true,
        modelName: "DenseNet-169",
        role: "MURA Abnormality Triage",
        predictedClass: "ABNORMAL",
        abnormalProbability: 0.885,
        normalProbability: 0.115,
        confidence: 0.885,
        latencyMs: 37.1,
        status: "Completed",
      },
      yolov7: {
        available: true,
        modelName: "YOLOv7 ONNX",
        role: "Bounding-Box Fracture Localization",
        predictedClass: "FRACTURE DETECTED",
        detectionsCount: 1,
        maxConfidence: 0.789,
        confidenceThreshold: 0.2,
        latencyMs: 46.2,
        status: "Completed",
        detections: [
          {
            bbox: [180, 200, 260, 310],
            confidence: 0.789,
            label: "Fracture",
            subRegion: "Supracondylar Distal Humerus",
          },
        ],
      },
    },
    findingsSummary:
      "Reference MURA elbow sample with physician-verified supracondylar fracture correlation.",
  },
  {
    id: "XR-2026-9021",
    patientId: "PT-8821",
    patientName: "James R. Miller",
    date: "2026-10-20T09:40:00Z",
    anatomicalRegion: "Hand (XR_HAND)",
    categoryKey: "Hand",
    imageUrl:
      "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
    imageFileName: "study3_hand_normal.png",
    fileSizeKb: 512,
    imageMeta: { width: 500, height: 500, format: "PNG" },
    studyAbnormality: "NORMAL",
    consensusLabel: "Concordant Normal (Reference Sample)",
    consensusType: "normal",
    urgency: "LOW",
    inferenceProvider: "Stanford MURA Benchmark Reference",
    inferenceSource: "Reference Sample",
    totalLatencyMs: 78.9,
    isSimulated: true,
    isDemoSample: true,
    reviewStatus: "Reviewed",
    doctorNotes:
      "No cortical interruption, joint dislocation, or periosteal reaction. Routine follow-up.",
    reviewerName: "Dr. V. Tarankanti",
    reviewedAt: "2026-10-20T10:15:00Z",
    gradcam: {
      available: false,
      error: "Grad-CAM is generated live on uploaded X-rays via DenseNet-169.",
    },
    predictions: {
      densenet169: {
        available: true,
        modelName: "DenseNet-169",
        role: "MURA Abnormality Triage",
        predictedClass: "NORMAL",
        abnormalProbability: 0.089,
        normalProbability: 0.911,
        confidence: 0.911,
        latencyMs: 36.4,
        status: "Completed",
      },
      yolov7: {
        available: true,
        modelName: "YOLOv7 ONNX",
        role: "Bounding-Box Fracture Localization",
        predictedClass: "NO FRACTURE DETECTED",
        detectionsCount: 0,
        maxConfidence: 0.0,
        confidenceThreshold: 0.2,
        latencyMs: 42.5,
        status: "Completed",
        detections: [],
      },
    },
    findingsSummary:
      "Reference MURA normal hand study with no detected candidate fracture boxes.",
  },
];

export function getStoredAnalyses() {
  initAnalysisStorage(INITIAL_RESEARCH_ANALYSES).catch(() => {});
  return getStoredAnalysesSync(INITIAL_RESEARCH_ANALYSES);
}

export async function getStoredAnalysesAsync() {
  return getAllAnalysesAsync(INITIAL_RESEARCH_ANALYSES);
}

export async function saveAnalysisAsync(analysisRecord) {
  return persistAnalysisToIdb(analysisRecord, INITIAL_RESEARCH_ANALYSES);
}

export function saveAnalysis(analysisRecord) {
  saveAnalysisAsync(analysisRecord).catch((e) => {
    console.warn("Could not save analysis to IndexedDB:", e);
  });
  return analysisRecord;
}

export function getAnalysisById(id) {
  initAnalysisStorage(INITIAL_RESEARCH_ANALYSES).catch(() => {});
  return getAnalysisByIdSync(id, INITIAL_RESEARCH_ANALYSES);
}

export async function getAnalysisByIdAsync(id) {
  return fetchAnalysisByIdFromIdb(id, INITIAL_RESEARCH_ANALYSES);
}

export async function updateDoctorReviewAsync(
  analysisId,
  { reviewStatus, doctorNotes, reviewerName }
) {
  const record = await getAnalysisByIdAsync(analysisId);
  if (!record) return null;

  const updated = {
    ...record,
    reviewStatus: reviewStatus || record.reviewStatus,
    doctorNotes: doctorNotes !== undefined ? doctorNotes : record.doctorNotes,
    reviewerName: reviewerName || record.reviewerName,
    reviewedAt: new Date().toISOString(),
  };

  await saveAnalysisAsync(updated);
  return updated;
}

export function updateDoctorReview(analysisId, { reviewStatus, doctorNotes, reviewerName }) {
  const record = getAnalysisById(analysisId);
  if (!record) return null;

  const updated = {
    ...record,
    reviewStatus: reviewStatus || record.reviewStatus,
    doctorNotes: doctorNotes !== undefined ? doctorNotes : record.doctorNotes,
    reviewerName: reviewerName || record.reviewerName,
    reviewedAt: new Date().toISOString(),
  };

  saveAnalysis(updated);
  return updated;
}

export function getPatientReports(patientId) {
  const all = getStoredAnalyses();
  if (!patientId) return [];
  const clean = patientId.trim().toLowerCase();
  return all.filter((a) => (a.patientId || "").toLowerCase() === clean);
}

export async function getPatientReportsAsync(patientId) {
  const all = await getStoredAnalysesAsync();
  if (!patientId) return [];
  const clean = patientId.trim().toLowerCase();
  return all.filter((a) => (a.patientId || "").toLowerCase() === clean);
}

export function canUserAccessStudy(user, study) {
  if (!user || !study) return false;
  if (user.role !== "Patient") return true;
  const userPid = String(user.patientId || "PT-8821").trim().toLowerCase();
  const studyPid = String(study.patientId || "").trim().toLowerCase();
  return Boolean(userPid && studyPid && userPid === studyPid);
}

export async function deleteAnalysisAsync(id) {
  return removeAnalysisFromIdb(id, INITIAL_RESEARCH_ANALYSES);
}

export async function resetAnalysesStorageAsync() {
  return resetIdbStorage(INITIAL_RESEARCH_ANALYSES);
}

export async function clearAnalysesStorageAsync() {
  return clearIdbStorage();
}

const ALLOWED_IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "bmp"]);
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/bmp",
]);
const HEIC_MIME_TYPES = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function sanitizeUserErrorMessage(rawMessage, fallbackMessage) {
  const fallback = fallbackMessage || "AI inference request could not be completed.";
  if (typeof rawMessage !== "string") return fallback;
  let cleaned = rawMessage
    .replace(/hf_[A-Za-z0-9]{10,}/g, "[redacted]")
    .replace(/(?:\/tmp\/gradio\/[^\s"']+|[A-Za-z]:\\[^\s"']+)/g, "")
    .trim();

  if (
    !cleaned ||
    cleaned === "null" ||
    cleaned === "undefined" ||
    cleaned.startsWith("{") ||
    cleaned.includes("Traceback (most recent call last)")
  ) {
    return fallback;
  }

  return cleaned.split(/\r?\n/)[0].slice(0, 260);
}

export function parseGradioSse(sseText) {
  if (typeof sseText !== "string" || !sseText.trim()) {
    const err = new Error("Inference server closed the response stream without returning data.");
    err.isIncompleteSse = true;
    throw err;
  }

  let lastEvent = null;
  let lastDataLines = [];
  let completedData = null;
  let errorData = null;

  const flushFrame = () => {
    const payloadStr = lastDataLines.join("\n").trim();
    if (lastEvent === "complete") {
      completedData = payloadStr;
    } else if (lastEvent === "error") {
      errorData = payloadStr;
    }
    lastEvent = null;
    lastDataLines = [];
  };

  for (const rawLine of sseText.split(/\r?\n/)) {
    if (rawLine.startsWith("event:")) {
      lastEvent = rawLine.slice(6).trim();
    } else if (rawLine.startsWith("data:")) {
      lastDataLines.push(rawLine.slice(5).trim());
    } else if (rawLine.trim() === "") {
      if (lastEvent !== null || lastDataLines.length > 0) {
        flushFrame();
      }
    }
  }
  if (lastEvent !== null || lastDataLines.length > 0) {
    flushFrame();
  }

  if (errorData !== null || lastEvent === "error") {
    let extracted = "";
    let isMasked = false;
    const rawErrText = errorData ?? "";

    if (!rawErrText || rawErrText === "null") {
      isMasked = true;
    } else {
      try {
        const parsedErr = JSON.parse(rawErrText);
        if (parsedErr && typeof parsedErr === "object") {
          const candidate = parsedErr.message || parsedErr.error || parsedErr.detail || "";
          if (candidate && typeof candidate === "string" && candidate !== "null") {
            extracted = candidate;
          } else {
            isMasked = true;
          }
        } else if (typeof parsedErr === "string" && parsedErr.trim()) {
          extracted = parsedErr;
        } else {
          isMasked = true;
        }
      } catch {
        extracted = rawErrText;
      }
    }

    const safeMessage = isMasked
      ? "The inference service encountered an unspecified error while processing this radiograph."
      : sanitizeUserErrorMessage(
          extracted,
          "AI inference service returned an error while processing this radiograph."
        );

    const err = new Error(safeMessage);
    err.isGradioSseError = true;
    err.isMaskedGradioError = isMasked;
    throw err;
  }

  if (completedData === null || !completedData) {
    const err = new Error(
      "Inference connection closed before results completed. Please try again."
    );
    err.isIncompleteSse = true;
    throw err;
  }

  try {
    return JSON.parse(completedData);
  } catch {
    const err = new Error("Inference stream returned malformed result data.");
    err.isIncompleteSse = true;
    throw err;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export const HEALTH_RETRY_DELAYS_MS = [2000, 6000];

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isTemporaryBackendStatus(status) {
  return status === 502 || status === 503 || status === 504;
}

export function isBackendModelsLoading(statusObj) {
  if (!statusObj || typeof statusObj !== "object") return false;
  return (
    statusObj.health_state === "loading" ||
    statusObj.status === "loading" ||
    Boolean(statusObj.initializing)
  );
}

function createHttpError(message, status, isTransient = false) {
  const err = new Error(message);
  err.httpStatus = status;
  err.isTransient = isTransient;
  return err;
}

function isTransientHealthError(err) {
  if (!err) return false;
  if (err.isTransient) return true;
  if (isTemporaryBackendStatus(err.httpStatus)) return true;
  if (err.name === "AbortError" || err.name === "TypeError") return true;
  const msg = String(err.message || "").toLowerCase();
  return msg.includes("failed to fetch") || msg.includes("network") || msg.includes("timed out");
}

function isValidHealthStatus(payload) {
  return Boolean(
    payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      typeof payload.server_online === "boolean" &&
      (payload.status === "online" ||
        payload.status === "loading" ||
        typeof payload.health_state === "string" ||
        typeof payload.inference_ready === "boolean")
  );
}

async function fetchHealthOnce(baseUrl) {
  if (isGradioBackend(baseUrl)) {
    const postRes = await fetchWithTimeout(
      `${baseUrl}/gradio_api/call/status`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: [] }),
      },
      20000
    );
    if (!postRes.ok) {
      throw createHttpError(
        `Health probe returned HTTP ${postRes.status}.`,
        postRes.status,
        isTemporaryBackendStatus(postRes.status)
      );
    }
    const { event_id: eventId } = await postRes.json();
    if (!eventId) {
      throw createHttpError("Missing Gradio status event ID.", 502, true);
    }

    const sseRes = await fetchWithTimeout(
      `${baseUrl}/gradio_api/call/status/${eventId}`,
      { method: "GET" },
      20000
    );
    if (!sseRes.ok) {
      throw createHttpError(
        `Health status stream returned HTTP ${sseRes.status}.`,
        sseRes.status,
        isTemporaryBackendStatus(sseRes.status)
      );
    }
    const outputs = parseGradioSse(await sseRes.text());
    const statusObj = Array.isArray(outputs) ? outputs[0] : null;
    if (!isValidHealthStatus(statusObj)) {
      throw createHttpError("Invalid health status payload returned by inference server.", 502, true);
    }
    return statusObj;
  }

  const res = await fetchWithTimeout(`${baseUrl}/api/status`, {}, 20000);
  if (!res.ok) {
    throw createHttpError(
      `Health probe returned HTTP ${res.status}.`,
      res.status,
      isTemporaryBackendStatus(res.status)
    );
  }
  const statusObj = await res.json();
  if (!isValidHealthStatus(statusObj)) {
    throw createHttpError("Invalid health status payload returned by inference server.", 502, true);
  }
  return statusObj;
}

export async function checkBackendHealth(
  baseUrl = API_BASE_URL,
  { retryDelays = HEALTH_RETRY_DELAYS_MS } = {}
) {
  let lastError = null;
  const delays = Array.isArray(retryDelays) ? retryDelays : HEALTH_RETRY_DELAYS_MS;
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await fetchHealthOnce(baseUrl);
    } catch (err) {
      lastError = err;
      if (attempt < delays.length && isTransientHealthError(err)) {
        await delay(delays[attempt]);
        continue;
      }
      break;
    }
  }

  const isLocalBackend = !baseUrl;
  const isTemporaryGatewayError = isTemporaryBackendStatus(lastError?.httpStatus);
  const isWakingUp = !isLocalBackend && (isTemporaryGatewayError || isTransientHealthError(lastError));
  return {
    status: "offline",
    health_state: isWakingUp && isTemporaryGatewayError ? "waking" : "offline",
    server_online: false,
    inference_ready: false,
    all_models_ready: false,
    is_waking_up: isWakingUp,
    active_mode: "offline",
    inference_source: "Unavailable",
    mode_label: isLocalBackend
      ? "Local Flask Server Stopped"
      : isTemporaryGatewayError
      ? "Inference Space Waking Up"
      : isWakingUp
      ? "Space Waking or Unreachable"
      : "Inference API Unavailable",
    message: isLocalBackend
      ? "Local Flask server on 127.0.0.1:5000 is not running (closing Antigravity stops tasks launched inside it). Run Start_FractureAI.bat for standalone local hosting, or use https://fracture-ai-phi.vercel.app."
      : isTemporaryGatewayError
      ? `Hugging Face inference Space is waking up from sleep or restarting (HTTP ${lastError.httpStatus}). Free Spaces sleep after inactivity and typically take 30–60 seconds to initialize.`
      : isWakingUp
      ? "Could not reach the AI inference Space yet. If it was sleeping due to inactivity, waking up can take 30–60 seconds."
      : lastError?.message ||
        "Backend inference server is unavailable or still starting up. Please try again shortly.",
  };
}

function normalizeProbability(val) {
  if (typeof val !== "number" || Number.isNaN(val)) return 0;
  return val > 1 ? val / 100 : val;
}

function buildAnalysisRecord({
  payload,
  file,
  previewUrl,
  anatomicalRegion,
  patientId,
  patientName,
  threshold,
}) {
  const densenetRaw = payload?.densenet_169 || {};
  const yoloRaw = payload?.yolov7 || {};
  const gradcamRaw = payload?.gradcam || {};
  const synthesis = payload?.clinical_synthesis || {};
  const imageMeta = payload?.image_meta || {};

  const densenetAvailable = Boolean(densenetRaw.available);
  const yoloAvailable = Boolean(yoloRaw.available);

  if (!densenetAvailable && !yoloAvailable) {
    throw new Error(
      "AI inference service unavailable. Neither DenseNet-169 nor YOLOv7 returned valid results."
    );
  }

  const isAbnormal = Boolean(
    densenetAvailable && (densenetRaw.is_abnormal ?? densenetRaw.prediction === "ABNORMAL")
  );
  const hasDetections = Boolean(
    yoloAvailable &&
      (yoloRaw.fracture_detected ||
        yoloRaw.clinical_findings_detected ||
        (yoloRaw.detections && yoloRaw.detections.length > 0))
  );

  let consensusType = "normal";
  if (yoloRaw.fracture_detected && isAbnormal) consensusType = "abnormal";
  else if (yoloRaw.fracture_detected || yoloRaw.clinical_findings_detected || isAbnormal) {
    consensusType = "warning";
  }

  const normalizedDetections = yoloAvailable
    ? (yoloRaw.detections || []).map((d) => ({
        bbox: d.bbox || d.box || [0, 0, 0, 0],
        confidence: normalizeProbability(d.confidence),
        classId: d.class_id ?? 0,
        label: d.label || "fracture",
        subRegion: d.subRegion || "Candidate Localization",
      }))
    : [];

  const uniqueId = `XR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const record = {
    id: uniqueId,
    patientId: patientId || "PT-DEMO",
    patientName: patientName || "Clinical Study",
    date: new Date().toISOString(),
    anatomicalRegion: anatomicalRegion || "Wrist (XR_WRIST)",
    categoryKey: (anatomicalRegion || "Wrist").split(" ")[0],
    imageUrl: previewUrl,
    imageFileName: imageMeta.filename || file.name,
    fileSizeKb: Math.round(file.size / 1024),
    imageMeta: {
      width: imageMeta.width || null,
      height: imageMeta.height || null,
      format: imageMeta.format || "PNG",
    },
    studyAbnormality: densenetAvailable
      ? isAbnormal
        ? "ABNORMAL"
        : "NORMAL"
      : yoloRaw.fracture_detected || yoloRaw.clinical_findings_detected
      ? "ABNORMAL"
      : "NORMAL",
    consensusLabel:
      synthesis.recommendation ||
      (isAbnormal ? "Abnormality Flagged by DenseNet-169" : "Screening Completed"),
    consensusType,
    urgency: synthesis.urgency || "EVALUATE",
    inferenceProvider: payload.inference_provider || payload.inference_source || "FractureAI Server",
    inferenceSource: payload.inference_source || "Server CPU",
    totalLatencyMs: payload.total_latency_ms ?? null,
    networkRoundtripMs: payload.network_roundtrip_ms ?? null,
    isSimulated: false,
    isDemoSample: false,
    reviewStatus: "Pending",
    doctorNotes: "",
    reviewerName: "",
    reviewedAt: null,
    gradcam: {
      available: Boolean(gradcamRaw.available),
      method: gradcamRaw.method || "Grad-CAM",
      targetLayer: gradcamRaw.target_layer || "features.norm5",
      targetClass: gradcamRaw.target_class || null,
      heatmapDataUrl: gradcamRaw.heatmap_base64 || null,
      overlayDataUrl: gradcamRaw.overlay_base64 || null,
      explanation:
        gradcamRaw.explanation ||
        "This visualization highlights image regions that influenced the model's prediction.",
      error: gradcamRaw.error || null,
    },
    predictions: {
      densenet169: densenetAvailable
        ? {
            available: true,
            modelName: densenetRaw.model_name || "DenseNet-169",
            role: densenetRaw.clinical_role || "MURA Abnormality Triage",
            predictedClass: densenetRaw.prediction || (isAbnormal ? "ABNORMAL" : "NORMAL"),
            abnormalProbability: densenetRaw.abnormality_probability ?? 0,
            normalProbability: densenetRaw.normal_probability ?? 0,
            confidence: normalizeProbability(
              densenetRaw.confidence ?? densenetRaw.abnormality_probability
            ),
            latencyMs: densenetRaw.latency_ms ?? null,
            status: "Completed",
          }
        : {
            available: false,
            modelName: densenetRaw.model_name || "DenseNet-169",
            error: densenetRaw.error || "DenseNet-169 unavailable.",
          },
      yolov7: yoloAvailable
        ? {
            available: true,
            modelName: yoloRaw.model_name || "YOLOv7 ONNX",
            role: yoloRaw.clinical_role || "Bounding-Box Fracture Localization",
            predictedClass:
              yoloRaw.prediction ||
              (hasDetections ? "FRACTURE DETECTED" : "NO FRACTURE DETECTED"),
            detectionsCount: yoloRaw.detections_count ?? normalizedDetections.length,
            maxConfidence: normalizeProbability(yoloRaw.max_confidence ?? 0),
            confidenceThreshold: yoloRaw.confidence_threshold ?? threshold,
            latencyMs: yoloRaw.latency_ms ?? null,
            status: "Completed",
            detections: normalizedDetections,
          }
        : {
            available: false,
            modelName: yoloRaw.model_name || "YOLOv7 ONNX",
            error: yoloRaw.error || "YOLOv7 unavailable.",
            detections: [],
          },
    },
    findingsSummary:
      synthesis.recommendation || "Automated inference completed via FractureAI backend.",
  };

  return record;
}

async function persistCompletedAnalysis(record) {
  try {
    await saveAnalysisAsync(record);
    return record;
  } catch (storageErr) {
    console.error("Failed to persist completed analysis:", storageErr);
    record._persistenceError =
      storageErr?.message ||
      "Browser IndexedDB could not store this completed analysis. Download your PDF report before refreshing.";
    return record;
  }
}

function uploadFileWithXhr(url, fieldName, file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append(fieldName, file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.timeout = 120000;

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        let parsedMsg = "";
        try {
          const errPayload = JSON.parse(xhr.responseText);
          parsedMsg = errPayload?.message || errPayload?.error || errPayload?.detail || "";
        } catch {
          // Non-JSON response (e.g., proxy HTML on 502/503)
        }

        if (xhr.status === 429) {
          reject(
            new Error(
              parsedMsg ||
                "Upload rate limit or ZeroGPU quota reached (HTTP 429). Please wait a moment and retry."
            )
          );
          return;
        }
        if (isTemporaryBackendStatus(xhr.status)) {
          reject(
            new Error(
              parsedMsg ||
                `AI inference Space is waking up or temporarily unavailable during upload (HTTP ${xhr.status}). Please retry in a few seconds.`
            )
          );
          return;
        }
        if (xhr.status === 413) {
          reject(
            new Error(
              parsedMsg || "Radiograph file exceeds the server upload size limit (HTTP 413)."
            )
          );
          return;
        }
        if (xhr.status >= 400 && xhr.status < 500) {
          reject(
            new Error(
              parsedMsg || `Radiograph upload was rejected by the server (HTTP ${xhr.status}).`
            )
          );
          return;
        }

        reject(
          new Error(
            parsedMsg || `Radiograph upload failed with server error (HTTP ${xhr.status}).`
          )
        );
        return;
      }

      try {
        resolve(JSON.parse(xhr.responseText));
      } catch {
        reject(new Error("Upload succeeded, but the server returned an invalid JSON response."));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Network error prevented radiograph upload. Check your connection or retry if the inference Space is restarting."
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new Error("Radiograph upload timed out after 120 seconds. Please check your connection and try again.")
      );
    };

    xhr.send(formData);
  });
}

export function isPermanentClientError(err) {
  if (!err) return false;
  if (err.isPermanentClientError) return true;
  if (err.httpStatus === 400 || err.httpStatus === 413 || err.httpStatus === 415 || err.httpStatus === 422) {
    return true;
  }
  const msg = String(err.message || "").toLowerCase();
  return (
    msg.includes("unsupported") ||
    msg.includes("corrupt") ||
    msg.includes("not a valid image") ||
    msg.includes("not a valid radiograph") ||
    msg.includes("invalid image") ||
    msg.includes("exceeds the maximum") ||
    msg.includes("exceeds the server") ||
    msg.includes("too small") ||
    msg.includes("empty (0 bytes)") ||
    msg.includes("zero bytes") ||
    msg.includes("10 mb")
  );
}

export function isZeroGpuQuotaError(err) {
  if (!err || isPermanentClientError(err)) return false;
  if (err.isQuotaError || err.isMaskedGradioError) return true;
  const msg = String(err.message || "").toLowerCase();
  return (
    msg.includes("quota") ||
    msg.includes("exceeded") ||
    msg.includes("zerogpu") ||
    msg.includes("429") ||
    msg.includes("gpu") ||
    msg.includes("rate limit")
  );
}

function buildGradioHttpError(status, stageLabel, rawBody = "") {
  let detail = "";
  if (rawBody) {
    try {
      const parsed = JSON.parse(rawBody);
      detail = parsed?.message || parsed?.error || parsed?.detail || "";
    } catch {
      // Ignore HTML/non-JSON bodies
    }
  }

  if (status === 413) {
    const err = new Error(
      sanitizeUserErrorMessage(detail, "Radiograph image exceeds the 10 MB maximum upload limit (HTTP 413).")
    );
    err.httpStatus = 413;
    err.isPermanentClientError = true;
    return err;
  }
  if (status === 429) {
    const err = new Error("ZeroGPU quota or rate limit exceeded (HTTP 429).");
    err.httpStatus = 429;
    err.isQuotaError = true;
    return err;
  }
  if (status === 502 || status === 503 || status === 504) {
    const err = new Error(
      `AI inference Space is restarting or temporarily unavailable (${stageLabel} HTTP ${status}). Please try again in a few seconds.`
    );
    err.httpStatus = status;
    err.isTransientServerError = true;
    return err;
  }
  if (status === 400 || status === 415 || status === 422) {
    const err = new Error(
      sanitizeUserErrorMessage(
        detail,
        `Invalid radiograph request (${stageLabel} HTTP ${status}). Please verify the image file.`
      )
    );
    err.httpStatus = status;
    err.isPermanentClientError = true;
    return err;
  }
  const err = new Error(
    sanitizeUserErrorMessage(detail, `Inference request failed (${stageLabel} HTTP ${status}).`)
  );
  err.httpStatus = status;
  return err;
}

const SSE_TRANSIENT_RETRY_DELAY_MS = 1500;

async function submitGradioInferenceJob(
  endpointName,
  remotePath,
  originalName,
  threshold,
  baseUrl = API_BASE_URL
) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let callRes;
    try {
      callRes = await fetchWithTimeout(
        `${baseUrl}/gradio_api/call/${endpointName}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: [
              {
                path: remotePath,
                orig_name: originalName,
                meta: { _type: "gradio.FileData" },
              },
              threshold,
            ],
          }),
        },
        30000
      );
    } catch (err) {
      if (err?.name === "AbortError") {
        const timeoutErr = new Error(
          "Inference submission timed out after 30 seconds while waiting for the server. Please retry."
        );
        timeoutErr.isTimeout = true;
        throw timeoutErr;
      }
      lastError = new Error(
        "Network error while contacting the AI inference server. Please check your connection and retry."
      );
      lastError.isTransientServerError = true;
      if (attempt === 0) {
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw lastError;
    }

    if (!callRes.ok) {
      const errText = await callRes.text().catch(() => "");
      const httpErr = buildGradioHttpError(callRes.status, "submit", errText);
      if (attempt === 0 && httpErr.isTransientServerError && !isPermanentClientError(httpErr)) {
        lastError = httpErr;
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw httpErr;
    }

    let callJson = null;
    try {
      callJson = await callRes.json();
    } catch {
      const parseErr = new Error("Inference server returned malformed job submission metadata.");
      parseErr.isTransientServerError = true;
      if (attempt === 0) {
        lastError = parseErr;
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw parseErr;
    }

    const eventId = callJson?.event_id;
    if (!eventId) {
      throw new Error("Inference server did not return a tracking event ID.");
    }
    return eventId;
  }

  throw lastError || new Error("Failed to submit AI inference job.");
}

async function readGradioSseResultForEvent(
  endpointName,
  eventId,
  baseUrl = API_BASE_URL
) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let sseRes;
    try {
      sseRes = await fetchWithTimeout(
        `${baseUrl}/gradio_api/call/${endpointName}/${eventId}`,
        { method: "GET" },
        180000
      );
    } catch (err) {
      if (err?.name === "AbortError") {
        const timeoutErr = new Error(
          "AI inference timed out after 180 seconds while waiting for results. Please try again."
        );
        timeoutErr.isTimeout = true;
        throw timeoutErr;
      }
      lastError = new Error("Network connection dropped while streaming inference results.");
      lastError.isTransientServerError = true;
      if (attempt === 0) {
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw lastError;
    }

    if (!sseRes.ok) {
      const errText = await sseRes.text().catch(() => "");
      const httpErr = buildGradioHttpError(sseRes.status, "stream", errText);
      // Safely reconnect to the SAME eventId once on transient 502/503/504 without creating duplicate jobs
      if (attempt === 0 && httpErr.isTransientServerError && !isPermanentClientError(httpErr)) {
        lastError = httpErr;
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw httpErr;
    }

    let sseText = "";
    try {
      sseText = await sseRes.text();
    } catch (readErr) {
      if (readErr?.name === "AbortError") {
        const timeoutErr = new Error(
          "AI inference stream timed out before completion. Please try again."
        );
        timeoutErr.isTimeout = true;
        throw timeoutErr;
      }
      const streamDropErr = new Error("Inference response stream was interrupted before completion.");
      streamDropErr.isIncompleteSse = true;
      if (attempt === 0) {
        lastError = streamDropErr;
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw streamDropErr;
    }

    try {
      const outputs = parseGradioSse(sseText);
      const payload = Array.isArray(outputs) ? outputs[2] : null;
      if (!payload || typeof payload !== "object") {
        const incompleteErr = new Error("Inference endpoint returned an incomplete result payload.");
        incompleteErr.isIncompleteSse = true;
        throw incompleteErr;
      }
      return payload;
    } catch (sseErr) {
      // Only re-poll the SAME eventId once if SSE stream was interrupted before event:complete
      if (attempt === 0 && sseErr?.isIncompleteSse) {
        lastError = sseErr;
        await delay(SSE_TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
      throw sseErr;
    }
  }

  throw lastError || new Error("Inference stream failed before returning results.");
}

export async function callGradioAnalyzeEndpoint(
  endpointName,
  remotePath,
  originalName,
  threshold,
  baseUrl = API_BASE_URL
) {
  const eventId = await submitGradioInferenceJob(
    endpointName,
    remotePath,
    originalName,
    threshold,
    baseUrl
  );
  return readGradioSseResultForEvent(endpointName, eventId, baseUrl);
}

async function runGradioXrayAnalysis({
  file,
  previewUrl,
  anatomicalRegion,
  patientId,
  patientName,
  threshold,
  onUploadProgress,
  baseUrl = API_BASE_URL,
}) {
  const startedAt = performance.now();

  const uploadedList = await uploadFileWithXhr(
    `${baseUrl}/gradio_api/upload`,
    "files",
    file,
    (pct) => {
      if (typeof onUploadProgress === "function") {
        onUploadProgress(Math.min(85, Math.round(pct * 0.85)));
      }
    }
  );

  const remotePath = Array.isArray(uploadedList) ? uploadedList[0] : null;
  if (!remotePath) {
    throw new Error("Failed to upload radiograph to ZeroGPU Space storage.");
  }

  if (typeof onUploadProgress === "function") onUploadProgress(95);

  let payload;
  try {
    payload = await callGradioAnalyzeEndpoint(
      "analyze",
      remotePath,
      file.name,
      threshold,
      baseUrl
    );
  } catch (gpuErr) {
    if (isPermanentClientError(gpuErr) || !isZeroGpuQuotaError(gpuErr)) {
      throw gpuErr;
    }
    // ZeroGPU quota exhausted (explicit or masked by Gradio) -> retry same uploaded image on CPU-only endpoint
    try {
      payload = await callGradioAnalyzeEndpoint(
        "analyze_cpu",
        remotePath,
        file.name,
        threshold,
        baseUrl
      );
    } catch (cpuErr) {
      if (cpuErr?.isMaskedGradioError) {
        throw new Error(
          "AI inference failed while processing the radiograph. Please verify the file is a valid PNG/JPG/WebP/BMP image (max 10 MB) and try again."
        );
      }
      throw cpuErr;
    }
  }

  if (typeof onUploadProgress === "function") onUploadProgress(100);

  payload.network_roundtrip_ms = Math.round(performance.now() - startedAt);

  const record = buildAnalysisRecord({
    payload,
    file,
    previewUrl,
    anatomicalRegion,
    patientId,
    patientName,
    threshold,
  });
  return persistCompletedAnalysis(record);
}

/**
 * Upload X-ray to either Gradio ZeroGPU (/gradio_api/*) or Flask (/api/analyze)
 * with real progress tracking. Builds study strictly from real model outputs.
 */
export async function runXrayAnalysis({
  file,
  previewUrl,
  anatomicalRegion,
  patientId,
  patientName,
  threshold = 0.2,
  onUploadProgress,
}) {
  if (!file || !(file instanceof File)) {
    throw new Error("A valid image file is required for backend inference.");
  }

  const ext = file.name && file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  const mime = String(file.type || "").toLowerCase();
  if (ext === "heic" || ext === "heif" || HEIC_MIME_TYPES.has(mime)) {
    const err = new Error(
      "HEIC/HEIF photos (common on iOS/Android cameras) are not supported directly. Please select a PNG, JPG/JPEG, WebP, or BMP image."
    );
    err.isPermanentClientError = true;
    throw err;
  }
  const hasAllowedExt = ALLOWED_IMAGE_EXTENSIONS.has(ext);
  const hasAllowedMimeFallback = !ext && ALLOWED_IMAGE_MIME_TYPES.has(mime);
  if (!hasAllowedExt && !hasAllowedMimeFallback) {
    const err = new Error(
      `Unsupported image format ".${ext || mime || "unknown"}". Allowed formats: PNG, JPG, JPEG, WebP, BMP.`
    );
    err.isPermanentClientError = true;
    throw err;
  }
  if (file.size === 0) {
    const err = new Error("Uploaded image file is empty (0 bytes).");
    err.isPermanentClientError = true;
    throw err;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    const err = new Error("Uploaded image exceeds the maximum allowed size of 10 MB.");
    err.isPermanentClientError = true;
    throw err;
  }

  if (isGradioBackend(API_BASE_URL)) {
    return runGradioXrayAnalysis({
      file,
      previewUrl,
      anatomicalRegion,
      patientId,
      patientName,
      threshold,
      onUploadProgress,
    });
  }

  const startedAt = performance.now();
  let payload;
  try {
    payload = await new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("threshold", String(threshold));
      formData.append("anatomical_region", anatomicalRegion || "Wrist (XR_WRIST)");

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE_URL}/api/analyze`, true);
      xhr.timeout = 120000;

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && typeof onUploadProgress === "function") {
          onUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        let parsed = null;
        try {
          parsed = JSON.parse(xhr.responseText);
        } catch {
          const invalidErr = new Error("AI inference service unavailable. Invalid response from server.");
          invalidErr.isLocalConnectionFailure = !API_BASE_URL && isTemporaryBackendStatus(xhr.status);
          reject(invalidErr);
          return;
        }

        if (xhr.status < 200 || xhr.status >= 300) {
          const msg =
            parsed?.message ||
            parsed?.error ||
            "AI inference service unavailable. Please try again later.";
          const statusErr = new Error(msg);
          statusErr.httpStatus = xhr.status;
          reject(statusErr);
          return;
        }

        resolve(parsed);
      };

      xhr.onerror = () => {
        const netErr = new Error(
          !API_BASE_URL
            ? "Local Flask server on 127.0.0.1:5000 stopped (run Start_FractureAI.bat or use https://fracture-ai-phi.vercel.app)."
            : "AI inference service unavailable. Please try again later."
        );
        netErr.isLocalConnectionFailure = !API_BASE_URL;
        reject(netErr);
      };

      xhr.ontimeout = () => {
        reject(
          new Error("AI inference service unavailable (request timed out). Please try again later.")
        );
      };

      xhr.send(formData);
    });
  } catch (flaskErr) {
    // If local Flask server (127.0.0.1:5000) stopped while tab was open (e.g. Antigravity closed),
    // automatically fail over to the live cloud Hugging Face ZeroGPU backend instead of failing.
    if (flaskErr?.isLocalConnectionFailure) {
      try {
        return await runGradioXrayAnalysis({
          file,
          previewUrl,
          anatomicalRegion,
          patientId,
          patientName,
          threshold,
          onUploadProgress,
          baseUrl: DEFAULT_HF_SPACE_URL,
        });
      } catch (cloudErr) {
        throw new Error(
          `Local Flask server (127.0.0.1:5000) is stopped and live cloud fallback failed: ${
            cloudErr?.message || "Inference Space unreachable."
          } Run Start_FractureAI.bat or visit https://fracture-ai-phi.vercel.app.`
        );
      }
    }
    throw flaskErr;
  }

  payload.network_roundtrip_ms = Math.round(performance.now() - startedAt);

  const record = buildAnalysisRecord({
    payload,
    file,
    previewUrl,
    anatomicalRegion,
    patientId,
    patientName,
    threshold,
  });
  return persistCompletedAnalysis(record);
}
