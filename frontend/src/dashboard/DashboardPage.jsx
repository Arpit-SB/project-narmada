import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Camera,
  Droplets,
  Flame,
  MapPin,
  Waves,
} from "lucide-react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { api } from "../services/api";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import { StatusBadge } from "../components/StatusBadge";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [reports, setReports] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getOverview(), api.getReports(), api.getRecommendations()])
      .then(([ov, reps, recs]) => {
        setOverview(ov);
        setReports(reps.slice(0, 5));
        setRecommendations(recs.slice(0, 3));
      })
      .catch((err) => setError(err.message));
  }, []);

  const hotspotChartData = overview
    ? {
        labels: overview.top_hotspots.map((h) => h.location_name),
        datasets: [
          {
            label: "Hotspot Risk Score",
            data: overview.top_hotspots.map((h) => h.hotspot_score),
            backgroundColor: overview.top_hotspots.map((h) =>
              h.risk_category === "critical"
                ? "#e11d48"
                : h.risk_category === "high"
                ? "#f97316"
                : h.risk_category === "moderate"
                ? "#eab308"
                : "#10b981"
            ),
            borderRadius: 6,
          },
        ],
      }
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
            <Waves className="h-6 w-6 text-[#88DECC]" />
            Project Narmada – RiverSentry AI
          </h1>
          <p className="text-sm text-[#ECF1EF]/85 mt-1">
            AI Environmental Intelligence Dashboard for the Narmada River Basin around Jabalpur.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/detect"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-narmada-700 text-white text-sm font-semibold hover:bg-narmada-900 shadow-sm"
          >
            <Camera className="h-4 w-4" />
            Upload River Photo
          </Link>
          <Link
            to="/map"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            <MapPin className="h-4 w-4 text-teal-600" />
            Open Smart Map
          </Link>
        </div>
      </div>

      <DisclaimerBanner />

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          Failed to load dashboard data: {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Pollution Reports</span>
            <Camera className="h-4 w-4 text-narmada-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {overview ? overview.total_reports : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {overview ? `${overview.status_counts.verified || 0} verified • ${overview.status_counts.pending || 0} pending` : "Loading..."}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Priority Hotspots</span>
            <Flame className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {overview ? overview.critical_or_high_hotspots : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {overview ? `Out of ${overview.hotspot_count} monitored ghats` : "Loading..."}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Water Quality Anomalies</span>
            <AlertCircle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {overview ? overview.water_anomalies : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {overview ? `Across ${overview.total_water_readings} sensor/demo logs` : "Loading..."}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Mean River Indicators</span>
            <Droplets className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-lg font-bold text-slate-900">
            {overview
              ? `pH ${overview.water_averages.ph} • DO ${overview.water_averages.dissolved_oxygen} mg/L`
              : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {overview ? `Avg Turbidity: ${overview.water_averages.turbidity} NTU` : "Loading..."}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Hotspot Risk Index by Narmada Ghat</h2>
            <Link to="/map" className="text-xs font-semibold text-narmada-700 hover:underline flex items-center gap-1">
              View Map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {hotspotChartData ? (
            <div className="h-64">
              <Bar
                data={hotspotChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Loading chart...
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">AI Action Recommendations</h2>
              <Bot className="h-4 w-4 text-teal-600" />
            </div>
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div key={rec.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-900">{rec.location_name}</span>
                    <StatusBadge value={rec.priority} />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rec.summary}</p>
                </div>
              ))}
            </div>
          </div>
          <Link
            to="/assistant"
            className="mt-4 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
          >
            <Bot className="h-4 w-4" />
            Ask Environmental AI Assistant
          </Link>
        </div>
      </div>

      {/* Recent Reports Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Recent Citizen & Authority Reports</h2>
          <Link to="/reports" className="text-xs font-semibold text-narmada-700 hover:underline">
            Export PDF Report →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <th className="py-2.5 pr-4">Location</th>
                <th className="py-2.5 pr-4">AI Detection</th>
                <th className="py-2.5 pr-4">Severity</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <tr key={rep.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-medium text-slate-900">{rep.location_name}</td>
                  <td className="py-3 pr-4 text-slate-600">
                    {rep.ai_result
                      ? `${rep.ai_result.primary_category} (${Math.round(rep.ai_result.confidence * 100)}%)`
                      : "Pending"}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-slate-800">{rep.severity_score}/10</td>
                  <td className="py-3 pr-4">
                    <StatusBadge value={rep.status} />
                  </td>
                  <td className="py-3 text-slate-500 text-xs">
                    {new Date(rep.report_date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
