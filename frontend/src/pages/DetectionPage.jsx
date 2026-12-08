import React, { useEffect, useState } from "react";
import { Camera, CheckCircle2, Sparkles, Upload } from "lucide-react";
import { api } from "../services/api";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import { StatusBadge } from "../components/StatusBadge";

export function DetectionPage() {
  const [ghats, setGhats] = useState([]);
  const [locationName, setLocationName] = useState("Gwarighat");
  const [latitude, setLatitude] = useState("23.1095");
  const [longitude, setLongitude] = useState("79.9277");
  const [description, setDescription] = useState("");
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resultReport, setResultReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getGhats().then(setGhats).catch(console.error);
  }, []);

  const handleGhatChange = (name) => {
    setLocationName(name);
    const match = ghats.find((g) => g.name === name);
    if (match) {
      setLatitude(String(match.latitude));
      setLongitude(String(match.longitude));
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setResultReport(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("location_name", locationName);
      formData.append("latitude", latitude);
      formData.append("longitude", longitude);
      formData.append("description", description);
      formData.append("report_date", new Date(reportDate).toISOString());
      if (file) {
        formData.append("image", file);
      }
      const created = await api.createReport(formData);
      try {
        localStorage.setItem("riversentry_pending_admin_alert", JSON.stringify(created));
      } catch {
        // Ignore storage errors
      }
      setResultReport(created);
      setDescription("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
          <Camera className="h-6 w-6 text-[#88DECC]" />
          Module 1: AI Visible Waste Detection & Reporting
        </h1>
        <p className="text-sm text-[#ECF1EF]/85 mt-1">
          Upload a Narmada river photograph to detect visible floating waste, compute confidence scores, and pin it on the map.
        </p>
      </div>

      <DisclaimerBanner compact />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Submit Pollution Report</h2>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Narmada Ghat / Location</label>
            <select
              value={locationName}
              onChange={(e) => handleGhatChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {ghats.map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name} — {g.zone}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Observation Date & Time</label>
            <input
              type="datetime-local"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Observation Description</label>
            <textarea
              required
              minLength={5}
              rows={3}
              placeholder="e.g., Plastic bottles and polythene bags floating near the eastern ghat steps..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">River Photograph (JPG/PNG/WebP)</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-5 cursor-pointer hover:border-narmada-500 hover:bg-narmada-50/40 transition-colors">
              <Upload className="h-6 w-6 text-narmada-600 mb-1.5" />
              <span className="text-sm font-medium text-slate-700">
                {file ? file.name : "Click to upload river photo for AI inspection"}
              </span>
              <span className="text-xs text-slate-400 mt-0.5">Max 10 MB</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-narmada-700 text-white py-2.5 px-4 text-sm font-semibold hover:bg-narmada-900 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? "Running AI Waste Detection..." : "Analyze & Save Pollution Report"}
          </button>
        </form>

        {/* Preview & AI Results */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">AI Detection Output</h2>

          {previewUrl ? (
            <img
              src={previewUrl}
              alt="River upload preview"
              className="w-full h-56 object-cover rounded-lg border border-slate-200"
            />
          ) : (
            <div className="w-full h-56 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-sm text-slate-400">
              Uploaded photograph preview will appear here
            </div>
          )}

          {resultReport ? (
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Report #{resultReport.id} Saved & Mapped
                </span>
                <StatusBadge value={resultReport.status} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Primary Class</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {resultReport.ai_result?.primary_category}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Confidence</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {Math.round((resultReport.ai_result?.confidence || 0) * 100)}%
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Severity Score</div>
                  <div className="text-xs font-bold text-rose-700 mt-0.5">
                    {resultReport.severity_score} / 10
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-600 mb-1.5">
                  Detected Objects ({resultReport.ai_result?.waste_count || 0}) • Model:{" "}
                  <span className="font-mono">{resultReport.ai_result?.model_version}</span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {(resultReport.ai_result?.detected_objects || []).map((obj, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs px-3 py-1.5 rounded bg-slate-50 border border-slate-200"
                    >
                      <span className="font-semibold text-slate-800">{obj.label}</span>
                      <span className="text-slate-600">
                        Conf: {Math.round(obj.confidence * 100)}% • Box [{obj.bbox.join(", ")}]
                      </span>
                    </div>
                  ))}
                  {(!resultReport.ai_result?.detected_objects ||
                    resultReport.ai_result.detected_objects.length === 0) && (
                    <div className="text-xs text-slate-500">No high-confidence surface objects flagged.</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 leading-relaxed">
              Submit the form to run YOLO / visual waste analysis, generate confidence scores, and update the Narmada hotspot map.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
