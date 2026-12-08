import React, { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { api } from "../services/api";
import { StatusBadge } from "../components/StatusBadge";

export function ReportsGeneratorPage() {
  const [ghats, setGhats] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState("");

  useEffect(() => {
    api.getGhats().then(setGhats).catch(console.error);
    api.getRecommendations().then(setRecommendations).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5FAF6] flex items-center gap-2">
          <FileText className="h-6 w-6 text-[#88DECC]" />
          Module 4: AI Report Generator & Recommendations
        </h1>
        <p className="text-sm text-[#ECF1EF]/85 mt-1">
          Summarize pollution incidents, highlight recurring problem zones, and download ReportLab PDF dossiers.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Filter PDF Scope by Ghat</label>
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Jabalpur Narmada Ghats</option>
            {ghats.map((g) => (
              <option key={g.name} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <a
          href={api.downloadPdfUrl(selectedLocation)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-narmada-700 text-white text-sm font-semibold hover:bg-narmada-900 shadow-sm"
        >
          <Download className="h-4 w-4" />
          Download Environmental PDF
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <div key={rec.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 text-sm">{rec.location_name}</h3>
              <StatusBadge value={rec.priority} />
            </div>
            <p className="text-sm text-slate-700">{rec.summary}</p>
            <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
              {rec.action_items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
