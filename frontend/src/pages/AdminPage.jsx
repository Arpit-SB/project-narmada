import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { StatusBadge } from "../components/StatusBadge";

export function AdminPage() {
  const [reports, setReports] = useState([]);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");

  const loadAdminData = () => {
    Promise.all([api.getReports(), api.getActivityLogs()])
      .then(([reps, logList]) => {
        setReports(reps);
        setLogs(logList);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadAdminData();
  }, []);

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
