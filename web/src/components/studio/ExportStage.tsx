"use client";

import React, { useEffect, useRef, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import {
  EXPORT_PRESETS,
  type ExportPngResult,
  type ExportPresetId,
} from "@/lib/exportPng";

export function ExportStage({
  preset,
  exportStatus,
  exportError,
  exportedResult,
  exportedTitle,
  downloadAgainLabel,
  previewAlt,
  children,
}: {
  preset: ExportPresetId;
  exportStatus: string;
  exportError: string | null;
  exportedResult: ExportPngResult | null;
  exportedTitle: string;
  downloadAgainLabel: string;
  previewAlt: string;
  children: React.ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const dims = EXPORT_PRESETS[preset];
  const scale =
    containerWidth > 0 ? Math.min(1, containerWidth / dims.width) : 0.25;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const available = Math.floor(el.clientWidth);
      if (available <= 0) return;
      setContainerWidth(available);
    };

    updateWidth();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [dims.width]);

  const boxWidth =
    containerWidth > 0
      ? Math.min(containerWidth, Math.floor(dims.width * scale))
      : undefined;
  const boxHeight =
    containerWidth > 0 ? Math.max(1, Math.round(dims.height * scale)) : undefined;

  return (
    <div className="min-w-0 max-w-full space-y-3">
      <div role="status" aria-live="polite" className="sr-only-live">
        {exportStatus}
      </div>

      {exportError ? (
        <div className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--data-negative)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--data-negative)]">
          {exportError}
        </div>
      ) : null}

      {exportedResult ? (
        <div
          data-testid="export-verification-banner"
          className="flex flex-col gap-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--data-positive)] bg-[var(--bg-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-[var(--data-positive)]">
              {exportedTitle}
            </p>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {`${exportedResult.filename} · ${exportedResult.width}×${exportedResult.height}`}
              </BidiNum>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              data-testid="exported-png-preview"
              src={exportedResult.dataUrl}
              alt={`${previewAlt} (${exportedResult.width}×${exportedResult.height})`}
              className="h-16 w-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
            <a
              href={exportedResult.dataUrl}
              download={exportedResult.filename}
              className="inline-flex min-h-8 shrink-0 items-center rounded-[2px] border border-[var(--accent-maroon)] px-3 py-1 text-xs font-semibold text-[var(--accent-maroon)] hover:bg-[var(--accent-maroon)] hover:text-white"
            >
              {downloadAgainLabel}
            </a>
          </div>
        </div>
      ) : null}

      <div
        ref={stageRef}
        className="flex w-full max-w-full min-w-0 justify-center overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
      >
        <div
          dir="ltr"
          style={{
            width: boxWidth !== undefined ? `${boxWidth}px` : "100%",
            maxWidth: "100%",
            height: boxHeight !== undefined ? `${boxHeight}px` : undefined,
            aspectRatio:
              boxHeight !== undefined
                ? undefined
                : `${dims.width} / ${dims.height}`,
            position: "relative",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: `${dims.width}px`,
              height: `${dims.height}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
