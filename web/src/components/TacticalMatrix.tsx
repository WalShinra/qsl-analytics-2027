"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { CanvasFooter, CanvasHeader } from "@/components/studio/primitives";
import { STUDIO_COLORS, STUDIO_FONTS } from "@/components/studio/tokens";
import { useExportPng } from "@/components/studio/useExportPng";
import { getClubAbbr } from "@/lib/club-branding";
import {
  formatDecimal,
  formatSignedDecimal,
  getLocalizedText,
} from "@/lib/format";
import {
  buildAxisScale,
  buildMatrixPoints,
  MATRIX_MODES,
  projectPoint,
  projectX,
  projectY,
  resolveCollisions,
  resolveLeagueMean,
  type MatrixMode,
  type PlotRect,
  type ResolvedMatrixMarker,
} from "@/lib/tacticalMatrix";
import type { ClubProfile, LeagueTacticalAverages, Locale } from "@/lib/types";

function formatAxisValue(
  value: number,
  decimals: number,
  suffix = "",
): string {
  return `${formatDecimal(value, decimals)}${suffix}`;
}

function interpolateTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    String(values[k] ?? ""),
  );
}

function computePlotGeometry(
  clubs: readonly ClubProfile[],
  leagueAverages: LeagueTacticalAverages | null,
  mode: MatrixMode,
  width: number,
  height: number,
  crestSize: number,
  abbrSize: number,
  exportMode: boolean,
) {
  const { points, excluded } = buildMatrixPoints(clubs, mode);
  const spec = MATRIX_MODES[mode];
  const mean = resolveLeagueMean(points, leagueAverages, mode);

  const xAxis = buildAxisScale(
    points.map((p) => p.x),
    mean.x,
    spec.x.invert,
  );
  const yAxis = buildAxisScale(
    points.map((p) => p.y),
    mean.y,
    spec.y.invert,
  );

  const padLeft = exportMode ? 104 : width < 480 ? 64 : 74;
  const padRight = exportMode ? 72 : width < 480 ? 40 : 46;
  const padTop = exportMode ? 58 : 30;
  const padBottom = exportMode ? 76 : 52;

  const rect: PlotRect = {
    left: padLeft,
    top: padTop,
    width: Math.max(120, width - padLeft - padRight),
    height: Math.max(120, height - padTop - padBottom),
  };

  const projected = points.map((p) => ({
    ...p,
    ...projectPoint(p.x, p.y, xAxis, yAxis, rect),
  }));

  const markerWidth = crestSize + (exportMode ? 22 : 16);
  const markerHeight = crestSize + abbrSize + (exportMode ? 16 : 14);

  const markers = resolveCollisions(projected, {
    markerWidth,
    markerHeight,
    rect,
    maxShift: markerHeight * 1.4,
    iterations: 80,
  });

  const meanPx = mean.x !== null ? projectX(mean.x, xAxis, rect) : null;
  const meanPy = mean.y !== null ? projectY(mean.y, yAxis, rect) : null;

  return {
    spec,
    mean,
    xAxis,
    yAxis,
    rect,
    markers,
    excluded,
    meanPx,
    meanPy,
  };
}

