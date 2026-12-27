"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import {
  CanvasFooter,
  CanvasHeader,
  IsoNum,
  MirrorBar,
} from "@/components/studio/primitives";
import {
  EXPORT_PRESETS,
  STUDIO_COLORS,
  STUDIO_FONTS,
  type ExportPresetId,
} from "@/components/studio/tokens";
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
  MatchTeamQuotaSummary,
} from "@/lib/types";

export type StudioFormat = ExportPresetId;
export const STUDIO_DIMENSIONS = EXPORT_PRESETS;

export interface MatchStudioCanvasProps {
  match: MatchCard | null;
  format: ExportPresetId;
  locale: Locale;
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
  fontSize = 18,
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

function GoalTimelineBlock({
  match,
  locale,
  isArabic,
  maxPerSide = 3,
  compact = false,
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  maxPerSide?: number;
  compact?: boolean;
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
        padding: compact ? "6px 10px" : "7px 12px",
        borderRadius: "2px",
        backgroundColor: STUDIO_COLORS.surface,
        border: `1px solid ${STUDIO_COLORS.border}`,
        fontSize: compact ? "16px" : "17px",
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
          fontSize: compact ? "16px" : "17px",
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
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <SectionLabel
        isArabic={isArabic}
        fontSize={compact ? 17 : 18}
        endContent={
          <span
            dir="ltr"
            style={{
              display: "inline-flex",
              gap: "10px",
              fontSize: "14px",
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
          height: "36px",
          borderRadius: "2px",
          backgroundColor: STUDIO_COLORS.surface,
          border: `1px solid ${STUDIO_COLORS.border}`,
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
            top: "6px",
            bottom: "6px",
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
                top: isHome ? "5px" : "19px",
                width: "12px",
                height: "12px",
                marginLeft: "-6px",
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
            padding: "14px",
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: STUDIO_COLORS.paper,
            textAlign: "center",
            fontSize: "17px",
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
              gap: "6px",
              minWidth: 0,
            }}
          >
            {visibleHome.map((g, i) =>
              renderGoalRow(g, STUDIO_COLORS.maroon, false, i),
            )}
            {hiddenHome > 0 ? (
              <div
                style={{
                  fontSize: "14px",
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
              gap: "6px",
              minWidth: 0,
            }}
          >
            {visibleAway.map((g, i) =>
              renderGoalRow(g, STUDIO_COLORS.sand, true, i),
            )}
            {hiddenAway > 0 ? (
              <div
                style={{
                  fontSize: "14px",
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
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
}) {
  const c = DICTIONARIES[locale].matchStudio.card;
  const outcome = match.expected_outcome;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <SectionLabel
        isArabic={isArabic}
        fontSize={compact ? 17 : 18}
        endContent={
          <span
            style={{
              fontSize: "14px",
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
            gap: "10px",
            padding: compact ? "12px 16px" : "14px 18px",
            borderRadius: "2px",
            border: `1px solid ${STUDIO_COLORS.border}`,
            backgroundColor: STUDIO_COLORS.surface,
          }}
        >
          {/* Stacked 1X2 bar */}
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "10px",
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
              gap: "12px",
              alignItems: "baseline",
            }}
          >
            <div style={{ textAlign: "start" }}>
              <div style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
                {c.winProb} ({c.homeTag})
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "10px",
                  marginTop: "2px",
                }}
              >
                <IsoNum
                  style={{
                    fontSize: compact ? "22px" : "24px",
                    fontWeight: 700,
                    color: STUDIO_COLORS.maroon,
                  }}
                >
                  {formatPercent(outcome.win_prob_home * 100, 1)}
                </IsoNum>
                <span style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
                  {c.xpts}{" "}
                  <IsoNum
                    style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}
                  >
                    {formatDecimal(outcome.xpts_home, 2)}
                  </IsoNum>
                </span>
              </div>
            </div>

            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
                {c.drawProb}
              </div>
              <IsoNum
                style={{
                  fontSize: compact ? "22px" : "24px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.ink,
                  marginTop: "2px",
                }}
              >
                {formatPercent(outcome.draw_prob * 100, 1)}
              </IsoNum>
            </div>

            <div style={{ textAlign: "end" }}>
              <div style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
                {c.winProb} ({c.awayTag})
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "2px",
                }}
              >
                <span style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
                  {c.xpts}{" "}
                  <IsoNum
                    style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}
                  >
                    {formatDecimal(outcome.xpts_away, 2)}
                  </IsoNum>
                </span>
                <IsoNum
                  style={{
                    fontSize: compact ? "22px" : "24px",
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
            padding: "16px 18px",
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: STUDIO_COLORS.paper,
            textAlign: "center",
            fontSize: "16px",
            color: STUDIO_COLORS.muted,
            fontWeight: 500,
          }}
        >
          {c.probabilitiesUnavailable}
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
        gridTemplateColumns: "145px 1fr 220px",
        alignItems: "center",
        gap: "14px",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "16px",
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
        <span
          style={{
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {teamLabel}
        </span>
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
          gap: "8px",
          fontSize: "15px",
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
}: {
  match: MatchCard;
  locale: Locale;
  isArabic: boolean;
  compact?: boolean;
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
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <SectionLabel
        isArabic={isArabic}
        fontSize={compact ? 16 : 17}
        endContent={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "13px",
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
            gap: "10px",
            padding: compact ? "10px 14px" : "12px 16px",
            borderRadius: "2px",
            border: `1px solid ${STUDIO_COLORS.border}`,
            backgroundColor: STUDIO_COLORS.surface,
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
            padding: "12px 16px",
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: STUDIO_COLORS.paper,
            textAlign: "center",
            fontSize: "15px",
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
>(function MatchStudioCanvas({ match, format, locale }, ref) {
  const dims = EXPORT_PRESETS[format];
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const c = t.matchStudio.card;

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
    backgroundColor: STUDIO_COLORS.paper,
    color: STUDIO_COLORS.ink,
    boxSizing: "border-box",
    borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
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
          padding: format === "social" ? "56px 60px" : "48px 64px",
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
            border: `1px solid ${STUDIO_COLORS.border}`,
            borderTop: `4px solid ${STUDIO_COLORS.maroon}`,
            backgroundColor: STUDIO_COLORS.surface,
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

        <CanvasFooter text={c.rawDataFooter} />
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

  const roundEyebrow = (
    <>
      {t.common.round} <IsoNum style={{ color: STUDIO_COLORS.maroon }}>{match.round_number}</IsoNum>
      {" · "}
      <IsoNum style={{ color: STUDIO_COLORS.maroon }}>{t.brand.seasonBadge}</IsoNum>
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

  const scoreHomeStr =
    match.score.home !== null ? String(match.score.home) : naLabel;
  const scoreAwayStr =
    match.score.away !== null ? String(match.score.away) : naLabel;

  const comparisonBars = (compact: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? "10px" : "12px" }}>
      <MirrorBar
        label={c.xg}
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
    </div>
  );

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
          padding: "44px 64px",
          gap: "24px",
        }}
      >
        <CanvasHeader
          eyebrow={roundEyebrow}
          endLabel={statusLabel}
          isArabic={isArabic}
          fontSize={22}
          paddingBottom={16}
        />

        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: "7fr 5fr",
            gap: "0px",
            minHeight: 0,
          }}
        >
          {/* Left / Inline-Start Column (7): Meta, Score, Goal Timeline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              paddingInlineEnd: "48px",
              borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                fontSize: "20px",
                color: STUDIO_COLORS.muted,
                fontWeight: 500,
              }}
            >
              <span>{stadiumName}</span>
              <span>·</span>
              <IsoNum style={{ color: STUDIO_COLORS.muted }}>
                {formatDateTime(match.kickoff_utc, locale)}
              </IsoNum>
            </div>

            {/* Scoreboard */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto 1fr",
                alignItems: "center",
                gap: "28px",
                padding: "32px 0",
                borderTop: `1px solid ${STUDIO_COLORS.border}`,
                borderBottom: `1px solid ${STUDIO_COLORS.border}`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "16px",
                  minWidth: 0,
                }}
              >
                <ClubCrest
                  club={match.home_team}
                  locale={locale}
                  size={84}
                  fallbackSide="home"
                />
                <div
                  style={{
                    fontFamily: displayFont,
                    fontSize: "40px",
                    fontWeight: isArabic ? 700 : 600,
                    color: STUDIO_COLORS.ink,
                    textAlign: "center",
                    lineHeight: 1.15,
                  }}
                >
                  {homeName}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "18px",
                }}
              >
                <IsoNum
                  style={{
                    fontSize: match.score.home !== null ? "152px" : isArabic ? "42px" : "72px",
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
                    fontSize: "88px",
                    fontWeight: 400,
                    color: STUDIO_COLORS.muted,
                    lineHeight: 1,
                  }}
                >
                  –
                </IsoNum>
                <IsoNum
                  style={{
                    fontSize: match.score.away !== null ? "152px" : isArabic ? "42px" : "72px",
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
                  gap: "16px",
                  minWidth: 0,
                }}
              >
                <ClubCrest
                  club={match.away_team}
                  locale={locale}
                  size={84}
                  fallbackSide="away"
                />
                <div
                  style={{
                    fontFamily: displayFont,
                    fontSize: "40px",
                    fontWeight: isArabic ? 700 : 600,
                    color: STUDIO_COLORS.ink,
                    textAlign: "center",
                    lineHeight: 1.15,
                  }}
                >
                  {awayName}
                </div>
              </div>
            </div>

            <GoalTimelineBlock
              match={match}
              locale={locale}
              isArabic={isArabic}
              maxPerSide={4}
            />
          </div>

          {/* Right / Inline-End Column (5): Bars, Poisson/xPTS, QFA 5+2 */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              paddingInlineStart: "48px",
              minWidth: 0,
            }}
          >
            {comparisonBars(false)}
            <ProbabilitiesBlock
              match={match}
              locale={locale}
              isArabic={isArabic}
            />
            <QuotaBand match={match} locale={locale} isArabic={isArabic} />
          </div>
        </div>

        <CanvasFooter text={c.rawDataFooter} endText={c.eyebrow} fontSize={16} />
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
        padding: "36px 56px",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <CanvasHeader
          eyebrow={roundEyebrow}
          endLabel={statusLabel}
          isArabic={isArabic}
          fontSize={19}
          paddingBottom={10}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "17px",
            color: STUDIO_COLORS.muted,
            fontWeight: 500,
          }}
        >
          <span>{stadiumName}</span>
          <IsoNum style={{ color: STUDIO_COLORS.muted }}>
            {formatDateTime(match.kickoff_utc, locale)}
          </IsoNum>
        </div>
      </div>

      {/* Scoreboard */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: "18px",
          padding: "14px 0",
          borderTop: `1px solid ${STUDIO_COLORS.border}`,
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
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
            size={60}
            fallbackSide="home"
          />
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "32px",
              fontWeight: isArabic ? 700 : 600,
              color: STUDIO_COLORS.ink,
              textAlign: "center",
              lineHeight: 1.15,
            }}
          >
            {homeName}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <IsoNum
            style={{
              fontSize: match.score.home !== null ? "108px" : isArabic ? "36px" : "58px",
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
              fontSize: "64px",
              fontWeight: 400,
              color: STUDIO_COLORS.muted,
              lineHeight: 1,
            }}
          >
            –
          </IsoNum>
          <IsoNum
            style={{
              fontSize: match.score.away !== null ? "108px" : isArabic ? "36px" : "58px",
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
            size={60}
            fallbackSide="away"
          />
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "32px",
              fontWeight: isArabic ? 700 : 600,
              color: STUDIO_COLORS.ink,
              textAlign: "center",
              lineHeight: 1.15,
            }}
          >
            {awayName}
          </div>
        </div>
      </div>

      {/* 7 Mirror Comparison Bars */}
      {comparisonBars(true)}

      {/* Goal Timeline */}
      <GoalTimelineBlock
        match={match}
        locale={locale}
        isArabic={isArabic}
        maxPerSide={3}
        compact
      />

      {/* Poisson Probabilities / xPTS */}
      <ProbabilitiesBlock
        match={match}
        locale={locale}
        isArabic={isArabic}
        compact
      />

      {/* QFA 5+2 Match Quota Band */}
      <QuotaBand match={match} locale={locale} isArabic={isArabic} compact />

      <CanvasFooter text={c.rawDataFooter} fontSize={16} paddingTop={12} />
    </div>
  );
});
