import React, { useEffect, useState } from "react";
import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { Filter, MapPin } from "lucide-react";
import { api } from "../services/api";
import { StatusBadge } from "../components/StatusBadge";

const JABALPUR_CENTER = [23.115, 79.885];

const RISK_COLORS = {
  critical: "#e11d48",
  high: "#f97316",
  moderate: "#eab308",
  low: "#10b981",
};

export function PollutionMapPage() {
  const [reports, setReports] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [ghats, setGhats] = useState([]);
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [showHotspots, setShowHotspots] = useState(true);

  const loadData = () => {
    Promise.all([
      api.getReports({
        location: locationFilter,
        status: statusFilter,
        start_date: startDate ? `${startDate}T00:00:00Z` : "",
      }),
      api.getHotspots(),
      api.getGhats(),
    ])
      .then(([reps, hs, gh]) => {
        setReports(reps);
        setHotspots(hs);
        setGhats(gh);
      })
      .catch(console.error);
  };

  useEffect(() => {
    loadData();
  }, [locationFilter, statusFilter, startDate]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
            <MapPin className="h-6 w-6 text-[#88DECC]" />
            Smart Narmada Pollution & Hotspot Map
          </h1>
          <p className="text-sm text-[#ECF1EF]/85 mt-1">
            Interactive Jabalpur river basin view showing reported incidents and density-weighted hotspots.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showHotspots}
            onChange={(e) => setShowHotspots(e.target.checked)}
            className="rounded text-narmada-700"
          />
          Show Hotspot Density Rings
        </label>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Ghat / Location
          </label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Jabalpur Ghats</option>
            {ghats.map((g) => (
              <option key={g.name} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Report Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            onClick={() => {
              setLocationFilter("");
              setStatusFilter("");
              setStartDate("");
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Map + Hotspot Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="h-[480px] w-full">
            <MapContainer center={JABALPUR_CENTER} zoom={12} className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {showHotspots &&
                hotspots.map((hs) => (
                  <Circle
                    key={`hs-${hs.id}`}
                    center={[hs.latitude, hs.longitude]}
                    radius={450 + hs.report_count * 260}
                    pathOptions={{
                      color: RISK_COLORS[hs.risk_category] || "#0284c7",
                      fillColor: RISK_COLORS[hs.risk_category] || "#0284c7",
                      fillOpacity: 0.2,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-bold text-slate-900">{hs.location_name} Hotspot</div>
                        <div>Risk: <strong className="uppercase">{hs.risk_category}</strong></div>
                        <div>Reports: {hs.report_count} (Verified: {hs.verified_count})</div>
                        <div>Score: {hs.hotspot_score}</div>
                      </div>
                    </Popup>
                  </Circle>
                ))}

              {reports.map((rep) => (
                <CircleMarker
                  key={`rep-${rep.id}`}
                  center={[rep.latitude, rep.longitude]}
                  radius={8}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 2,
                    fillColor:
                      rep.status === "resolved"
                        ? "#10b981"
                        : rep.severity_score >= 7.5
                        ? "#e11d48"
                        : "#0284c7",
                    fillOpacity: 0.95,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 max-w-[220px]">
                      <div className="font-bold text-slate-900">
                        #{rep.id} • {rep.location_name}
                      </div>
                      <p className="text-slate-600">{rep.description}</p>
                      <div>
                        AI: <strong>{rep.ai_result?.primary_category || "N/A"}</strong> (
                        {rep.ai_result ? `${Math.round(rep.ai_result.confidence * 100)}%` : "—"})
                      </div>
                      <div>Severity: {rep.severity_score}/10 • Status: {rep.status}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>

        {/* Hotspot Ranking */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 max-h-[480px] overflow-y-auto">
          <h2 className="text-base font-bold text-slate-900">Hotspot Priority Ranking</h2>
          {hotspots.map((hs) => (
            <div key={hs.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-slate-900">{hs.location_name}</span>
                <StatusBadge value={hs.risk_category} />
              </div>
              <div className="text-xs text-slate-600 flex justify-between">
                <span>Reports: {hs.report_count} ({hs.verified_count} verified)</span>
                <span className="font-semibold">Score: {hs.hotspot_score}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
