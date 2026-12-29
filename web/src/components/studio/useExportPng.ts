"use client";

import { useCallback, useRef, useState } from "react";
import {
  buildExportFilename,
  exportNodeToPng,
  type ExportBackgroundMode,
  type ExportKind,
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
  backgroundColor,
  backgroundMode = "paper",
  initialPreset = "social",
  pixelRatio = 2,
}: {
  kind: ExportKind;
  slug: string;
  locale: Locale;
  exportingMessage: string;
  successMessage: string;
  errorMessage: string;
  backgroundColor?: string;
  backgroundMode?: ExportBackgroundMode;
  initialPreset?: ExportPresetId;
  pixelRatio?: number;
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

    const filename = buildExportFilename({
      kind,
      slug,
      preset,
      locale,
      backgroundMode,
    });

    try {
      const result = await exportNodeToPng(canvasRef.current, {
        preset,
        filename,
        locale,
        backgroundColor,
        backgroundMode,
        pixelRatio,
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
    backgroundMode,
    errorMessage,
    exportingMessage,
    isExporting,
    kind,
    locale,
    pixelRatio,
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
