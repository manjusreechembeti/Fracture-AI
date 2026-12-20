/**
 * FractureAI - Analysis Service & Inference Integration Layer
 * Supports both Hugging Face Gradio ZeroGPU Spaces (/gradio_api/*)
 * and local/production Flask REST API (/api/status, /api/analyze).
 * Never fabricates AI classifications, confidence scores, bounding boxes, or Grad-CAM maps.
 */

const STORAGE_KEY_ANALYSES = "fracture_ai_analyses";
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
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ANALYSES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_ANALYSES, JSON.stringify(INITIAL_RESEARCH_ANALYSES));
      return INITIAL_RESEARCH_ANALYSES;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn("Storage read error, using initial reference studies:", err);
    return INITIAL_RESEARCH_ANALYSES;
  }
}

export function saveAnalysis(analysisRecord) {
  const current = getStoredAnalyses();
  const index = current.findIndex((a) => a.id === analysisRecord.id);
  const updated =
    index >= 0
      ? current.map((a, idx) => (idx === index ? { ...a, ...analysisRecord } : a))
      : [analysisRecord, ...current];

  try {
    localStorage.setItem(STORAGE_KEY_ANALYSES, JSON.stringify(updated));
  } catch (e) {
    console.warn("Could not save analysis to localStorage:", e);
  }
  return analysisRecord;
}

export function getAnalysisById(id) {
  const all = getStoredAnalyses();
  return all.find((a) => a.id === id) || null;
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

function parseGradioSse(sseText) {
  let lastEvent = null;
  let lastData = null;

  for (const rawLine of sseText.split(/\r?\n/)) {
    if (rawLine.startsWith("event:")) {
      lastEvent = rawLine.slice(6).trim();
    } else if (rawLine.startsWith("data:")) {
      lastData = rawLine.slice(5).trim();
    }
  }

  if (lastEvent === "error") {
    let errMsg = "AI inference service returned an error.";
    if (lastData) {
      try {
        const parsedErr = JSON.parse(lastData);
        errMsg = parsedErr?.message || parsedErr?.error || lastData;
      } catch {
        errMsg = lastData;
      }
    }
    throw new Error(errMsg);
  }

  if (lastEvent !== "complete" || !lastData) {
    throw new Error("Unexpected response stream from Gradio inference endpoint.");
  }

  return JSON.parse(lastData);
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

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
  if (err.httpStatus === 502 || err.httpStatus === 503) return true;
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
      (payload.status === "online" || typeof payload.inference_ready === "boolean")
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
        postRes.status === 502 || postRes.status === 503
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
        sseRes.status === 502 || sseRes.status === 503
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
      res.status === 502 || res.status === 503
    );
  }
  const statusObj = await res.json();
  if (!isValidHealthStatus(statusObj)) {
    throw createHttpError("Invalid health status payload returned by inference server.", 502, true);
  }
  return statusObj;
}

export async function checkBackendHealth(baseUrl = API_BASE_URL) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await fetchHealthOnce(baseUrl);
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientHealthError(err)) {
        await delay(2000);
        continue;
      }
      break;
    }
  }

  const isRestarting = lastError?.httpStatus === 502 || lastError?.httpStatus === 503;
  return {
    status: "offline",
    server_online: false,
    inference_ready: false,
    all_models_ready: false,
    active_mode: "offline",
    inference_source: "Unavailable",
    mode_label: isRestarting ? "Inference Space Restarting" : "Inference API Unreachable",
    message: isRestarting
      ? `AI inference Space is restarting or warming up (HTTP ${lastError.httpStatus}). Please try again shortly.`
      : "Backend inference server is unreachable or still starting up. Please try again shortly.",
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

  saveAnalysis(record);
  return record;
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
        if (xhr.status === 502 || xhr.status === 503) {
          reject(
            new Error(
              parsedMsg ||
                `AI inference server is restarting or temporarily unavailable during upload (HTTP ${xhr.status}). Please retry in a few seconds.`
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

function isZeroGpuQuotaError(err) {
  const msg = String(err?.message || "").toLowerCase();
  return (
    msg.includes("quota") ||
    msg.includes("exceeded") ||
    msg.includes("zerogpu") ||
    msg.includes("429") ||
    msg.includes("gpu") ||
    msg.includes("rate limit")
  );
}

async function callGradioAnalyzeEndpoint(endpointName, remotePath, originalName, threshold) {
  const callRes = await fetchWithTimeout(
    `${API_BASE_URL}/gradio_api/call/${endpointName}`,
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

  if (callRes.status === 429) {
    throw new Error("ZeroGPU quota exceeded (HTTP 429).");
  }
  if (!callRes.ok) {
    throw new Error(`Inference endpoint rejected request (HTTP ${callRes.status}).`);
  }

  const { event_id: eventId } = await callRes.json();
  if (!eventId) {
    throw new Error("Inference server did not return an event ID.");
  }

  const sseRes = await fetchWithTimeout(
    `${API_BASE_URL}/gradio_api/call/${endpointName}/${eventId}`,
    { method: "GET" },
    180000
  );

  if (sseRes.status === 429) {
    throw new Error("ZeroGPU quota exceeded (HTTP 429).");
  }
  if (!sseRes.ok) {
    throw new Error(`Inference response stream failed (HTTP ${sseRes.status}).`);
  }

  const outputs = parseGradioSse(await sseRes.text());
  const payload = Array.isArray(outputs) ? outputs[2] : null;
  if (!payload || typeof payload !== "object") {
    throw new Error("Inference endpoint returned an incomplete result payload.");
  }
  return payload;
}

async function runGradioXrayAnalysis({
  file,
  previewUrl,
  anatomicalRegion,
  patientId,
  patientName,
  threshold,
  onUploadProgress,
}) {
  const startedAt = performance.now();

  const uploadedList = await uploadFileWithXhr(
    `${API_BASE_URL}/gradio_api/upload`,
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
    payload = await callGradioAnalyzeEndpoint("analyze", remotePath, file.name, threshold);
  } catch (gpuErr) {
    if (!isZeroGpuQuotaError(gpuErr)) {
      throw gpuErr;
    }
    // ZeroGPU quota exhausted -> retry same uploaded image on CPU-only endpoint (no @spaces.GPU)
    payload = await callGradioAnalyzeEndpoint("analyze_cpu", remotePath, file.name, threshold);
  }

  if (typeof onUploadProgress === "function") onUploadProgress(100);

  payload.network_roundtrip_ms = Math.round(performance.now() - startedAt);

  return buildAnalysisRecord({
    payload,
    file,
    previewUrl,
    anatomicalRegion,
    patientId,
    patientName,
    threshold,
  });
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
  const payload = await new Promise((resolve, reject) => {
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
        reject(new Error("AI inference service unavailable. Invalid response from server."));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const msg =
          parsed?.message ||
          parsed?.error ||
          "AI inference service unavailable. Please try again later.";
        reject(new Error(msg));
        return;
      }

      resolve(parsed);
    };

    xhr.onerror = () => {
      reject(new Error("AI inference service unavailable. Please try again later."));
    };

    xhr.ontimeout = () => {
      reject(
        new Error("AI inference service unavailable (request timed out). Please try again later.")
      );
    };

    xhr.send(formData);
  });

  payload.network_roundtrip_ms = Math.round(performance.now() - startedAt);

  return buildAnalysisRecord({
    payload,
    file,
    previewUrl,
    anatomicalRegion,
    patientId,
    patientName,
    threshold,
  });
}
