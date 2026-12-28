"use client";

import React from "react";
import { STUDIO_FONTS } from "@/components/studio/tokens";
import { DICTIONARIES } from "@/lib/i18n";
import {
  buildGkPizzaSlices,
  buildPizzaSlices,
  getScoutingState,
  hasGkRadar,
  type PizzaSlice,
} from "@/lib/player-profile";
import type { Locale, PlayerStat } from "@/lib/types";

const VW = 560;
const VH = 440;
const CX = 280;
const CY = 218;
const OUTER_R = 124;
const INNER_R = 14;
const RINGS = [25, 50, 75, 99] as const;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY + Math.sin(rad) * radius,
  };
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

export function canOverlayPlayerRadars(
  playerA: PlayerStat,
  playerB: PlayerStat,
): { ready: boolean; isGk: boolean; slicesA: PizzaSlice[]; slicesB: PizzaSlice[] } {
  const gkA = hasGkRadar(playerA);
  const gkB = hasGkRadar(playerB);
  if (gkA && gkB) {
    return {
      ready: true,
      isGk: true,
      slicesA: buildGkPizzaSlices(playerA),
      slicesB: buildGkPizzaSlices(playerB),
    };
  }
  const outA = getScoutingState(playerA) === "ready";
  const outB = getScoutingState(playerB) === "ready";
  if (outA && outB) {
    return {
      ready: true,
      isGk: false,
      slicesA: buildPizzaSlices(playerA),
      slicesB: buildPizzaSlices(playerB),
    };
  }
  return { ready: false, isGk: false, slicesA: [], slicesB: [] };
}

