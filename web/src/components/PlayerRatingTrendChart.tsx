"use client";

import React, { useMemo, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDecimal, getLocalizedText } from "@/lib/format";
import type { ClubRef, PlayerRatingPoint } from "@/lib/types";

const VW = 640;
const VH = 240;
const PAD_LEFT = 42;
const PAD_RIGHT = 52;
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

export function PlayerRatingTrendChart({
  history,
  avgRating,
  clubLookup = {},
}: {
  history: readonly PlayerRatingPoint[];
  avgRating: number | null;
  clubLookup?: Record<string, ClubRef>;
}) {
  const { locale, t } = useLanguage();
  const rt = t.player.ratingTrend;
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const sorted = useMemo(
    () =>
      [...history]
        .filter((p) => p.rating !== null && p.rating !== undefined)
        .sort((a, b) => a.round_number - b.round_number),
    [history],
  );

  const yDomain = useMemo(() => {
    const vals = sorted
      .map((p) => p.rating)
      .filter((v): v is number => v !== null && v !== undefined);
    if (avgRating !== null) vals.push(avgRating);
    if (vals.length === 0) {
      return { min: 5, max: 10, ticks: [5, 6, 7, 8, 9, 10] };
    }
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    let min = Math.max(0, Math.floor(minVal - 0.5));
    let max = Math.min(10, Math.ceil(maxVal + 0.3));
    if (max - min < 2) {
      min = Math.max(0, max - 2);
      if (max - min < 2) max = Math.min(10, min + 2);
    }
    const step = max - min > 5 ? 2 : 1;
    const ticks: number[] = [];
    for (let v = min; v <= max + 0.001; v += step) {
      ticks.push(Number(v.toFixed(1)));
    }
    return { min, max, ticks };
  }, [avgRating, sorted]);

  const toY = (val: number) =>
    PAD_TOP +
    PLOT_H -
    ((val - yDomain.min) / Math.max(0.1, yDomain.max - yDomain.min)) * PLOT_H;

  const coords = useMemo(() => {
    const n = sorted.length;
    return sorted.map((p, idx) => {
      const x =
        n <= 1
          ? PAD_LEFT + PLOT_W / 2
          : PAD_LEFT + (idx / (n - 1)) * PLOT_W;
      const y =
        p.rating !== null && p.rating !== undefined
          ? PAD_TOP +
            PLOT_H -
            ((p.rating - yDomain.min) /
              Math.max(0.1, yDomain.max - yDomain.min)) *
              PLOT_H
          : null;
      return { point: p, x, y };
    });
  }, [sorted, yDomain.max, yDomain.min]);

  const linePath = useMemo(
    () => buildPath(coords.map((c) => ({ x: c.x, y: c.y }))),
    [coords],
  );

  const avgY = avgRating !== null ? toY(avgRating) : null;
  const activeItem = activeIdx !== null ? coords[activeIdx] ?? null : null;

  const monoFont =
    "var(--font-jetbrains-mono), 'JetBrains Mono', ui-monospace, monospace";
  const uiFont =
    locale === "ar"
      ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
      : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";

  return (
    <section
      aria-labelledby="player-rating-trend-heading"
      className="min-w-0 space-y-3"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="player-rating-trend-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {rt.heading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {rt.subheading}
          </p>
        </div>

        {avgRating !== null ? (
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span
              aria-hidden="true"
              className="inline-block w-4 border-t-[1.5px] border-dashed border-[#B8935A]"
            />
            <span>
              {rt.averageLabel}:{" "}
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {formatDecimal(avgRating, 2)}
              </BidiNum>
            </span>
          </div>
        ) : null}
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
          {rt.empty} · {t.common.na}
        </div>
      ) : (
        <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 text-xs">
            {activeItem ? (
              <>
                <span className="font-semibold text-[var(--text-primary)]">
                  {rt.roundPrefix}
                  <BidiNum>{activeItem.point.round_number}</BidiNum>
                  {clubLookup[activeItem.point.opponent_id] ? (
                    <>
                      {" · "}
                      {t.common.vs}{" "}
                      {getLocalizedText(
                        clubLookup[activeItem.point.opponent_id].name,
                        locale,
                      )}
                    </>
                  ) : null}
                </span>
                <span className="flex items-center gap-3">
                  <span>
                    <span className="text-[var(--text-secondary)]">
                      {t.player.ratingLabel}:{" "}
                    </span>
                    <BidiNum className="font-bold text-[#8A1538]">
                      {activeItem.point.rating !== null
                        ? formatDecimal(activeItem.point.rating, 1)
                        : t.common.na}
                    </BidiNum>
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    <BidiNum className="font-medium text-[var(--text-primary)]">
                      {activeItem.point.minutes_played}
                    </BidiNum>{" "}
                    {rt.minutesShort}
                  </span>
                </span>
              </>
            ) : (
              <span className="text-[var(--text-secondary)]">
                {rt.hoverPrompt}
              </span>
            )}
          </div>

          <div dir="ltr" className="w-full overflow-x-auto">
            <svg
              role="img"
              aria-label={rt.chartAria}
              viewBox={`0 0 ${VW} ${VH}`}
              className="block h-auto w-full min-w-[22rem]"
            >
              {/* Horizontal gridlines & Y ticks */}
              {yDomain.ticks.map((tick) => {
                const y = toY(tick);
                return (
                  <g key={`ry-${tick}`}>
                    <line
                      x1={PAD_LEFT}
                      y1={y}
                      x2={PAD_LEFT + PLOT_W}
                      y2={y}
                      stroke="#E6E0D8"
                      strokeWidth="0.8"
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
                  <g key={`rc-${c.point.round_number}`}>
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
                      {`${rt.roundPrefix}${c.point.round_number}`}
                    </text>
                  </g>
                );
              })}

              {/* Dashed player average line (#B8935A) */}
              {avgY !== null && avgRating !== null ? (
                <g>
                  <line
                    x1={PAD_LEFT}
                    y1={avgY}
                    x2={PAD_LEFT + PLOT_W}
                    y2={avgY}
                    stroke="#B8935A"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={PAD_LEFT + PLOT_W + 6}
                    y={avgY}
                    textAnchor="start"
                    dominantBaseline="middle"
                    fill="#B8935A"
                    style={{
                      fontFamily: monoFont,
                      fontSize: "10.5px",
                      fontWeight: 700,
                    }}
                  >
                    {formatDecimal(avgRating, 2)}
                  </text>
                </g>
              ) : null}

              {/* Rating polyline (#8A1538) */}
              {linePath ? (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#8A1538"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Points + value labels */}
              {coords.map((c, idx) => {
                if (c.y === null || c.point.rating === null) return null;
                const isSelected = activeIdx === idx;
                const bandW =
                  coords.length > 1 ? PLOT_W / (coords.length - 1) : PLOT_W;
                const titleText = `${rt.roundPrefix}${c.point.round_number}: ${formatDecimal(c.point.rating, 1)} (${c.point.minutes_played} ${rt.minutesShort})`;

                return (
                  <g
                    key={`rp-${c.point.round_number}`}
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
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSelected ? 5.5 : 4}
                      fill="#8A1538"
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                    {isSelected ? (
                      <text
                        x={c.x}
                        y={Math.max(PAD_TOP + 10, c.y - 10)}
                        textAnchor="middle"
                        fill="#181414"
                        stroke="#FFFFFF"
                        strokeWidth="3"
                        paintOrder="stroke"
                        style={{
                          fontFamily: monoFont,
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {formatDecimal(c.point.rating, 1)}
                      </text>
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
