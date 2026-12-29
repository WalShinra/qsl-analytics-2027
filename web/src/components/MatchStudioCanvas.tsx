"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import {
  AutoInsightBanner,
  CanvasFooter,
  CanvasHeader,
  IsoNum,
  MirrorBar,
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
  generateMatchInsight,
  getAdaptiveFontSize,
} from "@/lib/auto-insight";
import {
  formatDateTime,
  formatDecimal,
  formatPercent,
  getDirection,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import type {
  ClubRef,
  EnrichedGoalEvent,
  Locale,
  MatchCard,
  MatchLineupPlayer,
  MatchTeamQuotaSummary,
} from "@/lib/types";

export type StudioFormat = ExportPresetId;
export const STUDIO_DIMENSIONS = EXPORT_PRESETS;

export interface MatchStudioCanvasProps {
  match: MatchCard | null;
  format: ExportPresetId;
  locale: Locale;
  backgroundMode?: ExportBackgroundMode;
}

function getGoalPositionPct(goal: EnrichedGoalEvent): number {
  const effectiveMin = Math.min(
    95,
    Math.max(2, goal.minute + (goal.extra_minute ? 1 : 0)),
  );
  return (effectiveMin / 95) * 100;
}

function SectionLabel({
  children,
  isArabic,
  endContent,
  fontSize = 17,
}: {
  children: React.ReactNode;
  isArabic: boolean;
  endContent?: React.ReactNode;
  fontSize?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
      }}
    >
      <span
        style={{
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          color: STUDIO_COLORS.ink,
          letterSpacing: isArabic ? "0px" : "0.06em",
          textTransform: isArabic ? "none" : "uppercase",
        }}
      >
        {children}
      </span>
      {endContent}
    </div>
  );
}

interface MatchMvpInfo {
  player: MatchLineupPlayer;
  club: ClubRef;
  isHome: boolean;
}

function resolveMatchMvp(match: MatchCard): MatchMvpInfo | null {
  if (!match.lineups?.available) return null;
  const candidates: MatchMvpInfo[] = [];
  for (const p of match.lineups.home?.starters ?? []) {
    if (typeof p.rating === "number" && Number.isFinite(p.rating)) {
      candidates.push({ player: p, club: match.home_team, isHome: true });
    }
  }
  for (const p of match.lineups.away?.starters ?? []) {
    if (typeof p.rating === "number" && Number.isFinite(p.rating)) {
      candidates.push({ player: p, club: match.away_team, isHome: false });
    }
  }
  if (candidates.length === 0) return null;
  const bestIds = new Set(match.lineups.best_rating_player_ids ?? []);
  candidates.sort(
    (a, b) =>
      (b.player.rating ?? -1) - (a.player.rating ?? -1) ||
      Number(bestIds.has(b.player.player_id)) -
        Number(bestIds.has(a.player.player_id)) ||
      b.player.goals + b.player.assists - (a.player.goals + a.player.assists) ||
      b.player.minutes_played - a.player.minutes_played,
  );
  return candidates[0] ?? null;
}

