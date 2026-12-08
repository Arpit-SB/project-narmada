import React, { useEffect, useState } from "react";
import { AlertTriangle, Droplets, PlusCircle } from "lucide-react";
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { api } from "../services/api";
import { DisclaimerBanner } from "../components/DisclaimerBanner";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export function WaterQualityPage() {
  const [readings, setReadings] = useState([]);
  const [ghats, setGhats] = useState([]);
  const [stationName, setStationName] = useState("Gwarighat");
  const [latitude, setLatitude] = useState("23.1095");
  const [longitude, setLongitude] = useState("79.9277");
  const [ph, setPh] = useState("7.2");
  const [dissolvedOxygen, setDissolvedOxygen] = useState("6.4");
  const [turbidity, setTurbidity] = useState("14.5");
  const [isSimulated, setIsSimulated] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadReadings = () => {
    api.getWaterReadings().then((res) => setReadings(res.readings || [])).catch(console.error);
  };

  useEffect(() => {
    loadReadings();
    api.getGhats().then(setGhats).catch(console.error);
  }, []);

  const handleStationChange = (name) => {
    setStationName(name);
    const match = ghats.find((g) => g.name === name);
    if (match) {
      setLatitude(String(match.latitude));
      setLongitude(String(match.longitude));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createWaterReading({
        station_name: stationName,
        latitude: Number(latitude),
        longitude: Number(longitude),
        ph: Number(ph),
        dissolved_oxygen: Number(dissolvedOxygen),
        turbidity: Number(turbidity),
        is_simulated: isSimulated,
      });
      loadReadings();
    } finally {
      setSubmitting(false);
    }
  };

  const ordered = [...readings].reverse();
  const chartData = {
    labels: ordered.map((r) => `${r.station_name.split(" ")[0]} (${new Date(r.reading_date).toLocaleDateString()})`),
    datasets: [
      {
        label: "pH",
        data: ordered.map((r) => r.ph),
        borderColor: "#0284c7",
        backgroundColor: "rgba(2, 132, 199, 0.15)",
        tension: 0.3,
      },
      {
        label: "Dissolved Oxygen (mg/L)",
        data: ordered.map((r) => r.dissolved_oxygen),
        borderColor: "#0d9488",
        backgroundColor: "rgba(13, 148, 136, 0.15)",
        tension: 0.3,
      },
      {
        label: "Turbidity (NTU)",
        data: ordered.map((r) => r.turbidity),
        borderColor: "#f97316",
        backgroundColor: "rgba(249, 115, 22, 0.15)",
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
          <Droplets className="h-6 w-6 text-[#88DECC]" />
          Module 3: Water Quality Intelligence & Anomaly Detection
        </h1>
        <p className="text-sm text-[#ECF1EF]/85 mt-1">
          Analyze pH, Dissolved Oxygen (DO), and Turbidity using Isolation Forest anomaly detection.
        </p>
      </div>

      <DisclaimerBanner compact />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-3">Narmada Water Quality Trends</h2>
          <div className="h-72">
            <Line
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { beginAtZero: true } },
              }}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <PlusCircle className="h-4 w-4 text-narmada-700" />
            Log Water Reading
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Station</label>
            <select
              value={stationName}
              onChange={(e) => handleStationChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {ghats.map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">pH</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="14"
                required
                value={ph}
                onChange={(e) => setPh(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">DO (mg/L)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="25"
                required
                value={dissolvedOxygen}
                onChange={(e) => setDissolvedOxygen(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Turb (NTU)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="2000"
                required
                value={turbidity}
                onChange={(e) => setTurbidity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isSimulated}
              onChange={(e) => setIsSimulated(e.target.checked)}
              className="rounded"
            />
            Mark reading as Simulated / Demo Data
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-600 text-white py-2 px-4 text-sm font-semibold hover:bg-teal-700 disabled:opacity-60"
          >
            {submitting ? "Evaluating..." : "Run Anomaly Detection & Save"}
          </button>
        </form>
      </div>

      {/* Readings Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-slate-900 mb-3">Station Readings & Isolation Forest Flags</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <th className="py-2 pr-4">Station</th>
              <th className="py-2 pr-4">pH</th>
              <th className="py-2 pr-4">DO (mg/L)</th>
              <th className="py-2 pr-4">Turbidity (NTU)</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Source</th>
              <th className="py-2">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {readings.map((r) => (
              <tr key={r.id} className={r.is_anomaly ? "bg-rose-50/50" : ""}>
                <td className="py-2.5 pr-4 font-medium text-slate-900">{r.station_name}</td>
                <td className="py-2.5 pr-4">{r.ph.toFixed(2)}</td>
                <td className="py-2.5 pr-4">{r.dissolved_oxygen.toFixed(2)}</td>
                <td className="py-2.5 pr-4">{r.turbidity.toFixed(1)}</td>
                <td className="py-2.5 pr-4">
                  {r.is_anomaly ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                      <AlertTriangle className="h-3 w-3" /> Anomaly
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      Normal
                    </span>
                  )}
                </td>
                <td className="py-2.5 pr-4 text-xs">
                  {r.is_simulated ? (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">Simulated</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-medium">Verified</span>
                  )}
                </td>
                <td className="py-2.5 text-xs text-slate-600">{r.anomaly_reason || "Within baseline range"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
