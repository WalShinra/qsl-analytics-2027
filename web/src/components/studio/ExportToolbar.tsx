"use client";

import React from "react";
import { BidiNum } from "@/components/BidiNum";
import { EXPORT_PRESETS, type ExportPresetId } from "@/lib/exportPng";

export function ExportToolbar({
  preset,
  onPresetChange,
  onExport,
  isExporting,
  formatGroupLabel,
  socialLabel,
  broadcastLabel,
  lineupLabel,
  exportLabel,
  exportingLabel,
}: {
  preset: ExportPresetId;
  onPresetChange: (next: ExportPresetId) => void;
  onExport: () => void;
  isExporting: boolean;
  formatGroupLabel: string;
  socialLabel: string;
  broadcastLabel: string;
  lineupLabel?: string;
  exportLabel: string;
  exportingLabel: string;
}) {
  const options: Array<{ id: ExportPresetId; label: string }> = [
    { id: "social", label: socialLabel },
    { id: "broadcast", label: broadcastLabel },
    ...(lineupLabel ? [{ id: "lineup" as const, label: lineupLabel }] : []),
  ];

  return (
    <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="radiogroup"
        aria-label={formatGroupLabel}
        className="flex flex-wrap items-center gap-6 text-sm"
      >
        {options.map((opt) => {
          const active = preset === opt.id;
          const dims = EXPORT_PRESETS[opt.id];
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onPresetChange(opt.id)}
              className={`min-h-10 border-b-2 pb-1 whitespace-nowrap transition-colors ${
                active
                  ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                  : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {opt.label}{" "}
              <BidiNum
                className={`text-xs ${
                  active
                    ? "font-semibold text-[var(--accent-maroon)]"
                    : "font-medium text-[var(--text-secondary)]"
                }`}
              >
                {`${dims.width}×${dims.height}`}
              </BidiNum>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onExport}
        disabled={isExporting}
        className="inline-flex min-h-10 w-full shrink-0 items-center justify-center rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--accent-maroon)] px-5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:border-[var(--accent-maroon-hover)] hover:bg-[var(--accent-maroon-hover)] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {isExporting ? exportingLabel : exportLabel}
      </button>
    </div>
  );
}
