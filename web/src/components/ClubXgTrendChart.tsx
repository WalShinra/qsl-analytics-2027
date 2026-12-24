"use client";

import React, { useMemo, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDecimal, getLocalizedText } from "@/lib/format";
import type { ClubMatchTrendPoint } from "@/lib/types";

const VW = 640;
const VH = 248;
const PAD_LEFT = 42;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;
const PLOT_W = VW - PAD_LEFT - PAD_RIGHT;
const PLOT_H = VH - PAD_TOP - PAD_BOTTOM;

function buildPath(
  points: Array<{ x: number; y: number | null }>,
): string {
  let d = "";
  let inSegment = false;
  for (const pt of points) {
    if (pt.y === null) {
      inSegment = false;
      continue;
    }
    d += `${inSegment ? "L" : "M"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
    inSegment = true;
  }
  return d.trim();
}

export function ClubXgTrendChart({
  trend,
}: {
  trend: readonly ClubMatchTrendPoint[];
}) {
  const { locale, t } = useLanguage();
  const tr = t.club.xgTrend;
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const sorted = useMemo(
    () => [...trend].sort((a, b) => a.round_number - b.round_number),
    [trend],
  );

  const validCount = useMemo(
    () =>
      sorted.filter((p) => p.xg_for !== null || p.xg_against !== null).length,
    [sorted],
  );

  const yDomain = useMemo(() => {
    let maxVal = 0;
    for (const p of sorted) {
      if (p.xg_for !== null && p.xg_for > maxVal) maxVal = p.xg_for;
      if (p.xg_against !== null && p.xg_against > maxVal) maxVal = p.xg_against;
    }
    const ceiling = Math.max(2.0, Math.ceil((maxVal + 0.25) * 2) / 2);
    const step = ceiling <= 2.5 ? 0.5 : 1.0;
    const ticks: number[] = [];
    for (let v = 0; v <= ceiling + 0.001; v += step) {
      ticks.push(Number(v.toFixed(1)));
    }
    return { max: ceiling, ticks };
  }, [sorted]);

  const coords = useMemo(() => {
    const n = sorted.length;
    return sorted.map((p, idx) => {
      const x =
        n <= 1
          ? PAD_LEFT + PLOT_W / 2
          : PAD_LEFT + (idx / (n - 1)) * PLOT_W;
      const toY = (v: number | null) =>
        v === null ? null : PAD_TOP + PLOT_H - (v / yDomain.max) * PLOT_H;
      return {
        point: p,
        x,
        yFor: toY(p.xg_for),
        yAgainst: toY(p.xg_against),
      };
    });
  }, [sorted, yDomain.max]);

  const xgPath = useMemo(
    () => buildPath(coords.map((c) => ({ x: c.x, y: c.yFor }))),
    [coords],
  );
  const xgaPath = useMemo(
    () => buildPath(coords.map((c) => ({ x: c.x, y: c.yAgainst }))),
    [coords],
  );

  const activeItem = activeIdx !== null ? coords[activeIdx] ?? null : null;
  const monoFont =
    "var(--font-jetbrains-mono), 'JetBrains Mono', ui-monospace, monospace";
  const uiFont =
    locale === "ar"
      ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
      : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";

  return (
    <section
      aria-labelledby="club-xgtrend-heading"
      className="min-w-0 space-y-3"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="club-xgtrend-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {tr.heading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {tr.subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <span
              aria-hidden="true"
              className="inline-block h-[2.5px] w-4 bg-[#8A1538]"
            />
            {tr.xgLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <span
              aria-hidden="true"
              className="inline-block h-[2.5px] w-4 bg-[#B8935A]"
            />
            {tr.xgaLabel}
          </span>
        </div>
      </div>

      {validCount < 2 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
          {tr.empty} · {t.common.na}
        </div>
      ) : (
        <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          {/* Interactive readout bar (keeps mobile & RTL clean without overflowing popups) */}
          <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 text-xs">
            {activeItem ? (
              <>
                <span className="font-semibold text-[var(--text-primary)]">
                  {tr.roundPrefix}
                  <BidiNum>{activeItem.point.round_number}</BidiNum>
                  {activeItem.point.opponent_short_name ? (
                    <>
                      {" · "}
                      {activeItem.point.is_home ? t.common.home : t.common.away}
                      {" · "}
                      {getLocalizedText(
                        activeItem.point.opponent_short_name,
                        locale,
                      )}
                    </>
                  ) : null}
                  {activeItem.point.goals_for !== null &&
                  activeItem.point.goals_against !== null ? (
                    <>
                      {" ("}
                      <BidiNum>{activeItem.point.goals_for}</BidiNum>
                      {"–"}
                      <BidiNum>{activeItem.point.goals_against}</BidiNum>
                      {")"}
                    </>
                  ) : null}
                </span>
                <span className="flex items-center gap-3">
                  <span>
                    <span className="text-[var(--text-secondary)]">xG </span>
                    <BidiNum className="font-semibold text-[#8A1538]">
                      {activeItem.point.xg_for !== null
                        ? formatDecimal(activeItem.point.xg_for, 2)
                        : t.common.na}
                    </BidiNum>
                  </span>
                  <span>
                    <span className="text-[var(--text-secondary)]">xGA </span>
                    <BidiNum className="font-semibold text-[#B8935A]">
                      {activeItem.point.xg_against !== null
                        ? formatDecimal(activeItem.point.xg_against, 2)
                        : t.common.na}
                    </BidiNum>
                  </span>
                </span>
              </>
            ) : (
              <span className="text-[var(--text-secondary)]">
                {tr.hoverPrompt}
              </span>
            )}
          </div>

          <div dir="ltr" className="w-full overflow-x-auto">
            <svg
              role="img"
              aria-label={tr.chartAria}
              viewBox={`0 0 ${VW} ${VH}`}
              className="block h-auto w-full min-w-[22rem]"
            >
              {/* Horizontal gridlines & Y ticks */}
              {yDomain.ticks.map((tick) => {
                const y = PAD_TOP + PLOT_H - (tick / yDomain.max) * PLOT_H;
                return (
                  <g key={`yg-${tick}`}>
                    <line
                      x1={PAD_LEFT}
                      y1={y}
                      x2={PAD_LEFT + PLOT_W}
                      y2={y}
                      stroke="#E6E0D8"
                      strokeWidth={tick === 0 ? "1.2" : "0.8"}
                    />
                    <text
                      x={PAD_LEFT - 8}
                      y={y}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fill="#5E5552"
                      style={{
                        fontFamily: monoFont,
                        fontSize: "10.5px",
                      }}
                    >
                      {tick.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical round guidelines & X ticks */}
              {coords.map((c, idx) => {
                const isSelected = activeIdx === idx;
                return (
                  <g key={`xg-col-${c.point.round_number}`}>
                    <line
                      x1={c.x}
                      y1={PAD_TOP}
                      x2={c.x}
                      y2={PAD_TOP + PLOT_H}
                      stroke={isSelected ? "#D2C9BE" : "#E6E0D8"}
                      strokeWidth={isSelected ? "1.2" : "0.6"}
                      strokeDasharray={isSelected ? undefined : "2 3"}
                    />
                    <text
                      x={c.x}
                      y={PAD_TOP + PLOT_H + 18}
                      textAnchor="middle"
                      fill={isSelected ? "#8A1538" : "#5E5552"}
                      style={{
                        fontFamily: locale === "ar" ? uiFont : monoFont,
                        fontSize: "10.5px",
                        fontWeight: isSelected ? 700 : 500,
                      }}
                    >
                      {`${tr.roundPrefix}${c.point.round_number}`}
                    </text>
                  </g>
                );
              })}

              {/* xGA line (#B8935A) */}
              {xgaPath ? (
                <path
                  d={xgaPath}
                  fill="none"
                  stroke="#B8935A"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}

              {/* xG line (#8A1538) */}
              {xgPath ? (
                <path
                  d={xgPath}
                  fill="none"
                  stroke="#8A1538"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Data points + accessible hover/focus bands */}
              {coords.map((c, idx) => {
                const isSelected = activeIdx === idx;
                const bandW =
                  coords.length > 1 ? PLOT_W / (coords.length - 1) : PLOT_W;
                const titleText = `${tr.roundPrefix}${c.point.round_number}: xG ${
                  c.point.xg_for !== null
                    ? formatDecimal(c.point.xg_for, 2)
                    : t.common.na
                } / xGA ${
                  c.point.xg_against !== null
                    ? formatDecimal(c.point.xg_against, 2)
                    : t.common.na
                }`;

                return (
                  <g
                    key={`pt-${c.point.round_number}`}
                    tabIndex={0}
                    role="button"
                    aria-label={titleText}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    onFocus={() => setActiveIdx(idx)}
                    onBlur={() => setActiveIdx(null)}
                    onClick={() =>
                      setActiveIdx((prev) => (prev === idx ? null : idx))
                    }
                    style={{ cursor: "pointer", outline: "none" }}
                  >
                    <title>{titleText}</title>
                    <rect
                      x={c.x - bandW / 2}
                      y={PAD_TOP}
                      width={bandW}
                      height={PLOT_H}
                      fill="transparent"
                    />
                    {c.yAgainst !== null ? (
                      <circle
                        cx={c.x}
                        cy={c.yAgainst}
                        r={isSelected ? 5 : 3.5}
                        fill="#FFFFFF"
                        stroke="#B8935A"
                        strokeWidth={isSelected ? 2.4 : 2}
                      />
                    ) : null}
                    {c.yFor !== null ? (
                      <circle
                        cx={c.x}
                        cy={c.yFor}
                        r={isSelected ? 5 : 3.5}
                        fill="#8A1538"
                        stroke="#FFFFFF"
                        strokeWidth={1.6}
                      />
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
}
