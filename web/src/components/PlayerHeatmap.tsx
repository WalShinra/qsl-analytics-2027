"use client";

import React, { useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatPercent } from "@/lib/format";
import type { PlayerHeatmapData } from "@/lib/types";

const SVG_WIDTH = 560;
const SVG_HEIGHT = 340;
const PITCH_X = 16;
const PITCH_Y = 16;
const PITCH_W = 528; // 5 cols * 105.6
const PITCH_H = 308; // 3 rows * 102.67

export function PlayerHeatmapPitchSvg({
  heatmap,
  ariaLabel,
  activeIdx = null,
  onActiveIdxChange,
  interactive = false,
  compact = false,
}: {
  heatmap: PlayerHeatmapData;
  ariaLabel: string;
  activeIdx?: number | null;
  onActiveIdxChange?: (idx: number | null) => void;
  interactive?: boolean;
  compact?: boolean;
}) {
  const zones = heatmap.zones;
  const maxZone = Math.max(...zones, 1);
  const primaryRow = heatmap.primary_zone_row ?? 1;
  const primaryCol = heatmap.primary_zone_col ?? 2;
  const primaryIdx = primaryRow * 5 + primaryCol;
  const cellW = PITCH_W / 5;
  const cellH = PITCH_H / 3;

  const avgX =
    heatmap.avg_depth_pct !== null && heatmap.avg_depth_pct !== undefined
      ? PITCH_X + (Math.max(4, Math.min(96, heatmap.avg_depth_pct)) / 100) * PITCH_W
      : null;
  const avgY =
    heatmap.avg_width_pct !== null && heatmap.avg_width_pct !== undefined
      ? PITCH_Y + (Math.max(6, Math.min(94, heatmap.avg_width_pct)) / 100) * PITCH_H
      : null;

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      role="img"
      aria-label={ariaLabel}
      className="block h-auto w-full select-none"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      {/* Outer warm paper frame & pure white pitch turf */}
      <rect x={0} y={0} width={SVG_WIDTH} height={SVG_HEIGHT} fill="#FAF8F5" />
      <rect
        x={PITCH_X}
        y={PITCH_Y}
        width={PITCH_W}
        height={PITCH_H}
        fill="#FFFFFF"
      />

      {/* Layer 1: 15 Tactical Zone density fills & primary highlight */}
      {zones.map((pct, idx) => {
        const r = Math.floor(idx / 5);
        const c = idx % 5;
        const zx = PITCH_X + c * cellW;
        const zy = PITCH_Y + r * cellH;
        const ratio = maxZone > 0 ? pct / maxZone : 0;
        const isPrimary = idx === primaryIdx;
        const isHovered = activeIdx === idx;
        const fillOpacity =
          pct < 1.5
            ? 0
            : Number((0.1 + 0.68 * Math.pow(ratio, 0.85)).toFixed(3));

        return (
          <g
            key={`zone-${r}-${c}`}
            tabIndex={interactive ? 0 : undefined}
            onMouseEnter={
              interactive && onActiveIdxChange
                ? () => onActiveIdxChange(idx)
                : undefined
            }
            onMouseLeave={
              interactive && onActiveIdxChange
                ? () => onActiveIdxChange(null)
                : undefined
            }
            onFocus={
              interactive && onActiveIdxChange
                ? () => onActiveIdxChange(idx)
                : undefined
            }
            onBlur={
              interactive && onActiveIdxChange
                ? () => onActiveIdxChange(null)
                : undefined
            }
            style={
              interactive ? { cursor: "pointer", outline: "none" } : undefined
            }
          >
            {fillOpacity > 0 ? (
              <rect
                x={zx + 0.5}
                y={zy + 0.5}
                width={cellW - 1}
                height={cellH - 1}
                fill="#8A1538"
                fillOpacity={fillOpacity}
              />
            ) : (
              <rect
                x={zx}
                y={zy}
                width={cellW}
                height={cellH}
                fill="transparent"
              />
            )}

            {/* Highlight border on primary or hovered zone (matte gold #B8935A) */}
            {isPrimary || isHovered ? (
              <rect
                x={zx + 1.5}
                y={zy + 1.5}
                width={cellW - 3}
                height={cellH - 3}
                fill="none"
                stroke="#B8935A"
                strokeWidth={isPrimary ? 2.4 : 1.5}
              />
            ) : null}
          </g>
        );
      })}

      {/* Layer 2: Subtle 15-zone tactical grid hairlines & official pitch markings (below text) */}
      <g data-layer="pitch-lines" pointerEvents="none">
        {[1, 2, 3, 4].map((c) => (
          <line
            key={`grid-v-${c}`}
            x1={PITCH_X + c * cellW}
            y1={PITCH_Y}
            x2={PITCH_X + c * cellW}
            y2={PITCH_Y + PITCH_H}
            stroke="#E6E0D8"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        ))}
        {[1, 2].map((r) => (
          <line
            key={`grid-h-${r}`}
            x1={PITCH_X}
            y1={PITCH_Y + r * cellH}
            x2={PITCH_X + PITCH_W}
            y2={PITCH_Y + r * cellH}
            stroke="#E6E0D8"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        ))}

        <g fill="none" stroke="#C9C0B5" strokeWidth={1.25}>
          {/* Outer touchline & goal lines */}
          <rect x={PITCH_X} y={PITCH_Y} width={PITCH_W} height={PITCH_H} />
          {/* Halfway line & center circle */}
          <line
            x1={PITCH_X + PITCH_W / 2}
            y1={PITCH_Y}
            x2={PITCH_X + PITCH_W / 2}
            y2={PITCH_Y + PITCH_H}
          />
          <circle
            cx={PITCH_X + PITCH_W / 2}
            cy={PITCH_Y + PITCH_H / 2}
            r={42}
          />
          {/* Own penalty area & 6-yard box (left) */}
          <rect
            x={PITCH_X}
            y={PITCH_Y + PITCH_H * 0.21}
            width={PITCH_W * 0.16}
            height={PITCH_H * 0.58}
          />
          <rect
            x={PITCH_X}
            y={PITCH_Y + PITCH_H * 0.36}
            width={PITCH_W * 0.055}
            height={PITCH_H * 0.28}
          />
          {/* Opposition penalty area & 6-yard box (right) */}
          <rect
            x={PITCH_X + PITCH_W * 0.84}
            y={PITCH_Y + PITCH_H * 0.21}
            width={PITCH_W * 0.16}
            height={PITCH_H * 0.58}
          />
          <rect
            x={PITCH_X + PITCH_W * 0.945}
            y={PITCH_Y + PITCH_H * 0.36}
            width={PITCH_W * 0.055}
            height={PITCH_H * 0.28}
          />
        </g>
      </g>

      {/* Layer 3: High-contrast tabular percentage pills strictly ABOVE pitch lines */}
      <g data-layer="zone-labels" pointerEvents="none">
        {zones.map((pct, idx) => {
          const rounded = Math.round(pct);
          if (pct < 1.5 || rounded < 1) return null;
          const r = Math.floor(idx / 5);
          const c = idx % 5;
          const cx = PITCH_X + c * cellW + cellW / 2;
          const cy = PITCH_Y + r * cellH + cellH / 2;
          const ratio = maxZone > 0 ? pct / maxZone : 0;
          const isPrimary = idx === primaryIdx;
          const fillOpacity = Number(
            (0.1 + 0.68 * Math.pow(ratio, 0.85)).toFixed(3),
          );
          const highDensity = fillOpacity >= 0.44;
          const label = compact ? `${rounded}%` : `${pct.toFixed(1)}%`;
          const pillW = compact
            ? isPrimary
              ? 46
              : 40
            : isPrimary
              ? 52
              : 46;
          const pillH = compact ? 23 : 22;
          return (
            <g key={`zone-lbl-${r}-${c}`}>
              <rect
                x={cx - pillW / 2}
                y={cy - pillH / 2}
                width={pillW}
                height={pillH}
                rx={2}
                fill={highDensity ? "#8A1538" : "#FFFFFF"}
                fillOpacity={0.98}
                stroke={
                  highDensity
                    ? isPrimary
                      ? "#B8935A"
                      : "#FFFFFF"
                    : "#5E5552"
                }
                strokeOpacity={highDensity ? 0.85 : 0.72}
                strokeWidth={isPrimary ? 1.5 : 1.15}
              />
              <text
                x={cx}
                y={cy + 0.5}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={highDensity ? "#FFFFFF" : "#181414"}
                style={{
                  fontFamily:
                    "var(--font-jetbrains-mono), 'JetBrains Mono', monospace",
                  fontSize: compact
                    ? isPrimary
                      ? "14px"
                      : "13px"
                    : isPrimary
                      ? "13.5px"
                      : "12px",
                  fontWeight: 700,
                }}
              >
                {label}
              </text>
            </g>
          );
        })}
      </g>

      {/* Average tactical center-of-gravity node */}
      {avgX !== null && avgY !== null ? (
        <g pointerEvents="none">
          <circle
            cx={avgX}
            cy={avgY}
            r={6.5}
            fill="#FFFFFF"
            stroke="#8A1538"
            strokeWidth={2}
          />
          <circle cx={avgX} cy={avgY} r={2.2} fill="#8A1538" />
        </g>
      ) : null}
    </svg>
  );
}