function parseFormationCounts(formation: string | null | undefined): number[] {
  if (!formation) return [];
  const nums = formation
    .split(/[^0-9]+/)
    .map((p) => Number.parseInt(p, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return [];
  const sum = nums.reduce((a, b) => a + b, 0);
  return sum === 10 ? [1, ...nums] : nums;
}

function computeMiniDots(
  starters: readonly MatchLineupPlayer[] | undefined,
  formation: string | null | undefined,
  side: "home" | "away",
  pw: number,
  ph: number,
  px: number,
  py: number,
): Array<{ x: number; y: number }> {
  const dots: Array<{ x: number; y: number }> = [];
  const halfW = pw / 2;

  // Prefer real position_line / field_side coordinates when present
  if (
    starters &&
    starters.length >= 7 &&
    starters.every((p) => typeof p.position_line === "number")
  ) {
    const lines = [
      ...new Set(starters.map((p) => p.position_line as number)),
    ].sort((a, b) => a - b);
    const k = Math.max(lines.length, 2);
    const byLine = new Map<number, MatchLineupPlayer[]>();
    for (const p of starters) {
      const l = p.position_line as number;
      const arr = byLine.get(l) ?? [];
      arr.push(p);
      byLine.set(l, arr);
    }
    for (const l of lines) {
      const row = byLine.get(l) ?? [];
      const li = lines.indexOf(l);
      const depthFrac = 0.1 + (li / (k - 1)) * 0.78;
      row.forEach((p, idx) => {
        const yFrac =
          typeof p.field_side === "number" && Number.isFinite(p.field_side)
            ? 0.12 + (Math.max(0, Math.min(100, p.field_side)) / 100) * 0.76
            : row.length === 1
              ? 0.5
              : 0.16 + (idx / (row.length - 1)) * 0.68;
        const x =
          side === "home"
            ? px + depthFrac * halfW
            : px + pw - depthFrac * halfW;
        const y = side === "home" ? py + yFrac * ph : py + (1 - yFrac) * ph;
        dots.push({ x, y });
      });
    }
    return dots;
  }

  // Fallback to parsed formation rows (e.g. 4-2-3-1)
  const counts = parseFormationCounts(formation);
  if (counts.length === 0) return [];
  const k = Math.max(counts.length, 2);
  counts.forEach((count, li) => {
    const depthFrac = 0.1 + (li / (k - 1)) * 0.78;
    for (let i = 0; i < count; i += 1) {
      const yFrac =
        count === 1 ? 0.5 : 0.16 + (i / (count - 1)) * 0.68;
      const x =
        side === "home"
          ? px + depthFrac * halfW
          : px + pw - depthFrac * halfW;
      const y = py + yFrac * ph;
      dots.push({ x, y });
    }
  });
  return dots;
}

function MiniFormationsAndMvpBlock({
  match,
  locale,
  isArabic,
  compact = false,
  panelBg,
  panelBorder,
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const t = DICTIONARIES[locale];
  const na = t.common.na;
  const homeForm = match.lineups?.home?.formation ?? match.formation_home ?? null;
  const awayForm = match.lineups?.away?.formation ?? match.formation_away ?? null;
  const mvp = resolveMatchMvp(match);

  const W = 440;
  const H = compact ? 156 : 196;
  const px = 12;
  const py = 12;
  const pw = W - 24;
  const ph = H - 24;

  const homeDots = computeMiniDots(
    match.lineups?.home?.starters,
    homeForm,
    "home",
    pw,
    ph,
    px,
    py,
  );
  const awayDots = computeMiniDots(
    match.lineups?.away?.starters,
    awayForm,
    "away",
    pw,
    ph,
    px,
    py,
  );
  const hasFormations = homeDots.length > 0 || awayDots.length > 0;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: compact ? "1.35fr 0.95fr" : "1.45fr 1fr",
        gap: compact ? "14px" : "20px",
        alignItems: "stretch",
      }}
    >
      {/* Mini head-to-head tactical formation SVG */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: compact ? "6px" : "8px",
          padding: compact ? "10px 12px" : "12px 16px",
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
              fontSize: compact ? "13px" : "15px",
              fontWeight: 700,
              color: STUDIO_COLORS.ink,
              textTransform: isArabic ? "none" : "uppercase",
              letterSpacing: isArabic ? "0px" : "0.05em",
            }}
          >
            {t.studio.match.formationsTitle}
          </span>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: compact ? "14px" : "16px",
              fontWeight: 700,
            }}
          >
            <IsoNum style={{ color: STUDIO_COLORS.maroon }}>
              {homeForm ?? na}
            </IsoNum>
            <span style={{ color: STUDIO_COLORS.muted, fontSize: "12px" }}>
              {t.common.vs}
            </span>
            <IsoNum style={{ color: STUDIO_COLORS.sand }}>
              {awayForm ?? na}
            </IsoNum>
          </div>
        </div>

        <div dir="ltr" style={{ width: "100%", flex: 1, display: "flex", alignItems: "center" }}>
          {hasFormations ? (
            <svg
              viewBox={`0 0 ${W} ${H}`}
              style={{ display: "block", width: "100%", height: "auto" }}
            >
              <rect x={0} y={0} width={W} height={H} fill="#FAF8F5" rx={2} />
              <rect
                x={px}
                y={py}
                width={pw}
                height={ph}
                fill="#FFFFFF"
                stroke="#D2C9BE"
                strokeWidth={1.2}
              />
              {/* Pitch markings below player dots */}
              <g fill="none" stroke="#E6E0D8" strokeWidth={1.1}>
                <line x1={px + pw / 2} y1={py} x2={px + pw / 2} y2={py + ph} />
                <circle cx={px + pw / 2} cy={py + ph / 2} r={compact ? 22 : 28} />
                <rect
                  x={px}
                  y={py + ph * 0.22}
                  width={pw * 0.15}
                  height={ph * 0.56}
                />
                <rect
                  x={px + pw * 0.85}
                  y={py + ph * 0.22}
                  width={pw * 0.15}
                  height={ph * 0.56}
                />
              </g>
              {/* Home players (#8A1538) */}
              {homeDots.map((d, idx) => (
                <circle
                  key={`hd-${idx}`}
                  cx={d.x}
                  cy={d.y}
                  r={compact ? 6.5 : 7.5}
                  fill={STUDIO_COLORS.maroon}
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                />
              ))}
              {/* Away players (#B8935A) */}
              {awayDots.map((d, idx) => (
                <circle
                  key={`ad-${idx}`}
                  cx={d.x}
                  cy={d.y}
                  r={compact ? 6.5 : 7.5}
                  fill={STUDIO_COLORS.sand}
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                />
              ))}
            </svg>
          ) : (
            <div
              style={{
                width: "100%",
                padding: compact ? "22px 10px" : "34px 12px",
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                borderRadius: "2px",
                textAlign: "center",
                fontSize: "14px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {t.matchStudio.lineups.unavailable}
            </div>
          )}
        </div>
      </div>

      {/* Match MVP Box */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "8px",
          padding: compact ? "12px 14px" : "16px 18px",
          borderRadius: "2px",
          border: panelBorder,
          borderInlineStart: `4px solid ${STUDIO_COLORS.maroon}`,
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
              fontSize: compact ? "13px" : "15px",
              fontWeight: 700,
              color: STUDIO_COLORS.maroon,
              textTransform: isArabic ? "none" : "uppercase",
              letterSpacing: isArabic ? "0px" : "0.05em",
            }}
          >
            {t.studio.match.mvpLabel}
          </span>
          {mvp ? (
            <ClubCrest
              club={mvp.club}
              locale={locale}
              size={compact ? 24 : 30}
              framed={false}
              decorative
            />
          ) : null}
        </div>

        {mvp ? (
          <>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif,
                  fontSize: `${getAdaptiveFontSize(
                    getPlayerDisplayName(mvp.player.name, mvp.player.name_ar, locale, na),
                    compact ? 24 : 30,
                    compact ? 17 : 21,
                    14,
                  )}px`,
                  fontWeight: 700,
                  color: STUDIO_COLORS.ink,
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                }}
              >
                <bdi>
                  {getPlayerDisplayName(
                    mvp.player.name,
                    mvp.player.name_ar,
                    locale,
                    na,
                  )}
                </bdi>
              </div>
              <div
                style={{
                  marginTop: "4px",
                  fontSize: compact ? "13px" : "15px",
                  fontWeight: 600,
                  color: STUDIO_COLORS.muted,
                }}
              >
                {getLocalizedText(mvp.club.name, locale)}
                {mvp.player.goals > 0 || mvp.player.assists > 0 ? (
                  <>
                    {" · "}
                    <IsoNum style={{ color: STUDIO_COLORS.ink, fontWeight: 700 }}>
                      {`${mvp.player.goals}${t.compare.rows.goalsShort} ${mvp.player.assists}${t.compare.rows.assistsShort}`}
                    </IsoNum>
                  </>
                ) : null}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                paddingTop: "8px",
                borderTop: `1px solid ${STUDIO_COLORS.border}`,
              }}
            >
              <span
                style={{
                  fontSize: compact ? "13px" : "14px",
                  color: STUDIO_COLORS.muted,
                  fontWeight: 600,
                }}
              >
                {t.player.ratingLabel}
              </span>
              <IsoNum
                style={{
                  fontSize: compact ? "32px" : "40px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.maroon,
                  lineHeight: 1,
                }}
              >
                {mvp.player.rating !== null ? formatDecimal(mvp.player.rating, 1) : na}
              </IsoNum>
            </div>
          </>
        ) : (
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: 700,
              color: STUDIO_COLORS.muted,
              fontFamily: STUDIO_FONTS.mono,
            }}
          >
            {na}
          </div>
        )}
      </div>
    </div>
  );
}

