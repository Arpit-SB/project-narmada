const isLocalDevHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const DEFAULT_HOSTED_API =
  typeof window !== "undefined" && !isLocalDevHost ? "http://127.0.0.1:8000" : "";

const API_BASE = (
  (typeof window !== "undefined" && localStorage.getItem("riversentry_api_url")) ||
  import.meta.env.VITE_API_URL ||
  DEFAULT_HOSTED_API
).replace(/\/+$/, "");

function getAuthHeaders(extra = {}) {
  const token = localStorage.getItem("riversentry_token");
  return token ? { Authorization: `Bearer ${token}`, ...extra } : { ...extra };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: getAuthHeaders(options.headers || {}),
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      message = errData.detail || message;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response;
}

export const api = {
  baseUrl: API_BASE,

  // Auth
  login: (email, password) =>
    request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),

  register: (payload) =>
    request("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  me: () => request("/api/auth/me"),

  // Ghats & Overview
  getGhats: () => request("/api/ghats"),
  getOverview: () => request("/api/analytics/overview"),
  getRecommendations: () => request("/api/recommendations"),
  getActivityLogs: () => request("/api/activity-logs"),

  // Module 1: Detection & Reports
  previewDetection: (formData) =>
    request("/api/detect", {
      method: "POST",
      body: formData,
    }),

  createReport: (formData) =>
    request("/api/reports", {
      method: "POST",
      body: formData,
    }),

  getReports: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString();
    return request(`/api/reports${qs ? `?${qs}` : ""}`);
  },

  updateReportStatus: (reportId, status) =>
    request(`/api/reports/${reportId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }),

  predictWasteLocation: (reportId, flowSpeedMps = 0.85) =>
    request(`/api/reports/${reportId}/predict-location?flow_speed_mps=${encodeURIComponent(flowSpeedMps)}`),

  // Module 2: Hotspots
  getHotspots: () => request("/api/hotspots"),

  // Module 3: Water Quality
  getWaterReadings: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== false) query.set(k, String(v));
    });
    const qs = query.toString();
    return request(`/api/water-quality${qs ? `?${qs}` : ""}`);
  },

  createWaterReading: (payload) =>
    request("/api/water-quality", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // Module 4: PDF Export
  downloadPdfUrl: (location = "") => {
    const qs = location ? `?location=${encodeURIComponent(location)}` : "";
    return `${API_BASE}/api/reports/export/pdf${qs}`;
  },

  // Module 5: AI Assistant
  queryAssistant: (question, locationFilter = "") =>
    request("/api/assistant/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        location_filter: locationFilter || null,
      }),
    }),
};
