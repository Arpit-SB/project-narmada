import React from "react";
import { AlertTriangle } from "lucide-react";

export function DisclaimerBanner({ compact = false }) {
  return (
    <div
      className={`rounded-xl border border-amber-300 bg-amber-50 text-amber-900 ${
        compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm"
      } flex items-start gap-2.5`}
    >
      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
      <p className="leading-relaxed">
        <strong>Scientific Guardrail:</strong> Visual AI detects visible surface waste only and cannot
        determine chemical contamination. Simulated readings are explicitly marked.{" "}
        <strong>This platform does not certify water as safe to drink.</strong>
      </p>
    </div>
  );
}