function GoalTimelineBlock({
  match,
  locale,
  isArabic,
  maxPerSide = 3,
  compact = false,
  panelBg,
  panelBorder,
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  maxPerSide?: number;
  compact?: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const c = DICTIONARIES[locale].matchStudio.card;
  const homeGoals = match.goals.filter((g) => g.team_id === match.home_team.id);
  const awayGoals = match.goals.filter((g) => g.team_id === match.away_team.id);
  const hasAnyScore = (match.score.home ?? 0) + (match.score.away ?? 0) > 0;
  const visibleHome = homeGoals.slice(0, maxPerSide);
  const visibleAway = awayGoals.slice(0, maxPerSide);
  const hiddenHome = homeGoals.length - visibleHome.length;
  const hiddenAway = awayGoals.length - visibleAway.length;

  const renderGoalRow = (
    g: EnrichedGoalEvent,
    color: string,
    alignEnd: boolean,
    idx: number,
  ) => (
    <div
      key={`${g.team_id}-${g.minute}-${idx}`}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: alignEnd ? "flex-end" : "flex-start",
        gap: "8px",
        padding: compact ? "5px 10px" : "7px 12px",
        borderRadius: "2px",
        backgroundColor: panelBg,
        border: panelBorder,
        fontSize: compact ? "15px" : "17px",
      }}
    >
      <span
        style={{
          width: "8px",
          height: "8px",
          backgroundColor: color,
          flexShrink: 0,
        }}
      />
      <IsoNum
        style={{
          fontWeight: 700,
          color: STUDIO_COLORS.maroon,
          fontSize: compact ? "15px" : "17px",
          flexShrink: 0,
        }}
      >
        {g.display_minute}
      </IsoNum>
      <bdi
        style={{
          color: STUDIO_COLORS.ink,
          fontWeight: 600,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {getPlayerDisplayName(
          g.scorer_name,
          g.scorer_name_ar,
          locale,
          DICTIONARIES[locale].common.na,
        )}
      </bdi>
      {g.is_penalty ? (
        <span
          style={{
            padding: "1px 5px",
            borderRadius: "2px",
            border: `1px solid ${STUDIO_COLORS.sand}`,
            color: STUDIO_COLORS.ink,
            fontSize: "12px",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {c.penaltyTag}
        </span>
      ) : null}
      {g.is_own_goal ? (
        <span
          style={{
            padding: "1px 5px",
            borderRadius: "2px",
            border: `1px solid ${STUDIO_COLORS.negative}`,
            color: STUDIO_COLORS.negative,
            fontSize: "12px",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {c.ownGoalTag}
        </span>
      ) : null}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? "8px" : "10px" }}>
      <SectionLabel
        isArabic={isArabic}
        fontSize={compact ? 16 : 17}
        endContent={
          <span
            dir="ltr"
            style={{
              display: "inline-flex",
              gap: "10px",
              fontSize: "13px",
              color: STUDIO_COLORS.muted,
              fontWeight: 600,
              unicodeBidi: "isolate",
            }}
          >
            <IsoNum>0&apos;</IsoNum>
            <span>·</span>
            <IsoNum>45&apos;</IsoNum>
            <span>·</span>
            <IsoNum>90&apos;+</IsoNum>
          </span>
        }
      >
        {c.goalTimeline}
      </SectionLabel>

      {/* Time track stays universally LTR (0' -> 90'+) */}
      <div
        dir="ltr"
        style={{
          position: "relative",
          height: compact ? "30px" : "34px",
          borderRadius: "2px",
          backgroundColor: panelBg,
          border: panelBorder,
          display: "flex",
          alignItems: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "20px",
            right: "20px",
            height: "1px",
            backgroundColor: STUDIO_COLORS.borderStrong,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "5px",
            bottom: "5px",
            width: "2px",
            backgroundColor: STUDIO_COLORS.sand,
          }}
        />
        {match.goals.map((g, idx) => {
          const isHome = g.team_id === match.home_team.id;
          const pct = getGoalPositionPct(g);
          const color = isHome ? STUDIO_COLORS.maroon : STUDIO_COLORS.sand;
          return (
            <div
              key={`marker-${g.minute}-${idx}`}
              style={{
                position: "absolute",
                left: `calc(20px + (100% - 40px) * ${pct / 100})`,
                top: isHome ? "4px" : compact ? "14px" : "17px",
                width: "11px",
                height: "11px",
                marginLeft: "-5.5px",
                backgroundColor: color,
                border: `2px solid ${STUDIO_COLORS.surface}`,
              }}
            />
          );
        })}
      </div>

      {match.goals.length === 0 ? (
        <div
          style={{
            padding: "12px",
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: panelBg,
            textAlign: "center",
            fontSize: "15px",
            color: STUDIO_COLORS.muted,
            fontWeight: 500,
          }}
        >
          {hasAnyScore ? c.goalsUnavailable : c.noGoals}
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              minWidth: 0,
            }}
          >
            {visibleHome.map((g, i) =>
              renderGoalRow(g, STUDIO_COLORS.maroon, false, i),
            )}
            {hiddenHome > 0 ? (
              <div
                style={{
                  fontSize: "13px",
                  color: STUDIO_COLORS.muted,
                  fontWeight: 600,
                  padding: "0 4px",
                }}
              >
                <IsoNum>{`+${hiddenHome}`}</IsoNum> {c.moreGoals}
              </div>
            ) : null}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              minWidth: 0,
            }}
          >
            {visibleAway.map((g, i) =>
              renderGoalRow(g, STUDIO_COLORS.sand, true, i),
            )}
            {hiddenAway > 0 ? (
              <div
                style={{
                  fontSize: "13px",
                  color: STUDIO_COLORS.muted,
                  fontWeight: 600,
                  padding: "0 4px",
                  textAlign: "end",
                }}
              >
                <IsoNum>{`+${hiddenAway}`}</IsoNum> {c.moreGoals}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

function ProbabilitiesBlock({
  match,
  locale,
  isArabic,
  compact = false,
  panelBg,
  panelBorder,
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const t = DICTIONARIES[locale];
  const c = t.matchStudio.card;
  const outcome = match.expected_outcome;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <SectionLabel
        isArabic={isArabic}
        fontSize={compact ? 15 : 17}
        endContent={
          <span
            style={{
              fontSize: "13px",
              color: STUDIO_COLORS.muted,
              fontWeight: 500,
            }}
          >
            {c.probabilitiesNote}
          </span>
        }
      >
        {c.probabilitiesTitle}
      </SectionLabel>

      {outcome ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "9px",
            padding: compact ? "10px 14px" : "12px 16px",
            borderRadius: "2px",
            border: panelBorder,
            backgroundColor: panelBg,
          }}
        >
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "9px",
              gap: "2px",
              backgroundColor: STUDIO_COLORS.border,
            }}
          >
            <div
              style={{
                width: `${Math.max(0, outcome.win_prob_home * 100)}%`,
                height: "100%",
                backgroundColor: STUDIO_COLORS.maroon,
              }}
            />
            <div
              style={{
                width: `${Math.max(0, outcome.draw_prob * 100)}%`,
                height: "100%",
                backgroundColor: STUDIO_COLORS.borderStrong,
              }}
            />
            <div
              style={{
                width: `${Math.max(0, outcome.win_prob_away * 100)}%`,
                height: "100%",
                backgroundColor: STUDIO_COLORS.sand,
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: "10px",
              alignItems: "baseline",
            }}
          >
            <div style={{ textAlign: "start" }}>
              <div style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                {c.winProb} ({c.homeTag})
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "8px",
                  marginTop: "2px",
                }}
              >
                <IsoNum
                  style={{
                    fontSize: compact ? "20px" : "23px",
                    fontWeight: 700,
                    color: STUDIO_COLORS.maroon,
                  }}
                >
                  {formatPercent(outcome.win_prob_home * 100, 1)}
                </IsoNum>
                <span style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                  {c.xpts}{" "}
                  <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                    {formatDecimal(outcome.xpts_home, 2)}
                  </IsoNum>
                </span>
              </div>
            </div>

            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                {c.drawProb}
              </div>
              <IsoNum
                style={{
                  fontSize: compact ? "20px" : "23px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.ink,
                  marginTop: "2px",
                }}
              >
                {formatPercent(outcome.draw_prob * 100, 1)}
              </IsoNum>
            </div>

            <div style={{ textAlign: "end" }}>
              <div style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                {c.winProb} ({c.awayTag})
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "flex-end",
                  gap: "8px",
                  marginTop: "2px",
                }}
              >
                <span style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                  {c.xpts}{" "}
                  <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                    {formatDecimal(outcome.xpts_away, 2)}
                  </IsoNum>
                </span>
                <IsoNum
                  style={{
                    fontSize: compact ? "20px" : "23px",
                    fontWeight: 700,
                    color: STUDIO_COLORS.ink,
                  }}
                >
                  {formatPercent(outcome.win_prob_away * 100, 1)}
                </IsoNum>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: "14px 16px",
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: panelBg,
            textAlign: "center",
            fontSize: "15px",
            color: STUDIO_COLORS.muted,
            fontWeight: 500,
          }}
        >
          {t.studio.match.sqxgUnavailable}
        </div>
      )}
    </div>
  );
}