function polygonPoints(slices: readonly PizzaSlice[], step: number): string {
  return slices
    .map((s, idx) => {
      const pct = s.percentile !== null ? Math.max(4, Math.min(99, s.percentile)) : 0;
      const r = INNER_R + ((OUTER_R - INNER_R) * pct) / 99;
      const angle = -90 + idx * step;
      const pt = polar(angle, r);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");
}

export function DualPlayerRadarSvg({
  slicesA,
  slicesB,
  labelA,
  labelB,
  locale,
  ariaLabel,
  exportMode = false,
  width,
  height,
}: {
  slicesA: readonly PizzaSlice[];
  slicesB: readonly PizzaSlice[];
  labelA: string;
  labelB: string;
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
    : "var(--font-jetbrains-mono), 'JetBrains Mono', monospace";

  const count = slicesA.length || 7;
  const step = 360 / count;
  const polyA = polygonPoints(slicesA, step);
  const polyB = polygonPoints(slicesB, step);

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      direction="ltr"
      viewBox={`0 0 ${VW} ${VH}`}
      width={width}
      height={height}
      style={{
        direction: "ltr",
        display: "block",
        width: width ? `${width}px` : "100%",
        height: height ? `${height}px` : "auto",
        maxWidth: "100%",
      }}
    >
      <rect x={0} y={0} width={VW} height={VH} fill="#FAF8F5" />
      <circle cx={CX} cy={CY} r={OUTER_R} fill="#FFFFFF" stroke="#E6E0D8" strokeWidth={1} />

      {/* Concentric percentile rings */}
      {RINGS.map((mark) => {
        const r = INNER_R + ((OUTER_R - INNER_R) * mark) / 99;
        const isMed = mark === 50;
        return (
          <circle
            key={`dual-ring-${mark}`}
            cx={CX}
            cy={CY}
            r={r}
            fill="none"
            stroke={isMed ? "#D2C9BE" : "#E6E0D8"}
            strokeWidth={1}
            strokeDasharray={isMed ? "3 3" : undefined}
          />
        );
      })}

      {/* Radial spokes */}
      {slicesA.map((s, idx) => {
        const angle = -90 + idx * step;
        const pIn = polar(angle, INNER_R);
        const pOut = polar(angle, OUTER_R);
        return (
          <line
            key={`spoke-${s.key}`}
            x1={pIn.x}
            y1={pIn.y}
            x2={pOut.x}
            y2={pOut.y}
            stroke="#E6E0D8"
            strokeWidth={1}
          />
        );
      })}

      {/* Player B polygon (#B8935A matte sand gold) */}
      <polygon
        points={polyB}
        fill="#B8935A"
        fillOpacity={0.22}
        stroke="#B8935A"
        strokeWidth={2.2}
        strokeLinejoin="round"
        strokeDasharray="5 2.5"
      />

      {/* Player A polygon (#8A1538 Qatar Al Adaam maroon) */}
      <polygon
        points={polyA}
        fill="#8A1538"
        fillOpacity={0.2}
        stroke="#8A1538"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />

      {/* Vertex nodes for Player B & Player A */}
      {slicesB.map((s, idx) => {
        const pct = s.percentile !== null ? Math.max(4, Math.min(99, s.percentile)) : 0;
        const r = INNER_R + ((OUTER_R - INNER_R) * pct) / 99;
        const pt = polar(-90 + idx * step, r);
        return (
          <circle
            key={`vb-${s.key}`}
            cx={pt.x}
            cy={pt.y}
            r={3.6}
            fill="#FFFFFF"
            stroke="#B8935A"
            strokeWidth={2}
          />
        );
      })}
      {slicesA.map((s, idx) => {
        const pct = s.percentile !== null ? Math.max(4, Math.min(99, s.percentile)) : 0;
        const r = INNER_R + ((OUTER_R - INNER_R) * pct) / 99;
        const pt = polar(-90 + idx * step, r);
        return (
          <circle
            key={`va-${s.key}`}
            cx={pt.x}
            cy={pt.y}
            r={3.8}
            fill="#8A1538"
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />
        );
      })}

      {/* Center hub */}
      <circle cx={CX} cy={CY} r={INNER_R} fill="#FAF8F5" stroke="#E6E0D8" strokeWidth={1} />

      {/* Outer Axis Labels + A | B Percentile Pair */}
      {slicesA.map((sA, idx) => {
        const sB = slicesB[idx];
        const angle = -90 + idx * step;
        const labelR = OUTER_R + 28;
        const pt = polar(angle, labelR);
        const cos = Math.cos((angle * Math.PI) / 180);
        const anchor =
          Math.abs(cos) < 0.22 ? "middle" : cos > 0 ? "start" : "end";
        const axisText = resolveAxisLabel(t, sA.key);
        const pA = sA.percentile !== null ? String(sA.percentile) : "–";
        const pB = sB && sB.percentile !== null ? String(sB.percentile) : "–";

        return (
          <g key={`lbl-${sA.key}`}>
            <text
              x={pt.x}
              y={pt.y - 6}
              textAnchor={anchor}
              dominantBaseline="middle"
              fill="#181414"
              style={{
                fontFamily: labelFont,
                fontSize: "11.5px",
                fontWeight: 600,
                unicodeBidi: "plaintext",
              }}
            >
              {axisText}
            </text>
            <text
              x={pt.x}
              y={pt.y + 9}
              textAnchor={anchor}
              dominantBaseline="middle"
              style={{
                fontFamily: monoFont,
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              <tspan fill="#8A1538">{pA}</tspan>
              <tspan fill="#5E5552"> · </tspan>
              <tspan fill="#B8935A">{pB}</tspan>
            </text>
          </g>
        );
      })}

      {/* Bottom Legend */}
      <g transform={`translate(${CX - 140}, ${VH - 18})`}>
        <line x1={0} y1={0} x2={16} y2={0} stroke="#8A1538" strokeWidth={2.5} />
        <text
          x={22}
          y={1}
          dominantBaseline="middle"
          fill="#181414"
          style={{ fontFamily: labelFont, fontSize: "11px", fontWeight: 600 }}
        >
          {labelA.length > 18 ? `${labelA.slice(0, 17)}…` : labelA}
        </text>

        <line
          x1={152}
          y1={0}
          x2={168}
          y2={0}
          stroke="#B8935A"
          strokeWidth={2.5}
          strokeDasharray="4 2"
        />
        <text
          x={174}
          y={1}
          dominantBaseline="middle"
          fill="#181414"
          style={{ fontFamily: labelFont, fontSize: "11px", fontWeight: 600 }}
        >
          {labelB.length > 18 ? `${labelB.slice(0, 17)}…` : labelB}
        </text>
      </g>
    </svg>
  );
}
