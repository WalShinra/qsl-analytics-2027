"use client";

import React from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { STUDIO_FONTS } from "@/components/studio/tokens";
import { DICTIONARIES } from "@/lib/i18n";
import { formatDecimal } from "@/lib/format";
import type { PizzaAxisGroup, PizzaSlice } from "@/lib/player-profile";
import type { Locale } from "@/lib/types";

const VW = 540;
const VH = 460;
const CX = 270;
const CY = 230;
const OUTER_R = 136;
const INNER_R = 15;
const RING_MARKS = [25, 50, 75, 99] as const;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY + Math.sin(rad) * radius,
  };
}

function slicePath(startDeg: number, endDeg: number, outerR: number): string {
  const p0 = polar(startDeg, INNER_R);
  const p1 = polar(startDeg, outerR);
  const p2 = polar(endDeg, outerR);
  const p3 = polar(endDeg, INNER_R);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)}`,
    `L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${INNER_R.toFixed(2)} ${INNER_R.toFixed(2)} 0 ${largeArc} 0 ${p0.x.toFixed(2)} ${p0.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function groupColor(group: PizzaAxisGroup): string {
  if (group === "attack") return "#8A1538";
  if (group === "defense") return "#B8935A";
  return "#5E5552";
}

function resolveAxisLabel(
  t: (typeof DICTIONARIES)[Locale],
  key: PizzaSlice["key"],
): string {
  if (key in t.player.gkPizza.axes && !(key in t.player.pizza.axes)) {
    return t.player.gkPizza.axes[key as keyof typeof t.player.gkPizza.axes];
  }
  if (key in t.player.pizza.axes) {
    return t.player.pizza.axes[key as keyof typeof t.player.pizza.axes];
  }
  return key;
}

export function PizzaChartSvg({
  slices,
  locale,
  ariaLabel,
  exportMode = false,
  width,
  height,
}: {
  slices: readonly PizzaSlice[];
  locale: Locale;
  ariaLabel: string;
  exportMode?: boolean;
  width?: number;
  height?: number;
}) {
  const t = DICTIONARIES[locale];
  const isArabic = locale === "ar";
  const labelFont = exportMode
    ? isArabic
      ? STUDIO_FONTS.arabic
      : STUDIO_FONTS.latin
    : isArabic
      ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
      : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";
  const monoFont = exportMode
    ? STUDIO_FONTS.mono
    : "var(--font-jetbrains-mono), 'JetBrains Mono', ui-monospace, monospace";

  const step = 360 / slices.length;
  const gapDeg = 2;

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox={`0 0 ${VW} ${VH}`}
      width={width}
      height={height}
      style={{
        display: "block",
        width: width ? `${width}px` : "100%",
        height: height ? `${height}px` : "auto",
        maxWidth: "100%",
      }}
    >
      {/* Base canvas */}
      <rect x="0" y="0" width={VW} height={VH} fill="#FAF8F5" />

      {/* Faint full sector background wedges */}
      {slices.map((slice, i) => {
        const start = -90 + i * step + gapDeg / 2;
        const end = start + step - gapDeg;
        return (
          <path
            key={`bg-${slice.key}`}
            d={slicePath(start, end, OUTER_R)}
            fill="#FFFFFF"
            stroke="#E6E0D8"
            strokeWidth="1"
          />
        );
      })}

      {/* Concentric rings at 25, 50 (dashed #B8935A), 75, 99 */}
      {RING_MARKS.map((mark) => {
        const r = INNER_R + ((OUTER_R - INNER_R) * mark) / 99;
        const isMedian = mark === 50;
        return (
          <circle
            key={`ring-${mark}`}
            cx={CX}
            cy={CY}
            r={r}
            fill="none"
            stroke={isMedian ? "#B8935A" : "#E6E0D8"}
            strokeWidth={isMedian ? "1.2" : "1"}
            strokeDasharray={isMedian ? "3 3" : undefined}
            pointerEvents="none"
          />
        );
      })}

      {/* Filled percentile wedges */}
      {slices.map((slice, i) => {
        const start = -90 + i * step + gapDeg / 2;
        const end = start + step - gapDeg;
        const mid = (start + end) / 2;

        if (slice.percentile === null) {
          const pOut = polar(mid, OUTER_R);
          const pIn = polar(mid, INNER_R);
          return (
            <line
              key={`miss-${slice.key}`}
              x1={pIn.x}
              y1={pIn.y}
              x2={pOut.x}
              y2={pOut.y}
              stroke="#D2C9BE"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          );
        }

        const clamped = Math.max(0, Math.min(99, slice.percentile));
        const r = INNER_R + ((OUTER_R - INNER_R) * clamped) / 99;
        return (
          <path
            key={`fill-${slice.key}`}
            d={slicePath(start, end, Math.max(INNER_R + 2, r))}
            fill={groupColor(slice.group)}
            fillOpacity="0.88"
            stroke="#FAF8F5"
            strokeWidth="1"
          />
        );
      })}

      {/* Median 50 label subtle */}
      <text
        x={CX}
        y={CY - (INNER_R + ((OUTER_R - INNER_R) * 50) / 99) + 3}
        textAnchor="middle"
        fill="#5E5552"
        stroke="#FAF8F5"
        strokeWidth="3"
        paintOrder="stroke"
        style={{
          fontFamily: monoFont,
          fontSize: "10px",
          fontWeight: 600,
        }}
      >
        50
      </text>

      {/* Center cutout */}
      <circle
        cx={CX}
        cy={CY}
        r={INNER_R}
        fill="#FAF8F5"
        stroke="#E6E0D8"
        strokeWidth="1"
      />

      {/* Percentile numbers */}
      {slices.map((slice, i) => {
        const start = -90 + i * step + gapDeg / 2;
        const end = start + step - gapDeg;
        const mid = (start + end) / 2;

        if (slice.percentile === null) {
          const pos = polar(mid, 52);
          return (
            <text
              key={`val-${slice.key}`}
              x={pos.x}
              y={pos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#5E5552"
              style={{
                fontFamily: monoFont,
                fontSize: "11px",
                fontWeight: 600,
              }}
            >
              {t.common.na}
            </text>
          );
        }

        const clamped = Math.max(0, Math.min(99, slice.percentile));
        const r = INNER_R + ((OUTER_R - INNER_R) * clamped) / 99;
        const labelR = r > 56 ? r - 18 : r + 15;
        const pos = polar(mid, Math.min(OUTER_R - 14, labelR));
        const inside = r > 56;
        return (
          <text
            key={`val-${slice.key}`}
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={inside ? "#FFFFFF" : "#181414"}
            stroke={inside ? groupColor(slice.group) : "#FAF8F5"}
            strokeWidth={inside ? "2.5" : "3"}
            paintOrder="stroke"
            style={{
              fontFamily: monoFont,
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            {clamped}
          </text>
        );
      })}

      {/* Axis labels positioned around OUTER_R + 18 with generous horizontal margin */}
      {slices.map((slice, i) => {
        const start = -90 + i * step + gapDeg / 2;
        const end = start + step - gapDeg;
        const mid = (start + end) / 2;
        const rad = (mid * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const pos = polar(mid, OUTER_R + (Math.abs(sin) > 0.85 ? 20 : 18));
        const textAnchor =
          cos > 0.22 ? "start" : cos < -0.22 ? "end" : "middle";
        const label = resolveAxisLabel(t, slice.key);
        return (
          <text
            key={`lbl-${slice.key}`}
            x={pos.x}
            y={pos.y}
            textAnchor={textAnchor}
            dominantBaseline="middle"
            fill="#181414"
            style={{
              fontFamily: labelFont,
              fontSize: "12.5px",
              fontWeight: 600,
            }}
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

export function PizzaChart({
  slices,
  ariaLabel,
}: {
  slices: readonly PizzaSlice[];
  ariaLabel: string;
}) {
  const { locale, t } = useLanguage();

  return (
    <div className="space-y-5">
      <div
        dir="ltr"
        className="mx-auto w-full max-w-[540px] rounded-[2px] border border-[var(--border-subtle)] bg-[#FAF8F5] p-2"
      >
        <PizzaChartSvg slices={slices} locale={locale} ariaLabel={ariaLabel} />
      </div>

      {/* Raw per-90 values table directly below the pizza chart */}
      <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
              <th scope="col" className="px-3 py-2 text-start">
                {t.player.pizza.metricCol}
              </th>
              <th scope="col" className="px-3 py-2 text-end">
                {t.player.pizza.per90Col}
              </th>
              <th scope="col" className="px-3 py-2 text-end">
                {t.player.pizza.percentileCol}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {slices.map((slice) => (
              <tr key={`row-${slice.key}`}>
                <th
                  scope="row"
                  className="px-3 py-2 text-start font-medium text-[var(--text-primary)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 shrink-0 rounded-[1px]"
                      style={{ backgroundColor: groupColor(slice.group) }}
                    />
                    <span>{resolveAxisLabel(t, slice.key)}</span>
                  </span>
                </th>
                <td className="px-3 py-2 text-end text-[var(--text-primary)]">
                  {slice.rawValue !== null ? (
                    <BidiNum className="font-semibold">
                      {`${formatDecimal(slice.rawValue, slice.decimals)}${slice.suffix ?? ""}`}
                    </BidiNum>
                  ) : (
                    <span className="text-[var(--text-secondary)]">
                      {t.common.na}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-end">
                  {slice.percentile !== null ? (
                    <BidiNum
                      className="font-semibold"
                      style={{ color: groupColor(slice.group) }}
                    >
                      {slice.percentile}
                    </BidiNum>
                  ) : (
                    <span className="text-[var(--text-secondary)]">
                      {t.common.na}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