function QuotaTeamRow({
  club,
  locale,
  teamLabel,
  summary,
}: {
  club: ClubRef;
  locale: Locale;
  teamLabel: string;
  summary: MatchTeamQuotaSummary;
}) {
  const total =
    summary.foreign_minutes +
    summary.talented_minutes +
    summary.local_minutes;
  const fPct = total > 0 ? (summary.foreign_minutes / total) * 100 : 0;
  const tPct = total > 0 ? (summary.talented_minutes / total) * 100 : 0;
  const lPct = total > 0 ? (summary.local_minutes / total) * 100 : 0;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "150px 1fr 210px",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "15px",
          fontWeight: 700,
          color: STUDIO_COLORS.ink,
          minWidth: 0,
        }}
      >
        <ClubCrest
          club={club}
          locale={locale}
          size={20}
          framed={false}
          decorative
        />
        <span style={{ whiteSpace: "nowrap" }}>{teamLabel}</span>
      </span>

      <div
        style={{
          display: "flex",
          width: "100%",
          height: "8px",
          gap: "2px",
          backgroundColor: STUDIO_COLORS.border,
        }}
      >
        {fPct > 0 ? (
          <div
            style={{
              width: `${fPct}%`,
              height: "100%",
              backgroundColor: STUDIO_COLORS.ink,
            }}
          />
        ) : null}
        {tPct > 0 ? (
          <div
            style={{
              width: `${tPct}%`,
              height: "100%",
              backgroundColor: STUDIO_COLORS.sand,
            }}
          />
        ) : null}
        {lPct > 0 ? (
          <div
            style={{
              width: `${lPct}%`,
              height: "100%",
              backgroundColor: STUDIO_COLORS.maroon,
            }}
          />
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: "7px",
          fontSize: "14px",
          color: STUDIO_COLORS.muted,
          whiteSpace: "nowrap",
        }}
      >
        <IsoNum style={{ color: STUDIO_COLORS.ink, fontWeight: 700 }}>
          {`${summary.foreign_minutes}'`}
        </IsoNum>
        <span>·</span>
        <IsoNum style={{ color: STUDIO_COLORS.ink, fontWeight: 700 }}>
          {`${summary.talented_minutes}'`}
        </IsoNum>
        <span>·</span>
        <IsoNum style={{ color: STUDIO_COLORS.maroon, fontWeight: 700 }}>
          {`${summary.local_minutes}'`}
        </IsoNum>
      </div>
    </div>
  );
}