function MatrixPlotScene({
  clubs,
  leagueAverages,
  mode,
  locale,
  width,
  height,
  crestSize,
  abbrSize,
  exportMode = false,
  activeClubId,
  onSelectClub,
}: {
  clubs: readonly ClubProfile[];
  leagueAverages: LeagueTacticalAverages | null;
  mode: MatrixMode;
  locale: Locale;
  width: number;
  height: number;
  crestSize: number;
  abbrSize: number;
  exportMode?: boolean;
  activeClubId?: string | null;
  onSelectClub?: (id: string | null) => void;
}) {
  const { t } = useLanguage();
  const m = t.dashboard.matrix;
  const isArabic = locale === "ar";
  const uiFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const monoFont = STUDIO_FONTS.mono;

  const geo = useMemo(
    () =>
      computePlotGeometry(
        clubs,
        leagueAverages,
        mode,
        width,
        height,
        crestSize,
        abbrSize,
        exportMode,
      ),
    [
      clubs,
      leagueAverages,
      mode,
      width,
      height,
      crestSize,
      abbrSize,
      exportMode,
    ],
  );

  const rawXLabel =
    mode === "efficiency"
      ? m.xEfficiency
      : mode === "style"
        ? m.xStyle
        : m.xPressing;
  const rawYLabel =
    mode === "efficiency"
      ? m.yEfficiency
      : mode === "style"
        ? m.yStyle
        : m.yPressing;
  const xLabel = exportMode ? rawXLabel.replace(/\bxG\b/gi, "sqxG") : rawXLabel;
  const yLabel = exportMode ? rawYLabel.replace(/\bxG\b/gi, "sqxG") : rawYLabel;
  const quads =
    mode === "efficiency"
      ? m.efficiencyQuadrants
      : mode === "style"
        ? m.styleQuadrants
        : m.pressingQuadrants;

  const tickFontSize = exportMode ? 16 : width < 480 ? 10 : 11;
  const quadFontSize = exportMode ? 16 : width < 480 ? 9.5 : 11;
  const axisFontSize = exportMode ? 18 : width < 480 ? 10 : 11.5;
  const avgFontSize = exportMode ? 15 : width < 480 ? 9.5 : 10.5;

  return (
    <div
      dir="ltr"
      style={{
        position: "relative",
        width: `${width}px`,
        height: `${height}px`,
        maxWidth: "100%",
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={
          mode === "efficiency"
            ? m.modeEfficiencyFull
            : mode === "style"
              ? m.modeStyleFull
              : m.modePressingFull
        }
        style={{ display: "block", width: "100%", height: "100%" }}
      >
        {/* Plot surface */}
        <rect
          x={geo.rect.left}
          y={geo.rect.top}
          width={geo.rect.width}
          height={geo.rect.height}
          fill={STUDIO_COLORS.surface}
          stroke={STUDIO_COLORS.border}
          strokeWidth="1"
          rx="2"
        />

        {/* Subtle gridlines & ticks */}
        {geo.xAxis.ticks.map((tick) => {
          const px = projectX(tick, geo.xAxis, geo.rect);
          return (
            <g key={`xt-${tick}`}>
              <line
                x1={px}
                y1={geo.rect.top}
                x2={px}
                y2={geo.rect.top + geo.rect.height}
                stroke={STUDIO_COLORS.border}
                strokeWidth="0.6"
                opacity="0.45"
              />
              <line
                x1={px}
                y1={geo.rect.top + geo.rect.height}
                x2={px}
                y2={geo.rect.top + geo.rect.height + 5}
                stroke={STUDIO_COLORS.borderStrong}
                strokeWidth="1"
              />
              <text
                x={px}
                y={geo.rect.top + geo.rect.height + (exportMode ? 26 : 18)}
                textAnchor="middle"
                fill={STUDIO_COLORS.muted}
                style={{
                  fontFamily: monoFont,
                  fontSize: `${tickFontSize}px`,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatAxisValue(tick, geo.spec.x.decimals, geo.spec.x.suffix)}
              </text>
            </g>
          );
        })}

        {geo.yAxis.ticks.map((tick) => {
          const py = projectY(tick, geo.yAxis, geo.rect);
          return (
            <g key={`yt-${tick}`}>
              <line
                x1={geo.rect.left}
                y1={py}
                x2={geo.rect.left + geo.rect.width}
                y2={py}
                stroke={STUDIO_COLORS.border}
                strokeWidth="0.6"
                opacity="0.45"
              />
              <line
                x1={geo.rect.left - 5}
                y1={py}
                x2={geo.rect.left}
                y2={py}
                stroke={STUDIO_COLORS.borderStrong}
                strokeWidth="1"
              />
              <text
                x={geo.rect.left - (exportMode ? 12 : 8)}
                y={py}
                textAnchor="end"
                dominantBaseline="middle"
                fill={STUDIO_COLORS.muted}
                style={{
                  fontFamily: monoFont,
                  fontSize: `${tickFontSize}px`,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatAxisValue(tick, geo.spec.y.decimals, geo.spec.y.suffix)}
              </text>
            </g>
          );
        })}

        {/* Dashed league average lines with labels placed cleanly OUTSIDE the plot box */}
        {geo.meanPx !== null && geo.mean.x !== null ? (
          <g>
            <line
              x1={geo.meanPx}
              y1={geo.rect.top}
              x2={geo.meanPx}
              y2={geo.rect.top + geo.rect.height}
              stroke={STUDIO_COLORS.sand}
              strokeWidth={exportMode ? "1.5" : "1"}
              strokeDasharray="3 3"
            />
            <text
              x={geo.meanPx}
              y={geo.rect.top - (exportMode ? 12 : 8)}
              textAnchor="middle"
              fill={STUDIO_COLORS.maroon}
              style={{
                fontFamily: monoFont,
                fontSize: `${avgFontSize}px`,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatAxisValue(
                geo.mean.x,
                geo.spec.x.decimals,
                geo.spec.x.suffix,
              )}
            </text>
          </g>
        ) : null}

        {geo.meanPy !== null && geo.mean.y !== null ? (
          <g>
            <line
              x1={geo.rect.left}
              y1={geo.meanPy}
              x2={geo.rect.left + geo.rect.width}
              y2={geo.meanPy}
              stroke={STUDIO_COLORS.sand}
              strokeWidth={exportMode ? "1.5" : "1"}
              strokeDasharray="3 3"
            />
            <text
              x={geo.rect.left + geo.rect.width + (exportMode ? 10 : 6)}
              y={geo.meanPy}
              textAnchor="start"
              dominantBaseline="middle"
              fill={STUDIO_COLORS.maroon}
              style={{
                fontFamily: monoFont,
                fontSize: `${avgFontSize}px`,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatAxisValue(
                geo.mean.y,
                geo.spec.y.decimals,
                geo.spec.y.suffix,
              )}
            </text>
          </g>
        ) : null}

        {/* 4 Quadrant Labels */}
        <text
          x={geo.rect.left + (exportMode ? 14 : 10)}
          y={geo.rect.top + (exportMode ? 26 : 18)}
          textAnchor="start"
          fill={STUDIO_COLORS.muted}
          opacity="0.88"
          style={{
            fontFamily: uiFont,
            fontSize: `${quadFontSize}px`,
            fontWeight: 600,
          }}
        >
          {quads.qTopLeft}
        </text>
        <text
          x={geo.rect.left + geo.rect.width - (exportMode ? 14 : 10)}
          y={geo.rect.top + (exportMode ? 26 : 18)}
          textAnchor="end"
          fill={STUDIO_COLORS.maroon}
          opacity="0.9"
          style={{
            fontFamily: uiFont,
            fontSize: `${quadFontSize}px`,
            fontWeight: 600,
          }}
        >
          {quads.qTopRight}
        </text>
        <text
          x={geo.rect.left + (exportMode ? 14 : 10)}
          y={geo.rect.top + geo.rect.height - (exportMode ? 14 : 10)}
          textAnchor="start"
          fill={STUDIO_COLORS.muted}
          opacity="0.85"
          style={{
            fontFamily: uiFont,
            fontSize: `${quadFontSize}px`,
            fontWeight: 600,
          }}
        >
          {quads.qBottomLeft}
        </text>
        <text
          x={geo.rect.left + geo.rect.width - (exportMode ? 14 : 10)}
          y={geo.rect.top + geo.rect.height - (exportMode ? 14 : 10)}
          textAnchor="end"
          fill={STUDIO_COLORS.muted}
          opacity="0.88"
          style={{
            fontFamily: uiFont,
            fontSize: `${quadFontSize}px`,
            fontWeight: 600,
          }}
        >
          {quads.qBottomRight}
        </text>

        {/* Leader lines & true-position dots when markers were nudged */}
        {geo.markers
          .filter((marker) => marker.shift > 6)
          .map((marker) => (
            <g key={`lead-${marker.club.club_id}`} pointerEvents="none">
              <line
                x1={marker.px}
                y1={marker.py}
                x2={marker.renderX}
                y2={marker.renderY}
                stroke={STUDIO_COLORS.sand}
                strokeWidth={exportMode ? "1.5" : "1"}
              />
              <circle
                cx={marker.px}
                cy={marker.py}
                r={exportMode ? 3.5 : 2.5}
                fill={STUDIO_COLORS.maroon}
              />
            </g>
          ))}

        {/* Axis Titles */}
        <text
          x={geo.rect.left + geo.rect.width / 2}
          y={height - (exportMode ? 18 : 12)}
          textAnchor="middle"
          fill={STUDIO_COLORS.ink}
          style={{
            fontFamily: uiFont,
            fontSize: `${axisFontSize}px`,
            fontWeight: 600,
          }}
        >
          {xLabel}
        </text>
        <text
          x={exportMode ? 26 : 13}
          y={geo.rect.top + geo.rect.height / 2}
          textAnchor="middle"
          transform={`rotate(-90 ${exportMode ? 26 : 13} ${geo.rect.top + geo.rect.height / 2})`}
          fill={STUDIO_COLORS.ink}
          style={{
            fontFamily: uiFont,
            fontSize: `${axisFontSize}px`,
            fontWeight: 600,
          }}
        >
          {yLabel}
        </text>
      </svg>

      {/* HTML overlay with real <img> crests + visible abbreviations (html-to-image friendly) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
        }}
      >
        {geo.markers.map((marker: ResolvedMatrixMarker) => {
          const isFocused = activeClubId === marker.club.club_id;
          const clubName = getLocalizedText(marker.club.name, locale);
          const xVal = formatAxisValue(
            marker.x,
            geo.spec.x.decimals,
            geo.spec.x.suffix,
          );
          const yVal = formatAxisValue(
            marker.y,
            geo.spec.y.decimals,
            geo.spec.y.suffix,
          );
          const ariaLabel = interpolateTemplate(m.openClubAria, {
            club: clubName,
            xLabel,
            xVal,
            yLabel,
            yVal,
          });

          if (exportMode) {
            return (
              <div
                key={`em-${marker.club.club_id}`}
                style={{
                  position: "absolute",
                  left: `${marker.renderX}px`,
                  top: `${marker.renderY}px`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <ClubCrest
                  club={marker.clubRef}
                  locale={locale}
                  size={crestSize}
                  framed={false}
                  abbr="below"
                  abbrSize={abbrSize}
                  abbrColor={STUDIO_COLORS.ink}
                />
              </div>
            );
          }

          return (
            <Link
              key={`mk-${marker.club.club_id}`}
              href={`/club/${marker.club.club_id}/`}
              aria-label={ariaLabel}
              onMouseEnter={() => onSelectClub?.(marker.club.club_id)}
              onMouseLeave={() => onSelectClub?.(null)}
              onFocus={() => onSelectClub?.(marker.club.club_id)}
              onBlur={() => onSelectClub?.(null)}
              style={{
                position: "absolute",
                left: `${marker.renderX}px`,
                top: `${marker.renderY}px`,
                transform: "translate(-50%, -50%)",
                pointerEvents: "auto",
                zIndex: isFocused ? 30 : 10,
                padding: "2px",
                borderRadius: "2px",
                backgroundColor: isFocused
                  ? "rgba(255,255,255,0.96)"
                  : "rgba(255,255,255,0.72)",
                outline: isFocused
                  ? `1.5px solid ${STUDIO_COLORS.maroon}`
                  : "1px solid transparent",
                transition: "outline-color 120ms ease, background-color 120ms ease",
              }}
            >
              <ClubCrest
                club={marker.clubRef}
                locale={locale}
                size={crestSize}
                framed={false}
                abbr="below"
                abbrSize={abbrSize}
                abbrColor={isFocused ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink}
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function TacticalMatrix({
  clubs,
  leagueAverages,
  roundsProcessed,
}: {
  clubs: readonly ClubProfile[];
  leagueAverages: LeagueTacticalAverages | null;
  roundsProcessed: number;
}) {
  const { locale, t } = useLanguage();
  const m = t.dashboard.matrix;
  const isArabic = locale === "ar";

  const [mode, setMode] = useState<MatrixMode>("efficiency");
  const [activeClubId, setActiveClubId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(680);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.floor(el.clientWidth);
      if (w > 0) setContainerWidth(Math.min(860, Math.max(300, w)));
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const {
    isExporting,
    exportStatus,
    exportError,
    canvasRef,
    handleExport,
  } = useExportPng({
    kind: "matrix",
    slug: mode,
    locale,
    initialPreset: "matrix",
    exportingMessage: m.exporting,
    successMessage: m.exportSuccess,
    errorMessage: m.exportError,
    backgroundColor: STUDIO_COLORS.paper,
  });

  const { points, excluded } = useMemo(
    () => buildMatrixPoints(clubs, mode),
    [clubs, mode],
  );
  const spec = MATRIX_MODES[mode];
  const mean = useMemo(
    () => resolveLeagueMean(points, leagueAverages, mode),
    [points, leagueAverages, mode],
  );

  const chartHeight =
    containerWidth < 500
      ? Math.max(340, containerWidth)
      : Math.min(540, Math.max(380, Math.round(containerWidth * 0.72)));
  const crestSize = containerWidth < 460 ? 24 : 30;
  const abbrSize = containerWidth < 460 ? 9 : 10;

  const activePoint =
    activeClubId !== null
      ? points.find((p) => p.club.club_id === activeClubId) ?? null
      : null;

  const xLabel =
    mode === "efficiency"
      ? m.xEfficiency
      : mode === "style"
        ? m.xStyle
        : m.xPressing;
  const yLabel =
    mode === "efficiency"
      ? m.yEfficiency
      : mode === "style"
        ? m.yStyle
        : m.yPressing;
  const modeFullLabel =
    mode === "efficiency"
      ? m.modeEfficiencyFull
      : mode === "style"
        ? m.modeStyleFull
        : m.modePressingFull;
  const readNote =
    mode === "efficiency"
      ? m.readEfficiency
      : mode === "style"
        ? m.readStyle
        : m.readPressing;

  const xDelta =
    activePoint && mean.x !== null ? activePoint.x - mean.x : null;
  const yDelta =
    activePoint && mean.y !== null ? activePoint.y - mean.y : null;
  // For inverted Y axis (xGA conceded), negative delta vs average is positive (better defense).
  const yGood = yDelta === null ? null : spec.y.invert ? yDelta < 0 : yDelta > 0;
  const xGood = xDelta === null ? null : xDelta > 0;

  return (
    <section
      aria-labelledby="matrix-heading"
      className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8"
    >
      <div className="space-y-1">
        <h2
          id="matrix-heading"
          className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
        >
          {m.heading}
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">{m.subheading}</p>
      </div>

      {/* Single-row controls: mode tabs on start + subtle Export PNG on end */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2">
        <div
          role="group"
          aria-label={m.modeGroupLabel}
          className="flex items-center gap-4 text-xs sm:text-sm"
        >
          <button
            type="button"
            aria-pressed={mode === "efficiency"}
            aria-label={m.modeEfficiencyFull}
            onClick={() => {
              setMode("efficiency");
              setActiveClubId(null);
            }}
            className={`min-h-8 border-b-2 pb-1 whitespace-nowrap transition-colors ${
              mode === "efficiency"
                ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {m.modeEfficiency}
          </button>
          <button
            type="button"
            aria-pressed={mode === "style"}
            aria-label={m.modeStyleFull}
            onClick={() => {
              setMode("style");
              setActiveClubId(null);
            }}
            className={`min-h-8 border-b-2 pb-1 whitespace-nowrap transition-colors ${
              mode === "style"
                ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {m.modeStyle}
          </button>
          <button
            type="button"
            aria-pressed={mode === "pressing"}
            aria-label={m.modePressingFull}
            onClick={() => {
              setMode("pressing");
              setActiveClubId(null);
            }}
            className={`min-h-8 border-b-2 pb-1 whitespace-nowrap transition-colors ${
              mode === "pressing"
                ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {m.modePressing}
          </button>
        </div>

        <button
          type="button"
          disabled={isExporting || points.length < 2}
          onClick={handleExport}
          className="min-h-8 shrink-0 text-xs font-semibold text-[var(--accent-maroon)] underline-offset-4 transition-colors hover:text-[var(--accent-maroon-hover)] hover:underline disabled:opacity-50"
        >
          {isExporting ? m.exporting : m.exportPng}
        </button>
      </div>

      {/* Mode full legend line + dashed average key */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p>{modeFullLabel}</p>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              aria-hidden="true"
              className="inline-block w-4 border-t border-dashed border-[#B8935A]"
            />
            <span>{m.leagueAverage}</span>
          </span>
        </div>
        {exportStatus ? (
          <p
            role="status"
            aria-live="polite"
            className={
              exportError
                ? "font-medium text-[var(--data-negative)]"
                : "font-medium text-[var(--data-positive)]"
            }
          >
            {exportStatus}
          </p>
        ) : null}
      </div>

      {points.length < 2 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
          {m.emptyState} · {t.common.na}
        </div>
      ) : (
        <>
          {/* Asymmetric 12-col grid: 8 (chart) / 4 (reading note + hovered club) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-0">
            <div
              ref={containerRef}
              className="min-w-0 lg:col-span-8 lg:pe-6"
            >
              <MatrixPlotScene
                clubs={clubs}
                leagueAverages={leagueAverages}
                mode={mode}
                locale={locale}
                width={containerWidth}
                height={chartHeight}
                crestSize={crestSize}
                abbrSize={abbrSize}
                activeClubId={activeClubId}
                onSelectClub={setActiveClubId}
              />
            </div>

            <aside className="min-w-0 space-y-5 border-t border-[var(--border-subtle)] pt-5 lg:col-span-4 lg:border-s lg:border-t-0 lg:ps-6 lg:pt-0">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                  {m.howToRead}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {readNote}
                </p>
              </div>

              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                {activePoint ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <ClubCrest
                        club={activePoint.clubRef}
                        locale={locale}
                        size={28}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {getLocalizedText(activePoint.club.name, locale)}
                        </p>
                        <p className="font-mono text-[0.6875rem] text-[var(--text-secondary)]">
                          {getClubAbbr(activePoint.clubRef, locale)}
                        </p>
                      </div>
                    </div>

                    <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-xs">
                      <div className="flex items-baseline justify-between gap-2 py-2">
                        <dt className="text-[var(--text-secondary)]">
                          {xLabel}
                        </dt>
                        <dd className="flex items-baseline gap-2">
                          <BidiNum className="font-semibold text-[var(--text-primary)]">
                            {formatAxisValue(
                              activePoint.x,
                              spec.x.decimals,
                              spec.x.suffix,
                            )}
                          </BidiNum>
                          {xDelta !== null ? (
                            <BidiNum
                              className={`text-[0.6875rem] font-medium ${
                                xGood
                                  ? "text-[var(--data-positive)]"
                                  : "text-[var(--data-negative)]"
                              }`}
                            >
                              {formatSignedDecimal(xDelta, spec.x.decimals)}
                            </BidiNum>
                          ) : null}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 py-2">
                        <dt className="text-[var(--text-secondary)]">
                          {yLabel}
                        </dt>
                        <dd className="flex items-baseline gap-2">
                          <BidiNum className="font-semibold text-[var(--text-primary)]">
                            {formatAxisValue(
                              activePoint.y,
                              spec.y.decimals,
                              spec.y.suffix,
                            )}
                          </BidiNum>
                          {yDelta !== null ? (
                            <BidiNum
                              className={`text-[0.6875rem] font-medium ${
                                yGood
                                  ? "text-[var(--data-positive)]"
                                  : "text-[var(--data-negative)]"
                              }`}
                            >
                              {formatSignedDecimal(yDelta, spec.y.decimals)}
                            </BidiNum>
                          ) : null}
                        </dd>
                      </div>
                    </dl>
                    <p className="text-[0.6875rem] text-[var(--text-secondary)]">
                      {m.leagueAverage}:{" "}
                      <BidiNum className="font-medium text-[var(--text-primary)]">
                        {mean.x !== null
                          ? formatAxisValue(
                              mean.x,
                              spec.x.decimals,
                              spec.x.suffix,
                            )
                          : t.common.na}
                      </BidiNum>{" "}
                      /{" "}
                      <BidiNum className="font-medium text-[var(--text-primary)]">
                        {mean.y !== null
                          ? formatAxisValue(
                              mean.y,
                              spec.y.decimals,
                              spec.y.suffix,
                            )
                          : t.common.na}
                      </BidiNum>
                    </p>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {m.hoverPrompt}
                  </p>
                )}
              </div>

              {excluded.length > 0 ? (
                <div className="border-t border-[var(--border-subtle)] pt-3 text-[0.6875rem] text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {m.unavailableClubs}:
                  </span>{" "}
                  {excluded
                    .map((c) => getClubAbbr(
                      {
                        id: c.club_id,
                        name: c.name,
                        short_name: c.short_name,
                        logo_url: c.logo_url ?? null,
                      },
                      locale,
                    ))
                    .join(", ")}{" "}
                  ({t.common.na})
                </div>
              ) : null}
            </aside>
          </div>

          {/* Native accessible table fallback for touch devices */}
          <details className="border-t border-[var(--border-subtle)] pt-3">
            <summary className="cursor-pointer text-xs font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline">
              {m.tableToggle}
            </summary>
            <div className="mt-3 overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="w-full min-w-[22rem] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                    <th scope="col" className="px-3 py-2 text-start">
                      {m.colClub}
                    </th>
                    <th scope="col" className="px-3 py-2 text-end">
                      {xLabel}
                    </th>
                    <th scope="col" className="px-3 py-2 text-end">
                      {yLabel}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[...points]
                    .sort((a, b) =>
                      spec.y.invert ? a.y - b.y : b.y - a.y,
                    )
                    .map((p) => (
                      <tr key={`tbl-${p.club.club_id}`}>
                        <th
                          scope="row"
                          className="px-3 py-2 text-start font-normal"
                        >
                          <Link
                            href={`/club/${p.club.club_id}/`}
                            className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] hover:text-[#8A1538] hover:underline"
                          >
                            <ClubCrest
                              club={p.clubRef}
                              locale={locale}
                              size={20}
                              framed={false}
                            />
                            <span className="font-mono text-[0.6875rem] text-[var(--text-secondary)]">
                              {getClubAbbr(p.clubRef, locale)}
                            </span>
                            <span>{getLocalizedText(p.club.name, locale)}</span>
                          </Link>
                        </th>
                        <td className="px-3 py-2 text-end text-[var(--text-primary)]">
                          <BidiNum>
                            {formatAxisValue(
                              p.x,
                              spec.x.decimals,
                              spec.x.suffix,
                            )}
                          </BidiNum>
                        </td>
                        <td className="px-3 py-2 text-end text-[var(--text-primary)]">
                          <BidiNum>
                            {formatAxisValue(
                              p.y,
                              spec.y.decimals,
                              spec.y.suffix,
                            )}
                          </BidiNum>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}

      {/* Off-screen 1200x900 PNG export canvas (parent fixed off-screen, inner canvasRef in normal flow) */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-99999px",
          top: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div
          ref={canvasRef}
          dir={isArabic ? "rtl" : "ltr"}
          style={{
            width: "1200px",
            height: "900px",
            backgroundColor: STUDIO_COLORS.paper,
            color: STUDIO_COLORS.ink,
            fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin,
            padding: "36px 44px",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <CanvasHeader
            eyebrow={`${t.brand.title} · ${m.heading}`}
            endLabel={
              roundsProcessed > 0
                ? `${t.common.round} ${roundsProcessed} · ${t.brand.seasonBadge}`
                : t.brand.seasonBadge
            }
            isArabic={isArabic}
            fontSize={20}
            paddingBottom={14}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              marginTop: "10px",
            }}
          >
            <div
              style={{
                fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif,
                fontSize: "34px",
                fontWeight: 600,
                letterSpacing: isArabic ? "0px" : "-0.02em",
                lineHeight: 1.15,
              }}
            >
              {mode === "efficiency"
                ? m.modeEfficiency
                : mode === "style"
                  ? m.modeStyle
                  : m.modePressing}
            </div>
            <div
              style={{
                fontSize: "18px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {modeFullLabel}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              flex: 1,
            }}
          >
            <MatrixPlotScene
              clubs={clubs}
              leagueAverages={leagueAverages}
              mode={mode}
              locale={locale}
              width={1112}
              height={660}
              crestSize={48}
              abbrSize={14}
              exportMode
            />
          </div>

          <CanvasFooter
            text={t.footer.line}
            fontSize={16}
            paddingTop={12}
          />
        </div>
      </div>
    </section>
  );
}
