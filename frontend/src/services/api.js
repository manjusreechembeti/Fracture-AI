/**
 * API Service for Medical X-Ray AI Diagnostics
 * Connects to the Flask backend or provides client-side research simulation when offline.
 */

const API_BASE = (window.location.protocol === "file:" || !window.location.port)
  ? "http://127.0.0.1:5000"
  : "";

export async function checkBackendStatus() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${API_BASE}/api/status`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return {
      status: "offline",
      active_mode: "offline",
      mode_label: "Inference Server Offline",
      message: "Backend server offline.",
    };
  }
}

export const DEMO_ACCOUNTS = [
  {
    email: "researcher@mura-ai.org",
    username: "researcher",
    password: "mura2026",
    name: "Dr. Sarah Jenkins",
    role: "Lead Clinical Researcher",
    institution: "Stanford ML Group Collaboration"
  },
  {
    email: "doctor@hospital.org",
    username: "doctor",
    password: "medical2026",
    name: "Dr. V. Tarankanti",
    role: "Radiology Fellow",
    institution: "University Hospital"
  },
  {
    email: "admin@xray.ai",
    username: "admin",
    password: "password123",
    name: "System Administrator",
    role: "Platform Administrator",
    institution: "Radiology Department"
  }
];

export async function loginUser(identifier, password) {
  try {
    const res = await fetch(`${API_BASE}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password })
    });
    const data = await res.json();
    if (res.ok) {
      return { success: true, data };
    }
    return { success: false, error: data.message || "Invalid credentials." };
  } catch (err) {
    // Graceful fallback for offline demo credentials
    const id = (identifier || "").trim().toLowerCase();
    const matched = DEMO_ACCOUNTS.find(
      (a) => (a.email.toLowerCase() === id || a.username.toLowerCase() === id) && a.password === password
    );
    if (matched) {
      return {
        success: true,
        data: {
          status: "success",
          token: `demo-token-${Date.now()}`,
          user: {
            email: matched.email,
            name: matched.name,
            role: matched.role,
            institution: matched.institution
          },
          message: `Authenticated locally. Welcome back, ${matched.name}!`
        }
      };
    }
    return {
      success: false,
      error: "Invalid credentials. Please click a demo account below to quick-fill."
    };
  }
}

export async function logoutUser() {
  try {
    await fetch(`${API_BASE}/api/logout`, { method: "POST" });
  } catch (_) {
    // Pass
  }
  return { success: true };
}

export async function updateInferenceMode() {
  return checkBackendStatus();
}

export async function analyzeXrayImage(file, threshold = 0.20, selectedModel = "all") {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("threshold", threshold.toString());
  formData.append("model", selectedModel);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    body: formData,
    signal: controller.signal,
  });
  clearTimeout(timeout);

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || "AI inference service unavailable.");
  }
  return { success: true, data };
}