function QuotaBand({
  match,
  locale,
  isArabic,
  compact = false,
  panelBg,
  panelBorder,
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
  panelBg: string;
  panelBorder: string;
}) {
  const c = DICTIONARIES[locale].matchStudio.card;
  const q = match.qfa_quota_match;
  const homeShort = getLocalizedText(
    match.home_team.short_name ?? match.home_team.name,
    locale,
  );
  const awayShort = getLocalizedText(
    match.away_team.short_name ?? match.away_team.name,
    locale,
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
      <SectionLabel
        isArabic={isArabic}
        fontSize={compact ? 15 : 16}
        endContent={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "12px",
              color: STUDIO_COLORS.muted,
              fontWeight: 500,
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  backgroundColor: STUDIO_COLORS.ink,
                }}
              />
              {c.quotaForeign}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  backgroundColor: STUDIO_COLORS.sand,
                }}
              />
              {c.quotaTalented}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  backgroundColor: STUDIO_COLORS.maroon,
                }}
              />
              {c.quotaLocal}
            </span>
          </div>
        }
      >
        {c.quotaBandTitle}
      </SectionLabel>

      {q.available && q.home && q.away ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            padding: compact ? "9px 14px" : "11px 16px",
            borderRadius: "2px",
            border: panelBorder,
            backgroundColor: panelBg,
          }}
        >
          <QuotaTeamRow
            club={match.home_team}
            locale={locale}
            teamLabel={homeShort}
            summary={q.home}
          />
          <QuotaTeamRow
            club={match.away_team}
            locale={locale}
            teamLabel={awayShort}
            summary={q.away}
          />
        </div>
      ) : (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: panelBg,
            textAlign: "center",
            fontSize: "14px",
            color: STUDIO_COLORS.muted,
          }}
        >
          {c.quotaUnavailable}
        </div>
      )}
    </div>
  );
}

export const MatchStudioCanvas = forwardRef<
  HTMLDivElement,
  MatchStudioCanvasProps