export function PlayerHeatmap({
  heatmap,
}: {
  heatmap?: PlayerHeatmapData | null;
}) {
  const { locale, t } = useLanguage();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const hm = t.player.heatmap;
  const isArabic = locale === "ar";

  const valid =
    Boolean(heatmap?.available) &&
    Array.isArray(heatmap?.zones) &&
    heatmap!.zones.length === 15;

  if (!valid || !heatmap) {
    return (
      <section aria-labelledby="player-heatmap-heading" className="space-y-3">
        <div>
          <h2
            id="player-heatmap-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {hm.heading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {hm.subheading}
          </p>
        </div>

        <div
          data-testid="player-heatmap-empty"
          className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]"
        >
          {hm.empty}
        </div>
      </section>
    );
  }

  const zones = heatmap.zones;
  const primaryRow = heatmap.primary_zone_row ?? 1;
  const primaryCol = heatmap.primary_zone_col ?? 2;
  const primaryIdx = primaryRow * 5 + primaryCol;
  const inspectedIdx = activeIdx !== null ? activeIdx : primaryIdx;
  const inspectedRow = Math.floor(inspectedIdx / 5);
  const inspectedCol = inspectedIdx % 5;

  const corridorNames = [
    hm.corridorLeft,
    hm.corridorCenter,
    hm.corridorRight,
  ] as const;

  const sourceLabel =
    heatmap.source === "role_profile"
      ? hm.sourceRoleBadge
      : hm.sourceLineupBadge;

  const corridors = heatmap.corridor_shares;
  const thirds = heatmap.third_shares;

  return (
    <section
      aria-labelledby="player-heatmap-heading"
      data-testid="player-heatmap-section"
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-0"
    >
      {/* Left 7 columns: 15-Zone Tactical Pitch SVG */}
      <div className="min-w-0 space-y-3.5 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="player-heatmap-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {hm.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {hm.subheading}
            </p>
          </div>

          <span className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[0.6875rem] font-medium text-[var(--text-secondary)]">
            {sourceLabel}
          </span>
        </div>

        {/* Direction header & inspected zone readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-[var(--text-secondary)]">
          <span
            dir="ltr"
            style={{ direction: "ltr" }}
            className="inline-flex items-center gap-1.5 font-medium"
          >
            <bdi>{hm.attackDirection}</bdi>
            <span aria-hidden="true" className="font-mono font-bold text-[var(--accent-maroon)]">
              →
            </span>
          </span>

          <span>
            <span className="font-medium text-[var(--text-secondary)]">
              {corridorNames[inspectedRow]} · {hm.cols[inspectedCol]}:{" "}
            </span>
            <BidiNum className="font-bold text-[var(--accent-maroon)]">
              {formatPercent(zones[inspectedIdx] ?? 0, 1)}
            </BidiNum>
          </span>
        </div>

        {/* Pitch frame (strictly LTR coordinate frame: left=own goal, right=opposition goal, top=left flank, bottom=right flank) */}
        <div
          dir="ltr"
          style={{ direction: "ltr" }}
          className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 sm:p-3"
        >
          <PlayerHeatmapPitchSvg
            heatmap={heatmap}
            ariaLabel={hm.pitchAria}
            activeIdx={activeIdx}
            onActiveIdxChange={setActiveIdx}
            interactive
          />

          {/* Visual LTR attack direction axis bar aligned strictly with the 5 pitch columns */}
          <div
            dir="ltr"
            style={{ direction: "ltr" }}
            aria-hidden="true"
            className="mt-1.5 flex items-center gap-2 px-2 text-[0.625rem] font-semibold text-[var(--accent-maroon)]"
          >
            <span className="h-[1px] flex-1 bg-[var(--border-strong)]" />
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-[var(--text-secondary)]">
              <bdi>{hm.attackDirection}</bdi>
              <span className="font-mono font-bold text-[var(--accent-maroon)]">→</span>
            </span>
            <span className="h-[1px] flex-1 bg-[var(--accent-maroon)]" />
          </div>

          {/* Longitudinal column captions strictly LTR (left=defense -> right=attack) in AR, EN, and FR */}
          <div
            dir="ltr"
            data-testid="player-heatmap-cols"
            style={{ direction: "ltr" }}
            className="mt-1 grid grid-cols-5 px-2 text-center text-[0.625rem] font-medium text-[var(--text-secondary)]"
          >
            {hm.cols.map((colLabel, i) => (
              <span
                key={`col-cap-${i}`}
                className={
                  i === primaryCol
                    ? "truncate font-semibold text-[var(--accent-maroon)]"
                    : "truncate"
                }
              >
                <bdi dir={isArabic ? "rtl" : "ltr"}>{colLabel}</bdi>
              </span>
            ))}
          </div>
        </div>

        <p className="text-[0.6875rem] leading-relaxed text-[var(--text-secondary)]">
          {hm.methodologyNote}
        </p>
      </div>

      {/* Right 5 columns: Spatial Breakdown Ledger */}
      <div className="min-w-0 space-y-5 border-t border-[var(--border-subtle)] pt-6 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0">
        {/* Top 3 summary metrics (editorial border-y ledger, no boxed cards) */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-xs sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
              {hm.dominantZoneLabel}
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
              {corridorNames[primaryRow]} · {hm.cols[primaryCol]}
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
              {hm.avgHeightLabel}
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-[var(--accent-maroon)]">
              {heatmap.avg_depth_pct !== null &&
              heatmap.avg_depth_pct !== undefined ? (
                <BidiNum>{formatPercent(heatmap.avg_depth_pct, 1)}</BidiNum>
              ) : (
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.common.na}
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
              {hm.sampleLabel}
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
              <BidiNum>{heatmap.minutes_tracked}</BidiNum>{" "}
              {t.player.ratingTrend.minutesShort} ·{" "}
              <BidiNum>{heatmap.appearances_tracked}</BidiNum>{" "}
              {t.players.columns.appsShort}
            </dd>
          </div>
        </dl>

        {/* Lateral Corridor Balance */}
        {corridors ? (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              {hm.corridorsHeading}
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {[
                {
                  key: "left",
                  label: hm.corridorLeft,
                  pct: corridors.left_pct,
                },
                {
                  key: "center",
                  label: hm.corridorCenter,
                  pct: corridors.center_pct,
                },
                {
                  key: "right",
                  label: hm.corridorRight,
                  pct: corridors.right_pct,
                },
              ].map((item) => {
                const w = Math.max(0, Math.min(100, item.pct));
                const isPeak =
                  item.pct >=
                  Math.max(
                    corridors.left_pct,
                    corridors.center_pct,
                    corridors.right_pct,
                  );
                return (
                  <div key={item.key} className="space-y-1.5 px-4 py-2.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.label}
                      </span>
                      <BidiNum
                        className={
                          isPeak
                            ? "font-bold text-[var(--accent-maroon)]"
                            : "font-semibold text-[var(--text-primary)]"
                        }
                      >
                        {formatPercent(item.pct, 1)}
                      </BidiNum>
                    </div>
                    <div
                      dir="ltr"
                      aria-hidden="true"
                      className="h-[3px] w-full bg-[var(--border-subtle)]"
                    >
                      <div
                        className={`h-full ${
                          isPeak
                            ? "bg-[var(--accent-maroon)]"
                            : "bg-[var(--accent-sand)]"
                        }`}
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Longitudinal Thirds Split */}
        {thirds ? (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              {hm.thirdsHeading}
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {[
                {
                  key: "att",
                  label: hm.thirdAttacking,
                  pct: thirds.attacking_pct,
                },
                {
                  key: "mid",
                  label: hm.thirdMiddle,
                  pct: thirds.middle_pct,
                },
                {
                  key: "def",
                  label: hm.thirdDefensive,
                  pct: thirds.defensive_pct,
                },
              ].map((item) => {
                const w = Math.max(0, Math.min(100, item.pct));
                const isPeak =
                  item.pct >=
                  Math.max(
                    thirds.attacking_pct,
                    thirds.middle_pct,
                    thirds.defensive_pct,
                  );
                return (
                  <div key={item.key} className="space-y-1.5 px-4 py-2.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.label}
                      </span>
                      <BidiNum
                        className={
                          isPeak
                            ? "font-bold text-[var(--accent-maroon)]"
                            : "font-semibold text-[var(--text-primary)]"
                        }
                      >
                        {formatPercent(item.pct, 1)}
                      </BidiNum>
                    </div>
                    <div
                      dir="ltr"
                      aria-hidden="true"
                      className="h-[3px] w-full bg-[var(--border-subtle)]"
                    >
                      <div
                        className={`h-full ${
                          isPeak
                            ? "bg-[var(--accent-maroon)]"
                            : "bg-[var(--accent-sand)]"
                        }`}
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
