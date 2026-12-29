"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import {
  AutoInsightBanner,
  CanvasFooter,
  CanvasHeader,
  FormPips,
  IsoNum,
} from "@/components/studio/primitives";
import {
  EXPORT_PRESETS,
  getStudioSurfaceTheme,
  STUDIO_COLORS,
  STUDIO_FONTS,
  type ExportBackgroundMode,
  type ExportPresetId,
} from "@/components/studio/tokens";
import {
  formatSeasonRoundFooter,
  generateClubCompareInsight,
  getAdaptiveFontSize,
} from "@/lib/auto-insight";
import { getClubAbbr } from "@/lib/club-branding";
import {
  buildIntervalRows,
  compareClubToRef,
  formatIntervalPanelTitle,
  getBenchRatio,
  type CompareClubVM,
} from "@/lib/compare";
import {
  formatDecimal,
  formatPercent,
  formatSignedDecimal,
  getDirection,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import type {
  ClubMatchTrendPoint,
  LeagueTacticalAverages,
  Locale,
  PlayerCategory,
  PlayerStat,
} from "@/lib/types";

export interface CompareCanvasProps {
  clubA: CompareClubVM;
  clubB: CompareClubVM;
  roundsProcessed: number;
  preset: ExportPresetId;
  locale: Locale;
  backgroundMode?: ExportBackgroundMode;
  leagueAverages?: LeagueTacticalAverages | null;
}

function SectionHeading({
  children,
  isArabic,
  fontSize = 14,
}: {
  children: React.ReactNode;
  isArabic: boolean;
  fontSize?: number;
}) {
  return (
    <div
      style={{
        fontSize: `${fontSize}px`,
        fontWeight: 700,
        color: STUDIO_COLORS.muted,
        letterSpacing: isArabic ? "0px" : "0.06em",
        textTransform: isArabic ? "none" : "uppercase",
        textAlign: "center",
      }}
    >
      {children}
    </div>
  );
}

function IntervalPanel({
  title,
  rows,
  mode,
  maxVal,
  isArabic,
  rowHeight = 24,
  compact = false,
}: {
  title: string;
  rows: ReturnType<typeof buildIntervalRows>;
  mode: "aFor_bAgainst" | "bFor_aAgainst";
  maxVal: number;
  isArabic: boolean;
  rowHeight?: number;
  compact?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: compact ? "5px" : "7px",
        minWidth: 0,
      }}
    >
      <div
        style={{
          fontSize: compact ? "13px" : "15px",
          fontWeight: 700,
          color: STUDIO_COLORS.ink,
          textAlign: "center",
          letterSpacing: isArabic ? "0px" : "0.02em",
          whiteSpace: "nowrap",
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: compact ? "3px" : "5px",
        }}
      >
        {rows.map((row) => {
          const valStart = mode === "aFor_bAgainst" ? row.aFor : row.aAgainst;
          const valEnd = mode === "aFor_bAgainst" ? row.bAgainst : row.bFor;
          const pctStart = maxVal > 0 ? (valStart / maxVal) * 100 : 0;
          const pctEnd = maxVal > 0 ? (valEnd / maxVal) * 100 : 0;

          return (
            <div
              key={`${mode}-${row.interval}`}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 1fr 64px 1fr 28px",
                alignItems: "center",
                gap: "6px",
                height: `${rowHeight}px`,
              }}
            >
              <IsoNum
                style={{
                  fontSize: compact ? "14px" : "16px",
                  fontWeight: 700,
                  color:
                    valStart > 0 ? STUDIO_COLORS.maroon : STUDIO_COLORS.muted,
                  textAlign: "end",
                }}
              >
                {valStart}
              </IsoNum>

              <div
                style={{
                  width: "100%",
                  height: compact ? "6px" : "8px",
                  backgroundColor: STUDIO_COLORS.border,
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                {pctStart > 0 ? (
                  <div
                    style={{
                      width: `${Math.max(5, pctStart)}%`,
                      height: "100%",
                      backgroundColor: STUDIO_COLORS.maroon,
                    }}
                  />
                ) : null}
              </div>

              <IsoNum
                style={{
                  fontSize: compact ? "12px" : "13px",
                  fontWeight: 600,
                  color: STUDIO_COLORS.muted,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {`${row.interval}'`}
              </IsoNum>

              <div
                style={{
                  width: "100%",
                  height: compact ? "6px" : "8px",
                  backgroundColor: STUDIO_COLORS.border,
                  display: "flex",
                  justifyContent: "flex-start",
                }}
              >
                {pctEnd > 0 ? (
                  <div
                    style={{
                      width: `${Math.max(5, pctEnd)}%`,
                      height: "100%",
                      backgroundColor: STUDIO_COLORS.sand,
                    }}
                  />
                ) : null}
              </div>

              <IsoNum
                style={{
                  fontSize: compact ? "14px" : "16px",
                  fontWeight: 700,
                  color: valEnd > 0 ? STUDIO_COLORS.ink : STUDIO_COLORS.muted,
                  textAlign: "start",
                }}
              >
                {valEnd}
              </IsoNum>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlayerBadge({
  category,
  qatLabel,
  u21Label,
}: {
  category: PlayerCategory;
  qatLabel: string;
  u21Label: string;
}) {
  if (category === "local") {
    return (
      <span
        style={{
          border: `1px solid ${STUDIO_COLORS.maroon}`,
          color: STUDIO_COLORS.maroon,
          borderRadius: "2px",
          padding: "1px 5px",
          fontSize: "10.5px",
          fontWeight: 700,
          fontFamily: STUDIO_FONTS.mono,
          lineHeight: 1.2,
          flexShrink: 0,
        }}
      >
        {qatLabel}
      </span>
    );
  }
  if (category === "talented") {
    return (
      <span
        style={{
          border: `1px solid ${STUDIO_COLORS.sand}`,
          backgroundColor: STUDIO_COLORS.paper,
          color: STUDIO_COLORS.ink,
          borderRadius: "2px",
          padding: "1px 5px",
          fontSize: "10.5px",
          fontWeight: 700,
          fontFamily: STUDIO_FONTS.mono,
          lineHeight: 1.2,
          flexShrink: 0,
        }}
      >
        {u21Label}
      </span>
    );
  }
  return null;
}

function TopPlayersColumn({
  players,
  alignEnd,
  locale,
  compact,
  panelBg,
  panelBorder,
}: {
  players: PlayerStat[];
  alignEnd: boolean;
  locale: Locale;
  compact: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const t = DICTIONARIES[locale];
  const r = t.compare.rows;

  if (players.length === 0) {
    return (
      <div
        style={{
          fontSize: "14px",
          color: STUDIO_COLORS.muted,
          textAlign: alignEnd ? "end" : "start",
        }}
      >
        {t.common.na}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
      {players.map((p) => (
        <div
          key={`top-${p.player_id}-${p.club_id}`}
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            flexDirection: alignEnd ? "row-reverse" : "row",
            gap: "8px",
            padding: compact ? "5px 9px" : "7px 11px",
            borderRadius: "2px",
            border: panelBorder,
            backgroundColor: panelBg,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexDirection: alignEnd ? "row-reverse" : "row",
              gap: "6px",
              minWidth: 0,
            }}
          >
            <bdi
              style={{
                fontSize: compact ? "15px" : "16px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {getPlayerDisplayName(p.name, p.name_ar, locale, t.common.na)}
            </bdi>
            <PlayerBadge
              category={p.category}
              qatLabel={t.players.badge.qat}
              u21Label={t.players.badge.u21}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "6px",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            <IsoNum
              style={{
                fontSize: compact ? "16px" : "18px",
                fontWeight: 700,
                color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              }}
            >
              {p.goal_involvements}
            </IsoNum>
            <span style={{ fontSize: "12px", color: STUDIO_COLORS.muted }}>
              (<IsoNum>{p.goals}</IsoNum>
              {r.goalsShort}·<IsoNum>{p.assists}</IsoNum>
              {r.assistsShort})
            </span>
            <IsoNum
              style={{
                fontSize: "12px",
                fontWeight: 600,
                color: STUDIO_COLORS.muted,
              }}
            >
              {`${formatDecimal(p.gi_per_90, 2)}${r.impact90Short}`}
            </IsoNum>
          </div>
        </div>
      ))}
    </div>
  );
}

function StackedQuotaMiniBar({
  foreignPct,
  talentedPct,
  localPct,
}: {
  foreignPct: number | null;
  talentedPct: number | null;
  localPct: number | null;
}) {
  if (foreignPct === null || talentedPct === null || localPct === null) {
    return (
      <div
        style={{
          width: "100%",
          height: "7px",
          border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
          backgroundColor: STUDIO_COLORS.paper,
          boxSizing: "border-box",
        }}
      />
    );
  }
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "7px",
        gap: "2px",
        backgroundColor: STUDIO_COLORS.border,
      }}
    >
      {foreignPct > 0 ? (
        <div
          style={{
            width: `${foreignPct}%`,
            height: "100%",
            backgroundColor: STUDIO_COLORS.ink,
          }}
        />
      ) : null}
      {talentedPct > 0 ? (
        <div
          style={{
            width: `${talentedPct}%`,
            height: "100%",
            backgroundColor: STUDIO_COLORS.sand,
          }}
        />
      ) : null}
      {localPct > 0 ? (
        <div
          style={{
            width: `${localPct}%`,
            height: "100%",
            backgroundColor: STUDIO_COLORS.maroon,
          }}
        />
      ) : null}
    </div>
  );
}

function buildTrendPath(
  points: Array<{ x: number; y: number | null }>,
): string {
  let d = "";
  let inSeg = false;
  for (const pt of points) {
    if (pt.y === null) {
      inSeg = false;
      continue;
    }
    d += `${inSeg ? "L" : "M"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
    inSeg = true;
  }
  return d.trim();
}

function DualClubSqxgChart({
  trendA,
  trendB,
  abbrA,
  abbrB,
  locale,
  isArabic,
  title,
  roundPrefix,
  qslAvgLabel,
  leagueAvgXg,
  naLabel,
  panelBg,
  panelBorder,
  compact = false,
}: {
  trendA?: readonly ClubMatchTrendPoint[];
  trendB?: readonly ClubMatchTrendPoint[];
  abbrA: string;
  abbrB: string;
  locale: Locale;
  isArabic: boolean;
  title: string;
  roundPrefix: string;
  qslAvgLabel: string;
  leagueAvgXg?: number | null;
  naLabel: string;
  panelBg: string;
  panelBorder: string;
  compact?: boolean;
}) {
  const mapA = new Map<number, number | null>();
  for (const p of trendA ?? []) {
    if (typeof p.xg_for === "number" && Number.isFinite(p.xg_for)) {
      mapA.set(p.round_number, p.xg_for);
    }
  }
  const mapB = new Map<number, number | null>();
  for (const p of trendB ?? []) {
    if (typeof p.xg_for === "number" && Number.isFinite(p.xg_for)) {
      mapB.set(p.round_number, p.xg_for);
    }
  }
  const rounds = [...new Set([...mapA.keys(), ...mapB.keys()])].sort(
    (a, b) => a - b,
  );
  const hasData = rounds.length >= 2;

  const W = compact ? 520 : 620;
  const H = compact ? 156 : 168;
  const padL = 32;
  const padR = 34;
  const padT = 14;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals: number[] = [];
  for (const r of rounds) {
    const a = mapA.get(r);
    const b = mapB.get(r);
    if (typeof a === "number") allVals.push(a);
    if (typeof b === "number") allVals.push(b);
  }
  if (typeof leagueAvgXg === "number" && Number.isFinite(leagueAvgXg)) {
    allVals.push(leagueAvgXg);
  }
  const maxVal = Math.max(
    2.5,
    Math.ceil((Math.max(...allVals, 1.8) + 0.3) * 2) / 2,
  );
  const toY = (v: number | null | undefined) =>
    typeof v === "number" && Number.isFinite(v)
      ? padT + plotH - (v / maxVal) * plotH
      : null;

  const coords = rounds.map((round, idx) => {
    const x =
      rounds.length <= 1
        ? padL + plotW / 2
        : padL + (idx / (rounds.length - 1)) * plotW;
    return {
      round,
      x,
      yA: toY(mapA.get(round)),
      yB: toY(mapB.get(round)),
    };
  });

  const pathA = buildTrendPath(coords.map((c) => ({ x: c.x, y: c.yA })));
  const pathB = buildTrendPath(coords.map((c) => ({ x: c.x, y: c.yB })));
  const avgY =
    typeof leagueAvgXg === "number" && Number.isFinite(leagueAvgXg)
      ? toY(leagueAvgXg)
      : null;
  const yTicks = [0, Number((maxVal / 2).toFixed(1)), maxVal];

  return (
    <div
      data-testid="compare-sqxg-chart"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        padding: compact ? "8px 10px" : "10px 14px",
        borderRadius: "2px",
        border: panelBorder,
        backgroundColor: panelBg,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span
          style={{
            fontSize: compact ? "12px" : "13.5px",
            fontWeight: 700,
            color: STUDIO_COLORS.ink,
            textTransform: isArabic ? "none" : "uppercase",
            letterSpacing: isArabic ? "0px" : "0.04em",
          }}
        >
          {title}
        </span>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "10px",
            fontSize: compact ? "11px" : "12px",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: STUDIO_COLORS.maroon }}>
            <span style={{ width: "12px", height: "2.5px", backgroundColor: STUDIO_COLORS.maroon }} />
            {abbrA}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: STUDIO_COLORS.ink }}>
            <span style={{ width: "12px", height: "2.5px", backgroundColor: STUDIO_COLORS.sand }} />
            {abbrB}
          </span>
          {avgY !== null && typeof leagueAvgXg === "number" ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <span
                style={{
                  width: "10px",
                  height: "0px",
                  borderTop: `1.5px dashed ${STUDIO_COLORS.ink}`,
                }}
              />
              {qslAvgLabel}
            </span>
          ) : null}
        </div>
      </div>

      {hasData ? (
        <div dir="ltr" style={{ width: "100%" }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            style={{ display: "block", width: "100%", height: "auto" }}
          >
            {yTicks.map((tk, idx) => {
              const y = padT + plotH - (tk / maxVal) * plotH;
              return (
                <g key={`sq-yt-${idx}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    stroke={STUDIO_COLORS.border}
                    strokeWidth={tk === 0 ? 1.1 : 0.75}
                  />
                  <text
                    x={padL - 5}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="middle"
                    fill={STUDIO_COLORS.muted}
                    style={{ fontFamily: STUDIO_FONTS.mono, fontSize: "9.5px" }}
                  >
                    {tk.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {avgY !== null && typeof leagueAvgXg === "number" ? (
              <g>
                <line
                  x1={padL}
                  y1={avgY}
                  x2={padL + plotW}
                  y2={avgY}
                  stroke={STUDIO_COLORS.ink}
                  strokeOpacity={0.55}
                  strokeWidth={1.2}
                  strokeDasharray="4 3"
                />
                <text
                  x={padL + plotW + 4}
                  y={avgY}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fill={STUDIO_COLORS.ink}
                  style={{
                    fontFamily: STUDIO_FONTS.mono,
                    fontSize: "9px",
                    fontWeight: 700,
                  }}
                >
                  {leagueAvgXg.toFixed(2)}
                </text>
              </g>
            ) : null}

            {pathB ? (
              <path
                d={pathB}
                fill="none"
                stroke={STUDIO_COLORS.sand}
                strokeWidth={2.4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}

            {pathA ? (
              <path
                d={pathA}
                fill="none"
                stroke={STUDIO_COLORS.maroon}
                strokeWidth={2.6}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}

            {coords.map((c) => (
              <g key={`sq-r-${c.round}`}>
                {c.yB !== null ? (
                  <circle
                    cx={c.x}
                    cy={c.yB}
                    r={3.2}
                    fill="#FFFFFF"
                    stroke={STUDIO_COLORS.sand}
                    strokeWidth={2}
                  />
                ) : null}
                {c.yA !== null ? (
                  <circle
                    cx={c.x}
                    cy={c.yA}
                    r={3.5}
                    fill={STUDIO_COLORS.maroon}
                    stroke="#FFFFFF"
                    strokeWidth={1.4}
                  />
                ) : null}
                <text
                  x={c.x}
                  y={padT + plotH + 14}
                  textAnchor="middle"
                  fill={STUDIO_COLORS.muted}
                  style={{
                    fontFamily:
                      locale === "ar" ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
                    fontSize: "9px",
                    fontWeight: 600,
                  }}
                >
                  {`${roundPrefix}${c.round}`}
                </text>
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <div
          style={{
            height: compact ? "112px" : "126px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            borderRadius: "2px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "13px",
            color: STUDIO_COLORS.muted,
          }}
        >
          {naLabel}
        </div>
      )}
    </div>
  );
}

function MonteCarloHeroBlock({
  clubA,
  clubB,
  locale,
  isArabic,
  compact = false,
  panelBg,
  panelBorder,
}: {
  clubA: CompareClubVM;
  clubB: CompareClubVM;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const t = DICTIONARIES[locale];
  const sc = t.studio.compare;
  const na = t.common.na;
  const fcA = clubA.forecast;
  const fcB = clubB.forecast;

  const titleA = fcA ? fcA.title_prob_pct : null;
  const titleB = fcB ? fcB.title_prob_pct : null;
  const top3A = fcA?.top3_prob_pct ?? null;
  const top3B = fcB?.top3_prob_pct ?? null;

  const renderProbTrack = (
    label: string,
    valA: number | null,
    valB: number | null,
  ) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "62px 1fr 62px",
          alignItems: "baseline",
          gap: "6px",
          fontSize: compact ? "11.5px" : "12.5px",
        }}
      >
        <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
          {valA !== null ? formatPercent(valA, 1) : na}
        </IsoNum>
        <span
          style={{
            textAlign: "center",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
            textTransform: isArabic ? "none" : "uppercase",
            letterSpacing: isArabic ? "0px" : "0.04em",
            fontSize: compact ? "10.5px" : "11.5px",
          }}
        >
          {label}
        </span>
        <IsoNum
          style={{
            fontWeight: 700,
            color: STUDIO_COLORS.ink,
            textAlign: "end",
          }}
        >
          {valB !== null ? formatPercent(valB, 1) : na}
        </IsoNum>
      </div>
      <div
        dir="ltr"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "4px",
        }}
      >
        <div
          style={{
            height: compact ? "6px" : "7px",
            backgroundColor: STUDIO_COLORS.border,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          {valA !== null && valA > 0 ? (
            <div
              style={{
                width: `${Math.min(100, Math.max(3, valA))}%`,
                height: "100%",
                backgroundColor: STUDIO_COLORS.maroon,
              }}
            />
          ) : null}
        </div>
        <div
          style={{
            height: compact ? "6px" : "7px",
            backgroundColor: STUDIO_COLORS.border,
            display: "flex",
            justifyContent: "flex-start",
          }}
        >
          {valB !== null && valB > 0 ? (
            <div
              style={{
                width: `${Math.min(100, Math.max(3, valB))}%`,
                height: "100%",
                backgroundColor: STUDIO_COLORS.sand,
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-testid="compare-monte-carlo-bars"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: compact ? "7px" : "9px",
        padding: compact ? "9px 14px" : "11px 16px",
        borderRadius: "2px",
        border: panelBorder,
        backgroundColor: panelBg,
      }}
    >
      {/* Hero KPI Row: Large Title Probability % + Projected Points */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: "12px",
          paddingBottom: compact ? "6px" : "8px",
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
          <IsoNum
            style={{
              fontSize: compact ? "32px" : "38px",
              fontWeight: 700,
              color: STUDIO_COLORS.maroon,
              lineHeight: 1,
            }}
          >
            {titleA !== null ? formatPercent(titleA, 1) : na}
          </IsoNum>
          <div style={{ fontSize: compact ? "11px" : "12.5px", color: STUDIO_COLORS.muted }}>
            <div>
              {sc.projectedPts}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {fcA ? formatDecimal(fcA.projected_points_mean, 1) : na}
              </IsoNum>
            </div>
            <div>
              {sc.fdrNext5}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {fcA?.fdr_next_5 !== null && fcA?.fdr_next_5 !== undefined
                  ? formatDecimal(fcA.fdr_next_5, 2)
                  : na}
              </IsoNum>
            </div>
          </div>
        </div>

        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: compact ? "11.5px" : "13px",
              fontWeight: 700,
              color: STUDIO_COLORS.maroon,
              textTransform: isArabic ? "none" : "uppercase",
              letterSpacing: isArabic ? "0px" : "0.05em",
            }}
          >
            {sc.titleProb}
          </div>
          <div style={{ fontSize: "10.5px", color: STUDIO_COLORS.muted, fontWeight: 600 }}>
            {sc.forecastHeading}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "flex-end",
            gap: "10px",
          }}
        >
          <div
            style={{
              fontSize: compact ? "11px" : "12.5px",
              color: STUDIO_COLORS.muted,
              textAlign: "end",
            }}
          >
            <div>
              {sc.projectedPts}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {fcB ? formatDecimal(fcB.projected_points_mean, 1) : na}
              </IsoNum>
            </div>
            <div>
              {sc.fdrNext5}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {fcB?.fdr_next_5 !== null && fcB?.fdr_next_5 !== undefined
                  ? formatDecimal(fcB.fdr_next_5, 2)
                  : na}
              </IsoNum>
            </div>
          </div>
          <IsoNum
            style={{
              fontSize: compact ? "32px" : "38px",
              fontWeight: 700,
              color: STUDIO_COLORS.ink,
              lineHeight: 1,
            }}
          >
            {titleB !== null ? formatPercent(titleB, 1) : na}
          </IsoNum>
        </div>
      </div>

      {/* Monte Carlo Visual Probability Bars: Title % + Top 3 % */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: compact ? "14px" : "22px",
        }}
      >
        {renderProbTrack(sc.titleProb, titleA, titleB)}
        {renderProbTrack(sc.top3Prob, top3A, top3B)}
      </div>
    </div>
  );
}

function KeyBenchmarkBarsBlock({
  clubA,
  clubB,
  leagueAverages,
  locale,
  isArabic,
  compact = false,
  panelBg,
  panelBorder,
}: {
  clubA: CompareClubVM;
  clubB: CompareClubVM;
  leagueAverages?: LeagueTacticalAverages | null;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const t = DICTIONARIES[locale];
  const r = t.compare.rows;
  const sc = t.studio.compare;
  const na = t.common.na;

  const rows = [
    {
      key: "sqxg",
      label: sc.sqxgPerMatch,
      valA: clubA.tactical.xgForPerMatch ?? null,
      valB: clubB.tactical.xgForPerMatch ?? null,
      avg: leagueAverages?.xg_for_per_match ?? null,
      decimals: 2,
    },
    {
      key: "ppda",
      label: sc.ppda,
      valA: clubA.tactical.ppdaProxy,
      valB: clubB.tactical.ppdaProxy,
      avg: leagueAverages?.ppda_proxy ?? null,
      decimals: 2,
    },
    {
      key: "p3",
      label: sc.passesFinalThirdShort,
      valA: clubA.tactical.passesFinalThirdPerMatch,
      valB: clubB.tactical.passesFinalThirdPerMatch,
      avg: leagueAverages?.passes_final_third_per_match ?? null,
      decimals: 1,
    },
  ];

  const ftA =
    clubA.tactical.fieldTiltPct !== null
      ? formatPercent(clubA.tactical.fieldTiltPct, 1)
      : na;
  const ftB =
    clubB.tactical.fieldTiltPct !== null
      ? formatPercent(clubB.tactical.fieldTiltPct, 1)
      : na;
  const csA =
    clubA.tactical.cleanSheets !== null ? String(clubA.tactical.cleanSheets) : na;
  const csB =
    clubB.tactical.cleanSheets !== null ? String(clubB.tactical.cleanSheets) : na;
  const bcA =
    clubA.tactical.bigChancesPerMatch !== null
      ? formatDecimal(clubA.tactical.bigChancesPerMatch, 2)
      : na;
  const bcB =
    clubB.tactical.bigChancesPerMatch !== null
      ? formatDecimal(clubB.tactical.bigChancesPerMatch, 2)
      : na;

  return (
    <div
      data-testid="compare-benchmark-bars"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: compact ? "7px" : "9px",
        padding: compact ? "8px 10px" : "10px 14px",
        borderRadius: "2px",
        border: panelBorder,
        backgroundColor: panelBg,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span
          style={{
            fontSize: compact ? "12px" : "13.5px",
            fontWeight: 700,
            color: STUDIO_COLORS.ink,
            textTransform: isArabic ? "none" : "uppercase",
            letterSpacing: isArabic ? "0px" : "0.04em",
          }}
        >
          {sc.benchmarkHeading}
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            fontSize: "10.5px",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
          }}
        >
          <span
            style={{
              width: "2px",
              height: "10px",
              backgroundColor: STUDIO_COLORS.ink,
              display: "inline-block",
            }}
          />
          {sc.qslAvgShort}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: compact ? "7px" : "9px" }}>
        {rows.map((item) => {
          const finiteNums = [item.valA, item.valB, item.avg].filter(
            (v): v is number => typeof v === "number" && Number.isFinite(v),
          );
          const maxScale =
            finiteNums.length > 0 ? Math.max(...finiteNums, 0.1) * 1.18 : 1;
          const pctA =
            item.valA !== null && Number.isFinite(item.valA)
              ? Math.min(100, (item.valA / maxScale) * 100)
              : 0;
          const pctB =
            item.valB !== null && Number.isFinite(item.valB)
              ? Math.min(100, (item.valB / maxScale) * 100)
              : 0;
          const avgPct =
            item.avg !== null && Number.isFinite(item.avg)
              ? Math.min(96, Math.max(6, (item.avg / maxScale) * 100))
              : null;

          return (
            <div key={item.key} style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: "6px",
                  fontSize: compact ? "11.5px" : "12.5px",
                }}
              >
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                  {item.label}
                </span>
                <div style={{ display: "inline-flex", alignItems: "baseline", gap: "7px" }}>
                  <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                    {item.valA !== null ? formatDecimal(item.valA, item.decimals) : na}
                  </IsoNum>
                  <span style={{ color: STUDIO_COLORS.borderStrong }}>/</span>
                  <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                    {item.valB !== null ? formatDecimal(item.valB, item.decimals) : na}
                  </IsoNum>
                  {item.avg !== null ? (
                    <span style={{ fontSize: "10.5px", color: STUDIO_COLORS.muted }}>
                      ({sc.qslAvgShort}{" "}
                      <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                        {formatDecimal(item.avg, item.decimals)}
                      </IsoNum>
                      )
                    </span>
                  ) : null}
                </div>
              </div>

              <div
                dir="ltr"
                style={{
                  position: "relative",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  paddingTop: "2px",
                  paddingBottom: "2px",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: compact ? "5px" : "6px",
                    backgroundColor: STUDIO_COLORS.border,
                  }}
                >
                  {pctA > 0 ? (
                    <div
                      style={{
                        width: `${Math.max(4, pctA)}%`,
                        height: "100%",
                        backgroundColor: STUDIO_COLORS.maroon,
                      }}
                    />
                  ) : null}
                </div>
                <div
                  style={{
                    width: "100%",
                    height: compact ? "5px" : "6px",
                    backgroundColor: STUDIO_COLORS.border,
                  }}
                >
                  {pctB > 0 ? (
                    <div
                      style={{
                        width: `${Math.max(4, pctB)}%`,
                        height: "100%",
                        backgroundColor: STUDIO_COLORS.sand,
                      }}
                    />
                  ) : null}
                </div>
                {avgPct !== null ? (
                  <div
                    data-benchmark="qsl-avg"
                    style={{
                      position: "absolute",
                      top: "-1px",
                      bottom: "-1px",
                      left: `${avgPct}%`,
                      width: "2px",
                      backgroundColor: STUDIO_COLORS.ink,
                    }}
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Secondary Tactical Footer (Field Tilt, CS, Big Chances) */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "6px",
          paddingTop: "6px",
          borderTop: `1px solid ${STUDIO_COLORS.border}`,
          fontSize: compact ? "10.5px" : "11.5px",
          color: STUDIO_COLORS.muted,
        }}
      >
        <span>
          {sc.fieldTilt}:{" "}
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>{ftA}</IsoNum>
          {" / "}
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>{ftB}</IsoNum>
        </span>
        <span>
          {r.cleanSheets}:{" "}
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>{csA}</IsoNum>
          {" / "}
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>{csB}</IsoNum>
        </span>
        <span>
          {r.bigChancesPerMatch}:{" "}
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>{bcA}</IsoNum>
          {" / "}
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>{bcB}</IsoNum>
        </span>
      </div>
    </div>
  );
}

export const CompareCanvas = forwardRef<HTMLDivElement, CompareCanvasProps>(
  function CompareCanvas(
    {
      clubA,
      clubB,
      roundsProcessed,
      preset,
      locale,
      backgroundMode = "paper",
      leagueAverages = null,
    },
    ref,
  ) {
    const dims = EXPORT_PRESETS[preset];
    const dir = getDirection(locale);
    const isArabic = locale === "ar";
    const t = DICTIONARIES[locale];
    const r = t.compare.rows;
    const sc = t.studio.compare;
    const theme = getStudioSurfaceTheme(backgroundMode);

    const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
    const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;

    const nameA = getLocalizedText(clubA.name, locale);
    const nameB = getLocalizedText(clubB.name, locale);
    const refA = compareClubToRef(clubA);
    const refB = compareClubToRef(clubB);
    const abbrA = getClubAbbr(refA, locale);
    const abbrB = getClubAbbr(refB, locale);

    const autoInsight = generateClubCompareInsight(clubA, clubB, locale);
    const footerLeft = formatSeasonRoundFooter(locale, roundsProcessed);

    const intervalRows = buildIntervalRows(clubA, clubB);
    const hasIntervals =
      clubA.goal_events_matches_available > 0 ||
      clubB.goal_events_matches_available > 0;
    const maxIntervalVal = Math.max(
      1,
      ...intervalRows.flatMap((row) => [
        row.aFor,
        row.bAgainst,
        row.aAgainst,
        row.bFor,
      ]),
    );

    const intervalAttackTitle = formatIntervalPanelTitle(abbrA, abbrB, locale);
    const intervalDefenseTitle = formatIntervalPanelTitle(abbrB, abbrA, locale);

    const benchRatioA = getBenchRatio(clubA.bench);
    const benchRatioB = getBenchRatio(clubB.bench);

    const deltaColor = (val: number | null) => {
      if (val === null || Math.abs(val) < 0.05) return STUDIO_COLORS.muted;
      return val > 0 ? STUDIO_COLORS.positive : STUDIO_COLORS.negative;
    };

    const eyebrow = (
      <>
        {t.compare.eyebrow} · {t.compare.roundsProcessedPrefix}{" "}
        <IsoNum style={{ color: "#FFFFFF" }}>{roundsProcessed}</IsoNum>{" "}
        {t.compare.roundsProcessedSuffix}
      </>
    );

    const mirrorRow = (
      label: string,
      leftContent: React.ReactNode,
      rightContent: React.ReactNode,
      opts?: { paddingY?: number; labelWidth?: number; compact?: boolean },
    ) => (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `1fr ${opts?.labelWidth ?? 190}px 1fr`,
          alignItems: "center",
          gap: "12px",
          padding: `${opts?.paddingY ?? 7}px ${theme.isTransparent ? "12px" : "0px"}`,
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div style={{ textAlign: "start", minWidth: 0 }}>{leftContent}</div>
        <SectionHeading isArabic={isArabic} fontSize={opts?.compact ? 11.5 : 13}>
          {label}
        </SectionHeading>
        <div style={{ textAlign: "end", minWidth: 0 }}>{rightContent}</div>
      </div>
    );

    const renderRankBlock = (
      club: CompareClubVM,
      alignEnd: boolean,
      compact: boolean,
    ) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: alignEnd ? "flex-end" : "flex-start",
          gap: "2px",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
          <IsoNum
            style={{
              fontSize: compact ? "20px" : "24px",
              fontWeight: 700,
              color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              lineHeight: 1.05,
            }}
          >
            {`#${club.rank}`}
          </IsoNum>
          <span
            style={{
              fontSize: compact ? "14px" : "16px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
            }}
          >
            <IsoNum>{club.points}</IsoNum> {r.pointsShort}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "8px",
            fontSize: compact ? "11.5px" : "12.5px",
            color: STUDIO_COLORS.muted,
          }}
        >
          <span>
            {r.xptsShort}:{" "}
            {club.xpts !== null ? (
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {formatDecimal(club.xpts, 2)}
              </IsoNum>
            ) : (
              <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                {t.common.na}
              </span>
            )}
          </span>
          <span>
            {r.expectedRankShort}:{" "}
            {club.expected_rank !== null ? (
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {`#${club.expected_rank}`}
              </IsoNum>
            ) : (
              <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                {t.common.na}
              </span>
            )}
          </span>
          <span>
            {club.points_minus_xpts !== null ? (
              <IsoNum
                style={{
                  fontWeight: 700,
                  color: deltaColor(club.points_minus_xpts),
                }}
              >
                {formatSignedDecimal(club.points_minus_xpts, 2)}
              </IsoNum>
            ) : (
              <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                {t.common.na}
              </span>
            )}
          </span>
        </div>
      </div>
    );

    const renderQuotaAndYouthBlock = (
      club: CompareClubVM,
      alignEnd: boolean,
      compact: boolean,
    ) => {
      const u23Pct =
        club.youth?.u23MinutesSharePct !== null &&
        club.youth?.u23MinutesSharePct !== undefined
          ? formatPercent(club.youth.u23MinutesSharePct, 1)
          : t.common.na;
      const u23LocPct =
        club.youth?.u23LocalMinutesSharePct !== null &&
        club.youth?.u23LocalMinutesSharePct !== undefined
          ? formatPercent(club.youth.u23LocalMinutesSharePct, 1)
          : t.common.na;

      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            alignItems: alignEnd ? "flex-end" : "flex-start",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "8px",
              fontSize: compact ? "12px" : "13.5px",
              color: STUDIO_COLORS.muted,
            }}
          >
            <span>
              {r.quotaMinutesShare}:{" "}
              {club.qfa.quota_minutes_share_pct !== null ? (
                <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                  {formatPercent(club.qfa.quota_minutes_share_pct, 1)}
                </IsoNum>
              ) : (
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                  {t.common.na}
                </span>
              )}
            </span>
            <span>
              {r.quotaGiShare}:{" "}
              {club.qfa.quota_gi_share_pct !== null ? (
                <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                  {formatPercent(club.qfa.quota_gi_share_pct, 1)}
                </IsoNum>
              ) : (
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                  {t.common.na}
                </span>
              )}
            </span>
          </div>
          <div style={{ width: "100%" }}>
            <StackedQuotaMiniBar
              foreignPct={club.qfa.foreign_min_pct}
              talentedPct={club.qfa.talented_min_pct}
              localPct={club.qfa.local_min_pct}
            />
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: alignEnd ? "flex-end" : "flex-start",
              gap: "6px",
              fontSize: compact ? "11px" : "12px",
              color: STUDIO_COLORS.muted,
            }}
          >
            <span>
              {sc.u23MinutesPct}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {u23Pct}
              </IsoNum>
            </span>
            <span>·</span>
            <span>
              {sc.u23LocalMinutesPct}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                {u23LocPct}
              </IsoNum>
            </span>
          </div>
        </div>
      );
    };

    const renderBenchBlock = (
      club: CompareClubVM,
      ratio: number | null,
      alignEnd: boolean,
      compact: boolean,
    ) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: alignEnd ? "flex-end" : "flex-start",
          gap: "2px",
        }}
      >
        {club.bench ? (
          <>
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
              <IsoNum
                style={{
                  fontSize: compact ? "18px" : "22px",
                  fontWeight: 700,
                  color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
                }}
              >
                {club.bench.bench_goal_involvements}
              </IsoNum>
              <span style={{ fontSize: "11.5px", color: STUDIO_COLORS.muted }}>
                {r.giShort} (<IsoNum>{club.bench.bench_goals}</IsoNum>
                {r.goalsShort} · <IsoNum>{club.bench.bench_assists}</IsoNum>
                {r.assistsShort})
              </span>
            </div>
            <div style={{ fontSize: "11.5px", color: STUDIO_COLORS.muted }}>
              <IsoNum>{club.bench.bench_appearances}</IsoNum>{" "}
              {club.bench.bench_appearances <= 1
                ? r.benchAppsSingular
                : r.benchApps}{" "}
              ·{" "}
              {ratio !== null ? (
                <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                  {formatDecimal(ratio, 2)}
                </IsoNum>
              ) : (
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                  {t.common.na}
                </span>
              )}{" "}
              {r.benchPerApp}
            </div>
          </>
        ) : (
          <span style={{ fontSize: "15px", color: STUDIO_COLORS.muted }}>
            {t.common.na}
          </span>
        )}
      </div>
    );

    const renderGameStateBlock = (
      club: CompareClubVM,
      alignEnd: boolean,
      compact: boolean,
    ) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: alignEnd ? "flex-end" : "flex-start",
          gap: "2px",
          fontSize: compact ? "11.5px" : "13px",
          color: STUDIO_COLORS.muted,
        }}
      >
        {club.gameState ? (
          <>
            <div>
              {r.scoredFirst}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {club.gameState.scoredFirst}
              </IsoNum>{" "}
              ·{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {club.gameState.ptsAfterScoredFirst}
              </IsoNum>{" "}
              {r.pointsShort} (
              {club.gameState.ppmScoredFirst !== null ? (
                <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.positive }}>
                  {formatDecimal(club.gameState.ppmScoredFirst, 2)}
                </IsoNum>
              ) : (
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                  {t.common.na}
                </span>
              )}{" "}
              {r.ppmShort})
            </div>
            <div>
              {r.concededFirst}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {club.gameState.concededFirst}
              </IsoNum>{" "}
              ·{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {club.gameState.ptsAfterConcededFirst}
              </IsoNum>{" "}
              {r.pointsShort} (
              {club.gameState.ppmConcededFirst !== null ? (
                <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                  {formatDecimal(club.gameState.ppmConcededFirst, 2)}
                </IsoNum>
              ) : (
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                  {t.common.na}
                </span>
              )}{" "}
              {r.ppmShort})
            </div>
          </>
        ) : (
          <span style={{ fontSize: "15px", color: STUDIO_COLORS.muted }}>
            {t.common.na}
          </span>
        )}
      </div>
    );

    const baseRootStyle: React.CSSProperties = {
      width: `${dims.width}px`,
      height: `${dims.height}px`,
      position: "relative",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      fontFamily: bodyFont,
      backgroundColor: theme.rootBg,
      color: STUDIO_COLORS.ink,
      boxSizing: "border-box",
      borderTop: `4px solid ${STUDIO_COLORS.maroon}`,
      borderLeft: theme.isTransparent ? theme.rootBorder : undefined,
      borderRight: theme.isTransparent ? theme.rootBorder : undefined,
      borderBottom: theme.isTransparent ? theme.rootBorder : undefined,
      letterSpacing: isArabic ? "0px" : undefined,
      lineHeight: isArabic ? 1.4 : 1.3,
    };

    const matchupTitle = (
      baseTitleSize: number,
      minTitleSize: number,
      crestSize: number,
    ) => {
      const sizeA = getAdaptiveFontSize(nameA, baseTitleSize, minTitleSize, 10);
      const sizeB = getAdaptiveFontSize(nameB, baseTitleSize, minTitleSize, 10);
      return (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
            alignItems: "center",
            gap: "18px",
            padding: theme.isTransparent ? "8px 14px" : "0",
            borderRadius: theme.isTransparent ? "2px" : undefined,
            backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
            border: theme.isTransparent ? theme.panelBorder : "none",
          }}
        >
          <div
            style={{
              borderBottom: `3px solid ${STUDIO_COLORS.maroon}`,
              paddingBottom: "6px",
              textAlign: "start",
              minWidth: 0,
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <ClubCrest
              club={refA}
              locale={locale}
              size={crestSize}
              framed
              decorative
            />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: displayFont,
                  fontSize: `${sizeA}px`,
                  fontWeight: isArabic ? 700 : 600,
                  color: STUDIO_COLORS.ink,
                  lineHeight: 1.12,
                  whiteSpace: "nowrap",
                }}
              >
                {nameA}
              </div>
              <div
                style={{
                  fontSize: "12.5px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.maroon,
                  marginTop: "1px",
                }}
              >
                {abbrA}
              </div>
            </div>
          </div>

          <span
            style={{
              fontSize: "18px",
              fontWeight: 700,
              color: STUDIO_COLORS.muted,
              flexShrink: 0,
            }}
          >
            {t.common.vs}
          </span>

          <div
            style={{
              borderBottom: `3px solid ${STUDIO_COLORS.sand}`,
              paddingBottom: "6px",
              textAlign: "end",
              minWidth: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "12px",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: displayFont,
                  fontSize: `${sizeB}px`,
                  fontWeight: isArabic ? 700 : 600,
                  color: STUDIO_COLORS.ink,
                  lineHeight: 1.12,
                  whiteSpace: "nowrap",
                }}
              >
                {nameB}
              </div>
              <div
                style={{
                  fontSize: "12.5px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.muted,
                  marginTop: "1px",
                }}
              >
                {abbrB}
              </div>
            </div>
            <ClubCrest
              club={refB}
              locale={locale}
              size={crestSize}
              framed
              decorative
            />
          </div>
        </div>
      );
    };

    // ------------------------------------------------------------------
    // BROADCAST TV (1920x1080) : Asymmetric 7 / 5 Grid
    // ------------------------------------------------------------------
    if (preset === "broadcast") {
      return (
        <div
          ref={ref}
          dir={dir}
          lang={locale}
          style={{
            ...baseRootStyle,
            padding: "28px 54px",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <CanvasHeader
              eyebrow={eyebrow}
              endLabel={
                <IsoNum style={{ color: "#FAF8F5" }}>
                  {t.brand.seasonBadge}
                </IsoNum>
              }
              isArabic={isArabic}
              fontSize={19}
              paddingBottom={10}
              transparent={theme.isTransparent}
            />
            <AutoInsightBanner
              text={autoInsight}
              isArabic={isArabic}
              fontSize={19}
              compact
              transparent={theme.isTransparent}
            />
          </div>

          <div
            style={{
              flex: 1,
              display: "grid",
              gridTemplateColumns: "7fr 5fr",
              minHeight: 0,
            }}
          >
            {/* Start Column (7): Matchup Title, Monte Carlo Hero + Bars, Rank & Form, Dual sqxG Curve, 15-min Spells */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
                paddingInlineEnd: "36px",
                borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
                minWidth: 0,
              }}
            >
              {matchupTitle(38, 24, 50)}

              <MonteCarloHeroBlock
                clubA={clubA}
                clubB={clubB}
                locale={locale}
                isArabic={isArabic}
                panelBg={theme.panelBg}
                panelBorder={theme.panelBorder}
              />

              <div
                style={{
                  backgroundColor: theme.isTransparent
                    ? theme.panelBg
                    : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                }}
              >
                {mirrorRow(
                  r.rankVsXpts,
                  renderRankBlock(clubA, false, false),
                  renderRankBlock(clubB, true, false),
                  { paddingY: 6, labelWidth: 195 },
                )}
                {mirrorRow(
                  r.form,
                  <FormPips
                    form={clubA.form}
                    locale={locale}
                    size={24}
                    fontSize={12}
                    gap={5}
                  />,
                  <FormPips
                    form={clubB.form}
                    locale={locale}
                    size={24}
                    fontSize={12}
                    gap={5}
                  />,
                  { paddingY: 6, labelWidth: 195 },
                )}
              </div>

              <DualClubSqxgChart
                trendA={clubA.matchTrend}
                trendB={clubB.matchTrend}
                abbrA={abbrA}
                abbrB={abbrB}
                locale={locale}
                isArabic={isArabic}
                title={sc.sqxgTrendTitle}
                roundPrefix={t.club.xgTrend.roundPrefix}
                qslAvgLabel={sc.qslAvgShort}
                leagueAvgXg={leagueAverages?.xg_for_per_match ?? null}
                naLabel={t.common.na}
                panelBg={theme.panelBg}
                panelBorder={theme.panelBorder}
              />

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <SectionHeading isArabic={isArabic} fontSize={13}>
                  {r.intervalsTitle}
                </SectionHeading>
                {hasIntervals ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "20px",
                      padding: "9px 14px",
                      borderRadius: "2px",
                      border: theme.panelBorder,
                      backgroundColor: theme.panelBg,
                    }}
                  >
                    <IntervalPanel
                      title={intervalAttackTitle}
                      rows={intervalRows}
                      mode="aFor_bAgainst"
                      maxVal={maxIntervalVal}
                      isArabic={isArabic}
                      rowHeight={22}
                      compact
                    />
                    <IntervalPanel
                      title={intervalDefenseTitle}
                      rows={intervalRows}
                      mode="bFor_aAgainst"
                      maxVal={maxIntervalVal}
                      isArabic={isArabic}
                      rowHeight={22}
                      compact
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "16px",
                      borderRadius: "2px",
                      border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                      backgroundColor: theme.panelBg,
                      textAlign: "center",
                      color: STUDIO_COLORS.muted,
                    }}
                  >
                    {r.intervalsEmpty}
                  </div>
                )}
              </div>
            </div>

            {/* End Column (5): Key Benchmark Bars (Moy. QSL), Quota + Youth U23, Bench, Game State, Top 2 Players */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
                paddingInlineStart: "36px",
                minWidth: 0,
              }}
            >
              <KeyBenchmarkBarsBlock
                clubA={clubA}
                clubB={clubB}
                leagueAverages={leagueAverages}
                locale={locale}
                isArabic={isArabic}
                panelBg={theme.panelBg}
                panelBorder={theme.panelBorder}
              />

              <div
                style={{
                  padding: theme.isTransparent ? "10px 14px" : "0 0 10px 0",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                  backgroundColor: theme.isTransparent
                    ? theme.panelBg
                    : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderBottom: theme.isTransparent
                    ? theme.panelBorder
                    : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={13}>
                  {`${r.qfaQuota} · ${sc.youthU23Heading}`}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "18px",
                    marginTop: "8px",
                  }}
                >
                  {renderQuotaAndYouthBlock(clubA, false, false)}
                  {renderQuotaAndYouthBlock(clubB, true, false)}
                </div>
              </div>

              <div
                style={{
                  padding: theme.isTransparent ? "10px 14px" : "0 0 10px 0",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                  backgroundColor: theme.isTransparent
                    ? theme.panelBg
                    : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderBottom: theme.isTransparent
                    ? theme.panelBorder
                    : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={13}>
                  {r.benchImpact}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "18px",
                    marginTop: "8px",
                  }}
                >
                  {renderBenchBlock(clubA, benchRatioA, false, false)}
                  {renderBenchBlock(clubB, benchRatioB, true, false)}
                </div>
              </div>

              <div
                style={{
                  padding: theme.isTransparent ? "10px 14px" : "0 0 10px 0",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                  backgroundColor: theme.isTransparent
                    ? theme.panelBg
                    : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderBottom: theme.isTransparent
                    ? theme.panelBorder
                    : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={13}>
                  {r.gameState}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "18px",
                    marginTop: "8px",
                  }}
                >
                  {renderGameStateBlock(clubA, false, false)}
                  {renderGameStateBlock(clubB, true, false)}
                </div>
              </div>

              <div>
                <SectionHeading isArabic={isArabic} fontSize={13}>
                  {r.topPlayers}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "14px",
                    marginTop: "8px",
                  }}
                >
                  <TopPlayersColumn
                    players={clubA.topPlayers}
                    alignEnd={false}
                    locale={locale}
                    compact
                    panelBg={theme.panelBg}
                    panelBorder={theme.panelBorder}
                  />
                  <TopPlayersColumn
                    players={clubB.topPlayers}
                    alignEnd
                    locale={locale}
                    compact
                    panelBg={theme.panelBg}
                    panelBorder={theme.panelBorder}
                  />
                </div>
              </div>
            </div>
          </div>

          <CanvasFooter
            text={footerLeft}
            fontSize={14.5}
            transparent={theme.isTransparent}
          />
        </div>
      );
    }

    // ------------------------------------------------------------------
    // SOCIAL (1080x1350) : Portrait Mirrored Pre-Match Sheet
    // ------------------------------------------------------------------
    return (
      <div
        ref={ref}
        dir={dir}
        lang={locale}
        style={{
          ...baseRootStyle,
          padding: "24px 42px",
          gap: "9px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
          <CanvasHeader
            eyebrow={eyebrow}
            endLabel={
              <IsoNum style={{ color: "#FAF8F5" }}>
                {t.brand.seasonBadge}
              </IsoNum>
            }
            isArabic={isArabic}
            fontSize={16.5}
            paddingBottom={8}
            transparent={theme.isTransparent}
          />
          <AutoInsightBanner
            text={autoInsight}
            isArabic={isArabic}
            fontSize={16}
            compact
            transparent={theme.isTransparent}
          />
        </div>

        {matchupTitle(34, 22, 44)}

        {/* Monte Carlo Hero (Title % + Top 3 % visual bars) */}
        <MonteCarloHeroBlock
          clubA={clubA}
          clubB={clubB}
          locale={locale}
          isArabic={isArabic}
          compact
          panelBg={theme.panelBg}
          panelBorder={theme.panelBorder}
        />

        {/* Rank / xPTS + Form */}
        <div
          style={{
            borderTop: `1px solid ${STUDIO_COLORS.border}`,
            backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
            border: theme.isTransparent ? theme.panelBorder : undefined,
            borderRadius: theme.isTransparent ? "2px" : undefined,
          }}
        >
          {mirrorRow(
            r.rankVsXpts,
            renderRankBlock(clubA, false, true),
            renderRankBlock(clubB, true, true),
            { paddingY: 6, labelWidth: 165, compact: true },
          )}
          {mirrorRow(
            r.form,
            <FormPips
              form={clubA.form}
              locale={locale}
              size={21}
              fontSize={11}
              gap={4}
            />,
            <FormPips
              form={clubB.form}
              locale={locale}
              size={21}
              fontSize={11}
              gap={4}
            />,
            { paddingY: 6, labelWidth: 165, compact: true },
          )}
        </div>

        {/* Visual Data Spread: Dual Club sqxG Curve (Left) | Key Stats with Moy. QSL markers (Right) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.08fr 0.92fr",
            gap: "12px",
            alignItems: "stretch",
          }}
        >
          <DualClubSqxgChart
            trendA={clubA.matchTrend}
            trendB={clubB.matchTrend}
            abbrA={abbrA}
            abbrB={abbrB}
            locale={locale}
            isArabic={isArabic}
            title={sc.sqxgTrendTitle}
            roundPrefix={t.club.xgTrend.roundPrefix}
            qslAvgLabel={sc.qslAvgShort}
            leagueAvgXg={leagueAverages?.xg_for_per_match ?? null}
            naLabel={t.common.na}
            panelBg={theme.panelBg}
            panelBorder={theme.panelBorder}
            compact
          />
          <KeyBenchmarkBarsBlock
            clubA={clubA}
            clubB={clubB}
            leagueAverages={leagueAverages}
            locale={locale}
            isArabic={isArabic}
            compact
            panelBg={theme.panelBg}
            panelBorder={theme.panelBorder}
          />
        </div>

        {/* 15-min Spells with real club abbreviations */}
        <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
          <SectionHeading isArabic={isArabic} fontSize={12.5}>
            {r.intervalsTitle}
          </SectionHeading>
          {hasIntervals ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "18px",
                padding: "8px 12px",
                borderRadius: "2px",
                border: theme.panelBorder,
                backgroundColor: theme.panelBg,
              }}
            >
              <IntervalPanel
                title={intervalAttackTitle}
                rows={intervalRows}
                mode="aFor_bAgainst"
                maxVal={maxIntervalVal}
                isArabic={isArabic}
                rowHeight={20}
                compact
              />
              <IntervalPanel
                title={intervalDefenseTitle}
                rows={intervalRows}
                mode="bFor_aAgainst"
                maxVal={maxIntervalVal}
                isArabic={isArabic}
                rowHeight={20}
                compact
              />
            </div>
          ) : (
            <div
              style={{
                padding: "14px",
                borderRadius: "2px",
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                backgroundColor: theme.panelBg,
                textAlign: "center",
                fontSize: "13px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {r.intervalsEmpty}
            </div>
          )}
        </div>

        {/* Quota QFA 5+2 + U23 Youth, Bench, Game State */}
        <div
          style={{
            borderTop: `1px solid ${STUDIO_COLORS.border}`,
            backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
            border: theme.isTransparent ? theme.panelBorder : undefined,
            borderRadius: theme.isTransparent ? "2px" : undefined,
          }}
        >
          {mirrorRow(
            `${r.qfaQuota} · U23`,
            renderQuotaAndYouthBlock(clubA, false, true),
            renderQuotaAndYouthBlock(clubB, true, true),
            { paddingY: 6, labelWidth: 165, compact: true },
          )}
          {mirrorRow(
            r.benchImpact,
            renderBenchBlock(clubA, benchRatioA, false, true),
            renderBenchBlock(clubB, benchRatioB, true, true),
            { paddingY: 6, labelWidth: 165, compact: true },
          )}
          {mirrorRow(
            r.gameState,
            renderGameStateBlock(clubA, false, true),
            renderGameStateBlock(clubB, true, true),
            { paddingY: 6, labelWidth: 165, compact: true },
          )}
        </div>

        {/* Top 2 Decisive Players */}
        <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
          <SectionHeading isArabic={isArabic} fontSize={12.5}>
            {r.topPlayers}
          </SectionHeading>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "14px",
            }}
          >
            <TopPlayersColumn
              players={clubA.topPlayers}
              alignEnd={false}
              locale={locale}
              compact
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
            <TopPlayersColumn
              players={clubB.topPlayers}
              alignEnd
              locale={locale}
              compact
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
          </div>
        </div>

        <CanvasFooter
          text={footerLeft}
          fontSize={13.5}
          paddingTop={7}
          transparent={theme.isTransparent}
        />
      </div>
    );
  },
);
