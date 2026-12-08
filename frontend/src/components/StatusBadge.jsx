import React from "react";

const STYLES = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  verified: "bg-rose-100 text-rose-800 border-rose-200",
  resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  dismissed: "bg-slate-100 text-slate-600 border-slate-200",
  critical: "bg-rose-600 text-white border-rose-700",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  moderate: "bg-amber-100 text-amber-800 border-amber-200",
  low: "bg-emerald-100 text-emerald-800 border-emerald-200",
  urgent: "bg-rose-100 text-rose-800 border-rose-200",
  medium: "bg-sky-100 text-sky-800 border-sky-200",
};

export function StatusBadge({ value }) {
  const key = (value || "").toLowerCase();
  const cls = STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cls}`}
    >
      {value}
    </span>
  );
}