>(function MatchStudioCanvas(
  { match, format, locale, backgroundMode = "paper" },
  ref,
) {
  const dims = EXPORT_PRESETS[format];
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const c = t.matchStudio.card;
  const theme = getStudioSurfaceTheme(backgroundMode);

  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;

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
    borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
    borderLeft: theme.isTransparent ? theme.rootBorder : undefined,
    borderRight: theme.isTransparent ? theme.rootBorder : undefined,
    borderBottom: theme.isTransparent ? theme.rootBorder : undefined,
    letterSpacing: isArabic ? "0px" : undefined,
    lineHeight: isArabic ? 1.4 : 1.3,
  };

  if (!match) {
    return (
      <div
        ref={ref}
        dir={dir}
        lang={locale}
        style={{
          ...baseRootStyle,
          padding: format === "social" ? "48px 56px" : "40px 60px",
        }}
      >
        <CanvasHeader
          eyebrow={c.eyebrow}
          endLabel={
            <IsoNum style={{ color: STUDIO_COLORS.muted }}>
              {`${dims.width}×${dims.height}`}
            </IsoNum>
          }
          isArabic={isArabic}
          transparent={theme.isTransparent}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: "18px",
            padding: "56px",
            borderRadius: "4px",
            border: theme.panelBorder,
            borderTop: `4px solid ${STUDIO_COLORS.maroon}`,
            backgroundColor: theme.panelBg,
          }}
        >
          <span
            style={{
              fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
              fontSize: isArabic ? "48px" : "80px",
              fontWeight: 700,
              color: STUDIO_COLORS.muted,
            }}
          >
            {t.common.na}
          </span>
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "38px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
            }}
          >
            {t.matchStudio.unavailable.title}
          </div>
          <div
            style={{
              fontSize: "20px",
              color: STUDIO_COLORS.muted,
              maxWidth: "740px",
            }}
          >
            {t.matchStudio.unavailable.body}
          </div>
        </div>

        <CanvasFooter
          text={formatSeasonRoundFooter(locale)}
          transparent={theme.isTransparent}
        />
      </div>
    );
  }

  const homeName = getLocalizedText(match.home_team.name, locale);
  const awayName = getLocalizedText(match.away_team.name, locale);
  const naLabel = t.common.na;
  const stadiumName = match.stadium
    ? getLocalizedText(match.stadium, locale)
    : naLabel;
  const statusLabel =
    match.status === "finished"
      ? t.common.finished
      : match.status === "postponed"
        ? t.common.postponed
        : t.common.scheduled;

  const autoInsight = generateMatchInsight(match, locale);
  const footerLeft = formatSeasonRoundFooter(locale, match.round_number);

  const roundEyebrow = (
    <>
      {t.common.round}{" "}
      <IsoNum style={{ color: STUDIO_COLORS.maroon }}>
        {match.round_number}
      </IsoNum>
      {" · "}
      <IsoNum style={{ color: STUDIO_COLORS.maroon }}>
        {t.brand.seasonBadge}
      </IsoNum>
    </>
  );

  const xgHome = match.xg.available ? match.xg.home : null;
  const xgAway = match.xg.available ? match.xg.away : null;
  const shotsHome = match.stats?.shots_home ?? null;
  const shotsAway = match.stats?.shots_away ?? null;
  const sotHome = match.stats?.shots_on_target_home ?? null;
  const sotAway = match.stats?.shots_on_target_away ?? null;
  const possHome = match.stats?.possession_home ?? null;
  const possAway = match.stats?.possession_away ?? null;
  const bigChancesHome = match.stats?.big_chances_home ?? null;
  const bigChancesAway = match.stats?.big_chances_away ?? null;
  const insideBoxHome = match.stats?.shots_inside_box_home ?? null;
  const insideBoxAway = match.stats?.shots_inside_box_away ?? null;
  const finalThirdHome = match.stats?.passes_final_third_home ?? null;
  const finalThirdAway = match.stats?.passes_final_third_away ?? null;
  const fieldTiltHome = match.stats?.field_tilt_home_pct ?? null;
  const fieldTiltAway = match.stats?.field_tilt_away_pct ?? null;
  const hasFieldTilt = fieldTiltHome !== null && fieldTiltAway !== null;

  const scoreHomeStr =
    match.score.home !== null ? String(match.score.home) : naLabel;
  const scoreAwayStr =
    match.score.away !== null ? String(match.score.away) : naLabel;

  const comparisonBars = (compact: boolean) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: compact ? "7px" : "10px",
        padding: theme.isTransparent ? (compact ? "10px 14px" : "14px 18px") : "0",
        borderRadius: theme.isTransparent ? "2px" : undefined,
        backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
        border: theme.isTransparent ? theme.panelBorder : "none",
      }}
    >
      <MirrorBar
        label={t.studio.match.sqxgLabel}
        valueA={xgHome}
        valueB={xgAway}
        displayA={xgHome !== null ? formatDecimal(xgHome, 2) : naLabel}
        displayB={xgAway !== null ? formatDecimal(xgAway, 2) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      <MirrorBar
        label={c.shots}
        valueA={shotsHome}
        valueB={shotsAway}
        displayA={shotsHome !== null ? String(shotsHome) : naLabel}
        displayB={shotsAway !== null ? String(shotsAway) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      <MirrorBar
        label={c.shotsOnTarget}
        valueA={sotHome}
        valueB={sotAway}
        displayA={sotHome !== null ? String(sotHome) : naLabel}
        displayB={sotAway !== null ? String(sotAway) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      <MirrorBar
        label={c.bigChances}
        valueA={bigChancesHome}
        valueB={bigChancesAway}
        displayA={bigChancesHome !== null ? String(bigChancesHome) : naLabel}
        displayB={bigChancesAway !== null ? String(bigChancesAway) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      <MirrorBar
        label={c.shotsInsideBox}
        valueA={insideBoxHome}
        valueB={insideBoxAway}
        displayA={insideBoxHome !== null ? String(insideBoxHome) : naLabel}
        displayB={insideBoxAway !== null ? String(insideBoxAway) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      <MirrorBar
        label={c.passesFinalThird}
        valueA={finalThirdHome}
        valueB={finalThirdAway}
        displayA={finalThirdHome !== null ? String(finalThirdHome) : naLabel}
        displayB={finalThirdAway !== null ? String(finalThirdAway) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      <MirrorBar
        label={c.possession}
        valueA={possHome}
        valueB={possAway}
        displayA={possHome !== null ? formatPercent(possHome, 1) : naLabel}
        displayB={possAway !== null ? formatPercent(possAway, 1) : naLabel}
        isArabic={isArabic}
        compact={compact}
        dense
      />
      {hasFieldTilt ? (
        <MirrorBar
          label={t.studio.match.fieldTiltLabel}
          valueA={fieldTiltHome}
          valueB={fieldTiltAway}
          displayA={formatPercent(fieldTiltHome, 1)}
          displayB={formatPercent(fieldTiltAway, 1)}
          isArabic={isArabic}
          compact={compact}
          dense
        />
      ) : null}
    </div>
  );

  // Adaptive single-line club name sizing (zero line-wrap across borders, zero truncation)
  const homeFontBroadcast = getAdaptiveFontSize(homeName, 38, 24, 10);
  const awayFontBroadcast = getAdaptiveFontSize(awayName, 38, 24, 10);
  const homeFontSocial = getAdaptiveFontSize(homeName, 31, 20, 10);
  const awayFontSocial = getAdaptiveFontSize(awayName, 31, 20, 10);

  // ------------------------------------------------------------------
  // BROADCAST TV (1920x1080) : Asymmetric 7 / 5 Editorial Grid
  // ------------------------------------------------------------------
  if (format === "broadcast") {
    return (
      <div
        ref={ref}
        dir={dir}
        lang={locale}
        style={{
          ...baseRootStyle,
          padding: "34px 58px",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <CanvasHeader
            eyebrow={roundEyebrow}
            endLabel={
              <>
                {stadiumName} ·{" "}
                <IsoNum style={{ color: STUDIO_COLORS.muted }}>
                  {formatDateTime(match.kickoff_utc, locale)}
                </IsoNum>{" "}
                · {statusLabel}
              </>
            }
            isArabic={isArabic}
            fontSize={20}
            paddingBottom={10}
            transparent={theme.isTransparent}
          />
          <AutoInsightBanner
            text={autoInsight}
            isArabic={isArabic}
            fontSize={21}
            transparent={theme.isTransparent}
          />
        </div>

        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: "7fr 5fr",
            gap: "0px",
            minHeight: 0,
          }}
        >
          {/* Start Column (7): Scoreboard, Mini Formations + MVP, Goal Timeline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "16px",
              paddingInlineEnd: "42px",
              borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
              minWidth: 0,
            }}
          >
            {/* Balanced Scoreboard Panel (single-line club names, no border crossing text) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
                alignItems: "center",
                gap: "24px",
                padding: "22px 24px",
                borderRadius: "2px",
                border: theme.panelBorder,
                backgroundColor: theme.panelBg,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                  minWidth: 0,
                }}
              >
                <ClubCrest
                  club={match.home_team}
                  locale={locale}
                  size={92}
                  fallbackSide="home"
                />
                <div
                  style={{
                    fontFamily: displayFont,
                    fontSize: `${homeFontBroadcast}px`,
                    fontWeight: isArabic ? 700 : 600,
                    color: STUDIO_COLORS.ink,
                    textAlign: "center",
                    lineHeight: 1.15,
                    whiteSpace: "nowrap",
                  }}
                >
                  {homeName}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  flexShrink: 0,
                }}
              >
                <IsoNum
                  style={{
                    fontSize:
                      match.score.home !== null
                        ? "128px"
                        : isArabic
                          ? "38px"
                          : "64px",
                    fontWeight: 700,
                    fontFamily:
                      match.score.home === null && isArabic
                        ? STUDIO_FONTS.arabic
                        : STUDIO_FONTS.mono,
                    color: STUDIO_COLORS.ink,
                    lineHeight: 0.95,
                  }}
                >
                  {scoreHomeStr}
                </IsoNum>
                <IsoNum
                  style={{
                    fontSize: "74px",
                    fontWeight: 400,
                    color: STUDIO_COLORS.muted,
                    lineHeight: 1,
                  }}
                >
                  –
                </IsoNum>
                <IsoNum
                  style={{
                    fontSize:
                      match.score.away !== null
                        ? "128px"
                        : isArabic
                          ? "38px"
                          : "64px",
                    fontWeight: 700,
                    fontFamily:
                      match.score.away === null && isArabic
                        ? STUDIO_FONTS.arabic
                        : STUDIO_FONTS.mono,
                    color: STUDIO_COLORS.ink,
                    lineHeight: 0.95,
                  }}
                >
                  {scoreAwayStr}
                </IsoNum>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                  minWidth: 0,
                }}
              >
                <ClubCrest
                  club={match.away_team}
                  locale={locale}
                  size={92}
                  fallbackSide="away"
                />
                <div
                  style={{
                    fontFamily: displayFont,
                    fontSize: `${awayFontBroadcast}px`,
                    fontWeight: isArabic ? 700 : 600,
                    color: STUDIO_COLORS.ink,
                    textAlign: "center",
                    lineHeight: 1.15,
                    whiteSpace: "nowrap",
                  }}
                >
                  {awayName}
                </div>
              </div>
            </div>

            {/* Mini head-to-head tactical formations + Match MVP */}
            <MiniFormationsAndMvpBlock
              match={match}
              locale={locale}
              isArabic={isArabic}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />

            <GoalTimelineBlock
              match={match}
              locale={locale}
              isArabic={isArabic}
              maxPerSide={3}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
          </div>

          {/* End Column (5): sqxG + Key Bars, Poisson/xPTS, QFA 5+2 */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "14px",
              paddingInlineStart: "42px",
              minWidth: 0,
            }}
          >
            {comparisonBars(false)}
            <ProbabilitiesBlock
              match={match}
              locale={locale}
              isArabic={isArabic}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
            <QuotaBand
              match={match}
              locale={locale}
              isArabic={isArabic}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
          </div>
        </div>

        <CanvasFooter
          text={footerLeft}
          fontSize={16}
          transparent={theme.isTransparent}
        />
      </div>
    );
  }

  // ------------------------------------------------------------------
  // SOCIAL (1080x1350) : Portrait Editorial Match Sheet
  // ------------------------------------------------------------------
  return (
    <div
      ref={ref}
      dir={dir}
      lang={locale}
      style={{
        ...baseRootStyle,
        padding: "28px 46px",
        gap: "11px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <CanvasHeader
          eyebrow={roundEyebrow}
          endLabel={
            <>
              {stadiumName} · {statusLabel}
            </>
          }
          isArabic={isArabic}
          fontSize={18}
          paddingBottom={8}
          transparent={theme.isTransparent}
        />
        <AutoInsightBanner
          text={autoInsight}
          isArabic={isArabic}
          fontSize={17}
          compact
          transparent={theme.isTransparent}
        />
      </div>

      {/* Balanced Scoreboard Panel */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
          alignItems: "center",
          gap: "16px",
          padding: "14px 18px",
          borderRadius: "2px",
          border: theme.panelBorder,
          backgroundColor: theme.panelBg,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
          }}
        >
          <ClubCrest
            club={match.home_team}
            locale={locale}
            size={70}
            fallbackSide="home"
          />
          <div
            style={{
              fontFamily: displayFont,
              fontSize: `${homeFontSocial}px`,
              fontWeight: isArabic ? 700 : 600,
              color: STUDIO_COLORS.ink,
              textAlign: "center",
              lineHeight: 1.15,
              whiteSpace: "nowrap",
            }}
          >
            {homeName}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexShrink: 0,
          }}
        >
          <IsoNum
            style={{
              fontSize:
                match.score.home !== null
                  ? "96px"
                  : isArabic
                    ? "34px"
                    : "52px",
              fontWeight: 700,
              fontFamily:
                match.score.home === null && isArabic
                  ? STUDIO_FONTS.arabic
                  : STUDIO_FONTS.mono,
              color: STUDIO_COLORS.ink,
              lineHeight: 0.95,
            }}
          >
            {scoreHomeStr}
          </IsoNum>
          <IsoNum
            style={{
              fontSize: "54px",
              fontWeight: 400,
              color: STUDIO_COLORS.muted,
              lineHeight: 1,
            }}
          >
            –
          </IsoNum>
          <IsoNum
            style={{
              fontSize:
                match.score.away !== null
                  ? "96px"
                  : isArabic
                    ? "34px"
                    : "52px",
              fontWeight: 700,
              fontFamily:
                match.score.away === null && isArabic
                  ? STUDIO_FONTS.arabic
                  : STUDIO_FONTS.mono,
              color: STUDIO_COLORS.ink,
              lineHeight: 0.95,
            }}
          >
            {scoreAwayStr}
          </IsoNum>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
          }}
        >
          <ClubCrest
            club={match.away_team}
            locale={locale}
            size={70}
            fallbackSide="away"
          />
          <div
            style={{
              fontFamily: displayFont,
              fontSize: `${awayFontSocial}px`,
              fontWeight: isArabic ? 700 : 600,
              color: STUDIO_COLORS.ink,
              textAlign: "center",
              lineHeight: 1.15,
              whiteSpace: "nowrap",
            }}
          >
            {awayName}
          </div>
        </div>
      </div>

      {/* Mini Formations + MVP row */}
      <MiniFormationsAndMvpBlock
        match={match}
        locale={locale}
        isArabic={isArabic}
        compact
        panelBg={theme.panelBg}
        panelBorder={theme.panelBorder}
      />

      {/* Comparison Bars (sqxG + match metrics + Field Tilt) */}
      {comparisonBars(true)}

      {/* Goal Timeline */}
      <GoalTimelineBlock
        match={match}
        locale={locale}
        isArabic={isArabic}
        maxPerSide={2}
        compact
        panelBg={theme.panelBg}
        panelBorder={theme.panelBorder}
      />

      {/* Poisson Probabilities / xPTS */}
      <ProbabilitiesBlock
        match={match}
        locale={locale}
        isArabic={isArabic}
        compact
        panelBg={theme.panelBg}
        panelBorder={theme.panelBorder}
      />

      {/* QFA 5+2 Match Quota Band */}
      <QuotaBand
        match={match}
        locale={locale}
        isArabic={isArabic}
        compact
        panelBg={theme.panelBg}
        panelBorder={theme.panelBorder}
      />

      <CanvasFooter
        text={footerLeft}
        fontSize={15}
        paddingTop={8}
        transparent={theme.isTransparent}
      />
    </div>
  );
});
