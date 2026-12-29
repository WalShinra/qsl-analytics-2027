"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import {
  buildExportFilename,
  EXPORT_PRESETS,
  exportNodeToPng,
  type ExportBackgroundMode,
  type ExportKind,
  type ExportPngResult,
  type ExportPresetId,
} from "@/lib/exportPng";
import type { Locale } from "@/lib/types";

export interface ExportPreviewCanvasRenderArgs {
  ref: React.RefObject<HTMLDivElement | null>;
  locale: Locale;
  preset: ExportPresetId;
  backgroundMode: ExportBackgroundMode;
}

export interface ExportPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  kind: ExportKind;
  slug: string;
  availablePresets?: ExportPresetId[];
  initialPreset?: ExportPresetId;
  pixelRatio?: number;
  previewAlt: string;
  renderCanvas: (args: ExportPreviewCanvasRenderArgs) => React.ReactNode;
}

const LANG_OPTIONS: Array<{ id: Locale; label: string; aria: string }> = [
  { id: "ar", label: "AR", aria: "العربية" },
  { id: "en", label: "EN", aria: "English" },
  { id: "fr", label: "FR", aria: "Français" },
];

export function ExportPreviewModal({
  open,
  onClose,
  title,
  kind,
  slug,
  availablePresets = ["social"],
  initialPreset,
  pixelRatio = 2,
  previewAlt,
  renderCanvas,
}: ExportPreviewModalProps) {
  const { locale: pageLocale, t } = useLanguage();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const defaultPreset =
    initialPreset && availablePresets.includes(initialPreset)
      ? initialPreset
      : availablePresets[0] ?? "social";

  const [langOverride, setLangOverride] = useState<Locale | null>(null);
  const [presetOverride, setPresetOverride] = useState<ExportPresetId | null>(null);
  const [backgroundMode, setBackgroundMode] =
    useState<ExportBackgroundMode>("paper");
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedResult, setExportedResult] = useState<ExportPngResult | null>(
    null,
  );
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [prevOpen, setPrevOpen] = useState(open);

  const exportLang = langOverride ?? pageLocale;
  const activePreset =
    presetOverride && availablePresets.includes(presetOverride)
      ? presetOverride
      : defaultPreset;

  // React-recommended render-time state adjustment when modal transitions closed -> open
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setLangOverride(null);
      setPresetOverride(null);
      setExportedResult(null);
      setExportError(null);
      setExportStatus("");
    }
  }

  // Open/close native <dialog> modal via showModal() + light-dismiss fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [open]);

  // Sync native close event (Esc / light-dismiss) back to parent state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleNativeClose);

    // Fallback for browsers without native closedBy support (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (
      typeof HTMLDialogElement !== "undefined" &&
      !("closedBy" in HTMLDialogElement.prototype)
    ) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          if (typeof dialog.close === "function") {
            dialog.close();
          } else {
            onClose();
          }
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      if (cleanupFallback) cleanupFallback();
    };
  }, [onClose]);

  const dims = EXPORT_PRESETS[activePreset];

  // Track preview viewport container dimensions cleanly
  useEffect(() => {
    if (!open) return;
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = Math.floor(el.clientWidth);
      const maxH = Math.max(
        320,
        Math.floor(
          (typeof window !== "undefined" ? window.innerHeight : 900) * 0.62,
        ),
      );
      if (w > 0) {
        setStageSize({ width: w, height: maxH });
      }
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateSize);
      return () => window.removeEventListener("resize", updateSize);
    }

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener("resize", updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, [open, activePreset]);

  const scale =
    stageSize.width > 0
      ? Math.min(
          1,
          (stageSize.width - 16) / dims.width,
          stageSize.height / dims.height,
        )
      : 0.32;

  const boxWidth = Math.max(1, Math.floor(dims.width * scale));
  const boxHeight = Math.max(1, Math.floor(dims.height * scale));

  const getPresetLabel = (id: ExportPresetId): string => {
    if (id === "broadcast") return t.matchStudio.formatBroadcast;
    if (id === "lineup") return t.matchStudio.formatLineup;
    return t.matchStudio.formatSocial;
  };

  const handleDownload = useCallback(async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setExportStatus(t.studio.modal.downloading);

    const filename = buildExportFilename({
      kind,
      slug,
      preset: activePreset,
      locale: exportLang,
      backgroundMode,
    });

    try {
      const result = await exportNodeToPng(canvasRef.current, {
        preset: activePreset,
        filename,
        locale: exportLang,
        backgroundMode,
        pixelRatio: Math.max(2, pixelRatio),
      });
      setExportedResult(result);
      setExportStatus(
        `${t.studio.modal.exportReady} (${result.width}×${result.height})`,
      );
    } catch {
      setExportError(t.studio.modal.exportError);
      setExportStatus(t.studio.modal.exportError);
    } finally {
      setIsExporting(false);
    }
  }, [
    activePreset,
    backgroundMode,
    exportLang,
    isExporting,
    kind,
    pixelRatio,
    slug,
    t.studio.modal.downloading,
    t.studio.modal.exportError,
    t.studio.modal.exportReady,
  ]);

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open && typeof dialog.close === "function") {
      dialog.close();
    } else {
      onClose();
    }
  };

  const m = t.studio.modal;

  return (
    <dialog
      ref={dialogRef}
      data-testid="export-preview-modal"
      aria-labelledby={titleId}
      className="studio-export-dialog"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {open ? (
        <div className="flex max-h-[90dvh] flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <h1
                id={titleId}
                className="font-editorial truncate text-lg font-semibold text-[var(--text-primary)] sm:text-xl"
              >
                {title ?? m.title}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleCloseClick}
              aria-label={m.closeLabel}
              className="inline-flex min-h-8 shrink-0 items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
            >
              {m.closeLabel}
            </button>
          </div>

          {/* Studio Control Bar: Language (AR|EN|FR) + Format + Background + HD Download */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              {/* Export language switcher (independent of active page locale) */}
              <div className="flex items-center gap-2">
                <span className="text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  {m.langLabel}
                </span>
                <div
                  role="radiogroup"
                  aria-label={m.langLabel}
                  className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
                >
                  {LANG_OPTIONS.map((opt) => {
                    const active = exportLang === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={`${m.langLabel}: ${opt.aria}`}
                        onClick={() => {
                          setLangOverride(opt.id);
                          setExportedResult(null);
                          setExportError(null);
                        }}
                        className={`min-h-7 rounded-[2px] px-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[var(--accent-maroon)] text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format switcher (when multiple presets apply) */}
              {availablePresets.length > 1 ? (
                <div className="flex items-center gap-2">
                  <span className="text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                    {m.formatLabel}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={m.formatLabel}
                    className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
                  >
                    {availablePresets.map((pid) => {
                      const active = activePreset === pid;
                      const pd = EXPORT_PRESETS[pid];
                      return (
                        <button
                          key={pid}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setPresetOverride(pid);
                            setExportedResult(null);
                            setExportError(null);
                          }}
                          className={`min-h-7 rounded-[2px] px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                            active
                              ? "bg-[var(--accent-maroon)] text-white"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {getPresetLabel(pid)}{" "}
                          <BidiNum className="text-[0.6875rem] opacity-90">
                            {`${pd.width}×${pd.height}`}
                          </BidiNum>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Background mode switcher: Paper vs Transparent TV Overlay */}
              <div className="flex items-center gap-2">
                <span className="text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  {m.bgLabel}
                </span>
                <div
                  role="radiogroup"
                  aria-label={m.bgLabel}
                  className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
                >
                  {(
                    [
                      { id: "paper", label: m.bgPaper },
                      { id: "transparent", label: m.bgTransparent },
                    ] as const
                  ).map((opt) => {
                    const active = backgroundMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setBackgroundMode(opt.id);
                          setExportedResult(null);
                          setExportError(null);
                        }}
                        className={`min-h-7 rounded-[2px] px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          active
                            ? "bg-[var(--accent-maroon)] text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--accent-maroon)] px-4 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:border-[var(--accent-maroon-hover)] hover:bg-[var(--accent-maroon-hover)] disabled:cursor-wait disabled:opacity-70"
            >
              {isExporting ? m.downloading : m.downloadHd}
            </button>
          </div>

          {/* Live Preview Stage + Status */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            <div role="status" aria-live="polite" className="sr-only-live">
              {exportStatus}
            </div>

            {backgroundMode === "transparent" ? (
              <p className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                {m.transparentHint}
              </p>
            ) : null}

            {exportError ? (
              <div className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--data-negative)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--data-negative)]">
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
                    {m.exportReady}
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
                    className="h-14 w-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
                  />
                  <a
                    href={exportedResult.dataUrl}
                    download={exportedResult.filename}
                    className="inline-flex min-h-8 shrink-0 items-center rounded-[2px] border border-[var(--accent-maroon)] px-3 py-1 text-xs font-semibold text-[var(--accent-maroon)] hover:bg-[var(--accent-maroon)] hover:text-white"
                  >
                    {m.downloadAgain}
                  </a>
                </div>
              </div>
            ) : null}

            <div
              ref={stageRef}
              className={`flex w-full min-w-0 justify-center overflow-hidden rounded-[2px] border border-[var(--border-subtle)] p-2 ${
                backgroundMode === "transparent"
                  ? "studio-transparent-grid"
                  : "bg-[var(--bg-elevated)]"
              }`}
            >
              <div
                dir="ltr"
                style={{
                  width: `${boxWidth}px`,
                  height: `${boxHeight}px`,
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
                  {renderCanvas({
                    ref: canvasRef,
                    locale: exportLang,
                    preset: activePreset,
                    backgroundMode,
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
