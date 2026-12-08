import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, MapPin, ShieldCheck, X } from "lucide-react";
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

  const lastSeenIdRef = useRef(
    Number(localStorage.getItem(LAST_ALERT_KEY) || "0")
  );
  const initializedRef = useRef(false);
  const dismissTimerRef = useRef(null);
  const countdownTimerRef = useRef(null);

  const clearAlertTimers = () => {
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
  };

  const triggerRedWarning = useCallback((report) => {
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

    countdownTimerRef.current = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    dismissTimerRef.current = setTimeout(() => {
      setWarningReport(null);
      clearAlertTimers();
    }, ALERT_DURATION_SECONDS * 1000);
  }, []);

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
  }, [loadAdminData, triggerRedWarning]);

  const handleStatusChange = async (reportId, nextStatus) => {
    try {
      await api.updateReportStatus(reportId, nextStatus);
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Full-Screen Red Warning Pop-up on New Waste Report (Auto-dismisses in 5s) */}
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
                  <div className="text-xs font-bold uppercase tracking-widest text-red-200">
                    Live Pollution Alert • Auto-closing in {secondsLeft}s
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
              <span>This warning popup will disappear automatically after 5 seconds.</span>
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

      <div>
        <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-[#88DECC]" />
          Authority Management & Audit Logs
        </h1>
        <p className="text-sm text-[#ECF1EF]/85 mt-1">
          Verify or resolve citizen pollution reports and review platform activity logs.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-slate-900 mb-3">Report Moderation Queue</h2>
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
            {reports.map((rep) => (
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-3">Recent Activity Logs</h2>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="text-xs flex items-center justify-between border-b border-slate-100 pb-1.5">
              <div>
                <span className="font-semibold text-slate-800">{log.action}</span>{" "}
                <span className="text-slate-600">— {log.details}</span>
              </div>
              <span className="text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
