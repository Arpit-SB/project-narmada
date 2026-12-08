import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Compass,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Navigation,
  ShieldCheck,
  Volume2,
  Waves,
  X,
} from "lucide-react";
import { api } from "../services/api";
import { StatusBadge } from "../components/StatusBadge";

const LAST_ALERT_KEY = "riversentry_last_alerted_report_id";
const PENDING_ALERT_KEY = "riversentry_pending_admin_alert";
const ALERT_DURATION_SECONDS = 5;

export function AdminPage() {
  const [reports, setReports] = useState([]);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");
  const [warningReport, setWarningReport] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(ALERT_DURATION_SECONDS);
  const [flowSpeedMps, setFlowSpeedMps] = useState("0.85");
  const [predictingId, setPredictingId] = useState(null);
  const [prediction, setPrediction] = useState(null);

  const lastSeenIdRef = useRef(
    Number(localStorage.getItem(LAST_ALERT_KEY) || "0")
  );
  const initializedRef = useRef(false);
  const dismissTimerRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const sirenStopRef = useRef(null);

  const stopSirenSound = useCallback(() => {
    if (sirenStopRef.current) {
      sirenStopRef.current();
      sirenStopRef.current = null;
    }
  }, []);

  const startSirenSound = useCallback(() => {
    stopSirenSound();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const masterGain = ctx.createGain();

      // Sweeping emergency siren between ~620 Hz and ~960 Hz
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(790, ctx.currentTime);

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(2.0, ctx.currentTime);
      lfoGain.gain.setValueAtTime(170, ctx.currentTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1800, ctx.currentTime);

      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.12);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start();
      lfo.start();

      let stopped = false;
      sirenStopRef.current = () => {
        if (stopped) return;
        stopped = true;
        try {
          masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
          setTimeout(() => {
            try {
              osc.stop();
              lfo.stop();
              ctx.close();
            } catch {
              // Ignore cleanup errors
            }
          }, 120);
        } catch {
          // Ignore cleanup errors
        }
      };
    } catch {
      // Ignore Web Audio errors if blocked by browser
    }
  }, [stopSirenSound]);

  const clearAlertTimers = useCallback(() => {
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    stopSirenSound();
  }, [stopSirenSound]);

  const triggerRedWarning = useCallback(
    (report) => {
      if (!report) return;
      clearAlertTimers();

      const nextId = Math.max(lastSeenIdRef.current, Number(report.id || 0));
      lastSeenIdRef.current = nextId;
      try {
        localStorage.setItem(LAST_ALERT_KEY, String(nextId));
      } catch {
        // Ignore storage errors
      }

      setWarningReport(report);
      setSecondsLeft(ALERT_DURATION_SECONDS);
      startSirenSound();

      countdownTimerRef.current = setInterval(() => {
        setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);

      dismissTimerRef.current = setTimeout(() => {
        setWarningReport(null);
        clearAlertTimers();
      }, ALERT_DURATION_SECONDS * 1000);
    },
    [clearAlertTimers, startSirenSound]
  );

  const dismissWarning = () => {
    setWarningReport(null);
    clearAlertTimers();
  };

  const loadAdminData = useCallback(() => {
    Promise.all([api.getReports(), api.getActivityLogs()])
      .then(([reps, logList]) => {
        setReports(reps);
        setLogs(logList);

        if (reps.length > 0) {
          const newest = reps.reduce((max, r) => (r.id > max.id ? r : max), reps[0]);

          if (!initializedRef.current) {
            initializedRef.current = true;
            if (lastSeenIdRef.current === 0) {
              lastSeenIdRef.current = newest.id;
              localStorage.setItem(LAST_ALERT_KEY, String(newest.id));
            } else if (newest.id > lastSeenIdRef.current) {
              triggerRedWarning(newest);
            }
          } else if (newest.id > lastSeenIdRef.current) {
            triggerRedWarning(newest);
          }
        } else {
          initializedRef.current = true;
        }
      })
      .catch((err) => setError(err.message));
  }, [triggerRedWarning]);

  useEffect(() => {
    try {
      const pendingRaw = localStorage.getItem(PENDING_ALERT_KEY);
      if (pendingRaw) {
        localStorage.removeItem(PENDING_ALERT_KEY);
        const pendingReport = JSON.parse(pendingRaw);
        initializedRef.current = true;
        triggerRedWarning(pendingReport);
      }
    } catch {
      // Ignore malformed storage payload
    }

    loadAdminData();
    const pollTimer = setInterval(loadAdminData, 3000);

    return () => {
      clearInterval(pollTimer);
      clearAlertTimers();
    };
  }, [clearAlertTimers, loadAdminData, triggerRedWarning]);

  const handleStatusChange = async (reportId, nextStatus) => {
    try {
      await api.updateReportStatus(reportId, nextStatus);
      if (nextStatus === "resolved" && prediction?.report_id === reportId) {
        setPrediction(null);
      }
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePredictLocation = async (report) => {
    if (report.status === "resolved") return;
    setError("");
    setPredictingId(report.id);
    try {
      const speed = Math.min(5.0, Math.max(0.1, Number(flowSpeedMps) || 0.85));
      const res = await api.predictWasteLocation(report.id, speed);
      setPrediction(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setPredictingId(null);
    }
  };

  const downloadReportLogsJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      total_reports: reports.length,
      generated_reports: reports.map((r) => ({
        id: r.id,
        location_name: r.location_name,
        latitude: r.latitude,
        longitude: r.longitude,
        description: r.description,
        status: r.status,
        severity_score: r.severity_score,
        ai_category: r.ai_result?.primary_category || null,
        ai_confidence: r.ai_result?.confidence ?? null,
        report_date: r.report_date,
        created_at: r.created_at,
      })),
      audit_logs: logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "riversentry-report-logs.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reportAuditLogs = logs.filter((log) =>
    ["report_created", "pdf_exported", "report_status_updated"].includes(log.action)
  );

  return (
    <div className="space-y-6">
      {/* Full-Screen Red Warning Pop-up with Siren Sound (Auto-dismisses in 5s) */}
      {warningReport && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="waste-warning-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-red-700/95 backdrop-blur-sm p-4 sm:p-8 text-white"
        >
          <div className="w-full max-w-2xl rounded-2xl border-2 border-red-200 bg-red-800/95 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-red-600 border border-red-200 flex items-center justify-center animate-pulse shrink-0">
                  <AlertTriangle className="h-7 w-7 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-red-200 flex items-center gap-2">
                    <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                    Siren Alert Active • Auto-closing in {secondsLeft}s
                  </div>
                  <h2 id="waste-warning-title" className="text-2xl font-extrabold text-white">
                    WARNING: New Waste Reported
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={dismissWarning}
                aria-label="Close warning"
                className="rounded-lg p-1.5 text-red-100 hover:bg-red-600/70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-red-950/60 border border-red-300/40 p-4 space-y-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-red-200">
                  Location
                </div>
                <div className="text-base font-bold text-white mt-0.5">
                  #{warningReport.id} — {warningReport.location_name}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-red-200">
                  Report Description
                </div>
                <p className="text-sm sm:text-base text-white mt-1 leading-relaxed">
                  {warningReport.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg bg-red-900/80 border border-red-300/30 px-3.5 py-2.5 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-200 shrink-0" />
                  <div>
                    <div className="text-[11px] uppercase text-red-200 font-semibold">Latitude</div>
                    <div className="text-sm font-mono font-bold text-white">
                      {warningReport.latitude}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg bg-red-900/80 border border-red-300/30 px-3.5 py-2.5 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-200 shrink-0" />
                  <div>
                    <div className="text-[11px] uppercase text-red-200 font-semibold">Longitude</div>
                    <div className="text-sm font-mono font-bold text-white">
                      {warningReport.longitude}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-red-100">
              <span>This warning popup and siren will stop automatically after 5 seconds.</span>
              <button
                type="button"
                onClick={dismissWarning}
                className="px-3.5 py-1.5 rounded-lg bg-white text-red-800 font-bold hover:bg-red-50"
              >
                Dismiss ({secondsLeft}s)
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#88DECC]" />
            Authority Management & Audit Logs
          </h1>
          <p className="text-sm text-[#ECF1EF]/85 mt-1">
            Verify or resolve citizen pollution reports, monitor live siren alerts, and inspect generated report logs.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadReportLogsJson}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EEF1EA] text-[#122B2A] text-xs font-bold hover:bg-[#88DECC] shadow-sm self-start"
        >
          <Download className="h-4 w-4" />
          Export Report Logs (.json)
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Report Moderation Queue</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label htmlFor="river-speed" className="font-semibold text-slate-600 flex items-center gap-1">
              <Waves className="h-3.5 w-3.5 text-narmada-600" />
              Assumed River Flow (m/s):
            </label>
            <input
              id="river-speed"
              type="number"
              step="0.05"
              min="0.1"
              max="5.0"
              value={flowSpeedMps}
              onChange={(e) => setFlowSpeedMps(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono"
            />
            <span className="text-slate-400">
              ({((Number(flowSpeedMps) || 0.85) * 3.6).toFixed(1)} km/h)
            </span>
          </div>
        </div>

        {prediction && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-sky-700 shrink-0" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-sky-700">
                    Simulated Downstream Waste Drift Prediction • Report #{prediction.report_id}
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    Originated at {prediction.location_name} ({prediction.original_latitude},{" "}
                    {prediction.original_longitude})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrediction(null)}
                aria-label="Close prediction"
                className="p-1 text-slate-500 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-white border border-sky-200 px-3 py-2">
                <div className="text-slate-500 font-semibold">Predicted Current Coordinates</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5">
                  {prediction.predicted_latitude}, {prediction.predicted_longitude}
                </div>
              </div>
              <div className="rounded-lg bg-white border border-sky-200 px-3 py-2">
                <div className="text-slate-500 font-semibold">Elapsed Time & Drift Distance</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {prediction.elapsed_hours} hrs → {prediction.distance_km} km ({prediction.flow_speed_mps} m/s)
                </div>
              </div>
              <div className="rounded-lg bg-white border border-sky-200 px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="text-slate-500 font-semibold">Nearest Downstream Zone</div>
                  <div className="font-bold text-slate-900 mt-0.5">{prediction.nearest_ghat}</div>
                </div>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${prediction.predicted_latitude}&mlon=${prediction.predicted_longitude}#map=14/${prediction.predicted_latitude}/${prediction.predicted_longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-700 text-white font-semibold hover:bg-sky-800 shrink-0"
                >
                  Map <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <p className="text-[11px] text-sky-900">{prediction.disclaimer}</p>
          </div>
        )}

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <th className="py-2 pr-4">ID</th>
              <th className="py-2 pr-4">Location</th>
              <th className="py-2 pr-4">Severity</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reports.map((rep) => {
              const isResolved = rep.status === "resolved";
              return (
                <tr key={rep.id}>
                  <td className="py-2.5 pr-4 font-mono text-xs">#{rep.id}</td>
                  <td className="py-2.5 pr-4 font-medium">{rep.location_name}</td>
                  <td className="py-2.5 pr-4">{rep.severity_score}/10</td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge value={rep.status} />
                  </td>
                  <td className="py-2.5 flex flex-wrap gap-1.5">
                    {["verified", "resolved", "dismissed"].map((st) => (
                      <button
                        key={st}
                        onClick={() => handleStatusChange(rep.id, st)}
                        className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium capitalize hover:bg-slate-100"
                      >
                        Mark {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isResolved || predictingId === rep.id}
                      onClick={() => handlePredictLocation(rep)}
                      title={
                        isResolved
                          ? "Disabled: waste report is marked resolved"
                          : "Predict current downstream location based on river speed"
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-semibold ${
                        isResolved
                          ? "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-60"
                          : "border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100"
                      }`}
                    >
                      <Navigation className="h-3 w-3" />
                      {predictingId === rep.id
                        ? "Predicting..."
                        : isResolved
                        ? "Predict Disabled (Resolved)"
                        : "Predict Current Location"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detailed Log of All Generated Reports */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="h-4 w-4 text-narmada-700" />
            Generated Reports Log Details ({reports.length})
          </h2>
          <span className="text-xs text-slate-500">Persisted in DB & backend/logs/reports_audit.jsonl</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase">
              <th className="py-2 pr-3">ID</th>
              <th className="py-2 pr-3">Generated At</th>
              <th className="py-2 pr-3">Location</th>
              <th className="py-2 pr-3">Coordinates (Lat, Lng)</th>
              <th className="py-2 pr-3">Description</th>
              <th className="py-2 pr-3">AI Detection</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reports.map((rep) => (
              <tr key={`log-${rep.id}`} className="align-top">
                <td className="py-2.5 pr-3 font-mono font-semibold text-slate-800">#{rep.id}</td>
                <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                  {new Date(rep.created_at || rep.report_date).toLocaleString()}
                </td>
                <td className="py-2.5 pr-3 font-semibold text-slate-900">{rep.location_name}</td>
                <td className="py-2.5 pr-3 font-mono text-slate-700 whitespace-nowrap">
                  {rep.latitude}, {rep.longitude}
                </td>
                <td className="py-2.5 pr-3 text-slate-700 max-w-xs">{rep.description}</td>
                <td className="py-2.5 pr-3 text-slate-700 whitespace-nowrap">
                  {rep.ai_result
                    ? `${rep.ai_result.primary_category} (${Math.round(rep.ai_result.confidence * 100)}%)`
                    : "Pending"}
                </td>
                <td className="py-2.5">
                  <StatusBadge value={rep.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Report & Activity Audit Trail ({reportAuditLogs.length} report events / {logs.length} total)
        </h2>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="text-xs flex items-start justify-between gap-4 border-b border-slate-100 pb-1.5">
              <div>
                <span className="font-semibold text-slate-800">{log.action}</span>{" "}
                <span className="text-slate-600">— {log.details}</span>
              </div>
              <span className="text-slate-400 whitespace-nowrap">
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
