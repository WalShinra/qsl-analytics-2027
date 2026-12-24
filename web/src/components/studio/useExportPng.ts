"use client";

import { useCallback, useRef, useState } from "react";
import {
  buildExportFilename,
  exportNodeToPng,
  type ExportPngResult,
  type ExportPresetId,
} from "@/lib/exportPng";
import type { Locale } from "@/lib/types";

export function useExportPng({
  kind,
  slug,
  locale,
  exportingMessage,
  successMessage,
  errorMessage,
  backgroundColor = "#FAF8F5",
  initialPreset = "social",
}: {
  kind: "match" | "compare" | "matrix" | "player";
  slug: string;
  locale: Locale;
  exportingMessage: string;
  successMessage: string;
  errorMessage: string;
  backgroundColor?: string;
  initialPreset?: ExportPresetId;
}) {
  const [preset, setPresetState] = useState<ExportPresetId>(initialPreset);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedResult, setExportedResult] = useState<ExportPngResult | null>(
    null,
  );
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const setPreset = useCallback((next: ExportPresetId) => {
    setPresetState(next);
    setExportedResult(null);
    setExportError(null);
  }, []);

  const clearExportResult = useCallback(() => {
    setExportedResult(null);
    setExportError(null);
  }, []);

  const handleExport = useCallback(async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setExportStatus(exportingMessage);

    const filename = buildExportFilename({ kind, slug, preset, locale });

    try {
      const result = await exportNodeToPng(canvasRef.current, {
        preset,
        filename,
        locale,
        backgroundColor,
      });
      setExportedResult(result);
      setExportStatus(`${successMessage} (${result.width}×${result.height})`);
    } catch {
      setExportError(errorMessage);
      setExportStatus(errorMessage);
    } finally {
      setIsExporting(false);
    }
  }, [
    backgroundColor,
    errorMessage,
    exportingMessage,
    isExporting,
    kind,
    locale,
    preset,
    slug,
    successMessage,
  ]);

  return {
    preset,
    setPreset,
    isExporting,
    exportStatus,
    exportError,
    exportedResult,
    canvasRef,
    handleExport,
    clearExportResult,
  };
}
