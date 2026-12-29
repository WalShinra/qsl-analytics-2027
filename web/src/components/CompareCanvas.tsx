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
import type { Locale, PlayerCategory, PlayerStat } from "@/lib/types";

export interface CompareCanvasProps {
  clubA: CompareClubVM;
  clubB: CompareClubVM;
  roundsProcessed: number;
  preset: ExportPresetId;
  locale: Locale;
  backgroundMode?: ExportBackgroundMode;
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

export const CompareCanvas = forwardRef<HTMLDivElement, CompareCanvasProps>(
  function CompareCanvas(
    {
      clubA,
      clubB,
      roundsProcessed,
      preset,
      locale,
      backgroundMode = "paper",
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
        <IsoNum style={{ color: STUDIO_COLORS.maroon }}>{roundsProcessed}</IsoNum>{" "}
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
          padding: `${opts?.paddingY ?? 8}px ${theme.isTransparent ? "12px" : "0px"}`,
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div style={{ textAlign: "start", minWidth: 0 }}>{leftContent}</div>
        <SectionHeading isArabic={isArabic} fontSize={opts?.compact ? 12 : 13.5}>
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
              fontSize: compact ? "22px" : "26px",
              fontWeight: 700,
              color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              lineHeight: 1.05,
            }}
          >
            {`#${club.rank}`}
          </IsoNum>
          <span
            style={{
              fontSize: compact ? "15px" : "17px",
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
            fontSize: compact ? "12px" : "13px",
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

    const renderForecastBlock = (
      club: CompareClubVM,
      alignEnd: boolean,
      compact: boolean,
    ) => {
      const fc = club.forecast;
      if (!fc) {
        return (
          <span style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
            {t.common.na}
          </span>
        );
      }
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: alignEnd ? "flex-end" : "flex-start",
            gap: "2px",
            fontSize: compact ? "12px" : "13.5px",
            color: STUDIO_COLORS.muted,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
            <span>
              {sc.projectedPts}:{" "}
              <IsoNum
                style={{
                  fontSize: compact ? "16px" : "18px",
                  fontWeight: 700,
                  color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
                }}
              >
                {formatDecimal(fc.projected_points_mean, 1)}
              </IsoNum>
            </span>
            <span>
              · {sc.titleProb}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {formatPercent(fc.title_prob_pct, 1)}
              </IsoNum>
            </span>
          </div>
          <div>
            {sc.fdrNext5}:{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {fc.fdr_next_5 !== null ? formatDecimal(fc.fdr_next_5, 2) : t.common.na}
            </IsoNum>
          </div>
        </div>
      );
    };

    const renderTacticalBlock = (
      club: CompareClubVM,
      alignEnd: boolean,
      compact: boolean,
    ) => {
      const tac = club.tactical;
      const ha = club.homeAway;
      const csVal =
        tac && tac.cleanSheets !== null && Number.isFinite(tac.cleanSheets)
          ? String(tac.cleanSheets)
          : t.common.na;
      const bcVal =
        tac &&
        tac.bigChancesPerMatch !== null &&
        Number.isFinite(tac.bigChancesPerMatch)
          ? formatDecimal(tac.bigChancesPerMatch, 2)
          : t.common.na;
      const p3Val =
        tac &&
        tac.passesFinalThirdPerMatch !== null &&
        Number.isFinite(tac.passesFinalThirdPerMatch)
          ? formatDecimal(tac.passesFinalThirdPerMatch, 1)
          : t.common.na;
      const ftVal =
        tac && tac.fieldTiltPct !== null && Number.isFinite(tac.fieldTiltPct)
          ? formatPercent(tac.fieldTiltPct, 1)
          : t.common.na;
      const ppdaVal =
        tac && tac.ppdaProxy !== null && Number.isFinite(tac.ppdaProxy)
          ? formatDecimal(tac.ppdaProxy, 2)
          : t.common.na;
      const hPpg =
        ha && ha.homePpg !== null && Number.isFinite(ha.homePpg)
          ? formatDecimal(ha.homePpg, 2)
          : t.common.na;
      const aPpg =
        ha && ha.awayPpg !== null && Number.isFinite(ha.awayPpg)
          ? formatDecimal(ha.awayPpg, 2)
          : t.common.na;

      return (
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
          <div>
            {sc.fieldTilt}:{" "}
            <IsoNum
              style={{
                fontWeight: 700,
                color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              }}
            >
              {ftVal}
            </IsoNum>{" "}
            · {sc.ppda}:{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {ppdaVal}
            </IsoNum>
          </div>
          <div>
            {r.cleanSheets}:{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {csVal}
            </IsoNum>{" "}
            · {r.bigChancesPerMatch}:{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {bcVal}
            </IsoNum>
          </div>
          <div>
            {r.passesFinalThirdPerMatch}:{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {p3Val}
            </IsoNum>{" "}
            · {r.homeShort}{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {hPpg}
            </IsoNum>{" "}
            / {r.awayShort}{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {aPpg}
            </IsoNum>
          </div>
        </div>
      );
    };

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
            gap: "5px",
            alignItems: alignEnd ? "flex-end" : "flex-start",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "8px",
              fontSize: compact ? "12.5px" : "14px",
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
              gap: "8px",
              fontSize: compact ? "11.5px" : "12.5px",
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
                  fontSize: compact ? "20px" : "24px",
                  fontWeight: 700,
                  color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
                }}
              >
                {club.bench.bench_goal_involvements}
              </IsoNum>
              <span style={{ fontSize: "12px", color: STUDIO_COLORS.muted }}>
                {r.giShort} (<IsoNum>{club.bench.bench_goals}</IsoNum>
                {r.goalsShort} · <IsoNum>{club.bench.bench_assists}</IsoNum>
                {r.assistsShort})
              </span>
            </div>
            <div style={{ fontSize: "12px", color: STUDIO_COLORS.muted }}>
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
          <span style={{ fontSize: "16px", color: STUDIO_COLORS.muted }}>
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
          gap: "3px",
          fontSize: compact ? "12px" : "14px",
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
          <span style={{ fontSize: "16px", color: STUDIO_COLORS.muted }}>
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
      borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
      borderLeft: theme.isTransparent ? theme.rootBorder : undefined,
      borderRight: theme.isTransparent ? theme.rootBorder : undefined,
      borderBottom: theme.isTransparent ? theme.rootBorder : undefined,
      letterSpacing: isArabic ? "0px" : undefined,
      lineHeight: isArabic ? 1.4 : 1.3,
    };

    const matchupTitle = (baseTitleSize: number, minTitleSize: number, crestSize: number) => {
      const sizeA = getAdaptiveFontSize(nameA, baseTitleSize, minTitleSize, 10);
      const sizeB = getAdaptiveFontSize(nameB, baseTitleSize, minTitleSize, 10);
      return (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
            alignItems: "center",
            gap: "20px",
            padding: theme.isTransparent ? "10px 14px" : "0",
            borderRadius: theme.isTransparent ? "2px" : undefined,
            backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
            border: theme.isTransparent ? theme.panelBorder : "none",
          }}
        >
          <div
            style={{
              borderBottom: `3px solid ${STUDIO_COLORS.maroon}`,
              paddingBottom: "8px",
              textAlign: "start",
              minWidth: 0,
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <ClubCrest club={refA} locale={locale} size={crestSize} framed decorative />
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
                  fontSize: "13px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.maroon,
                  marginTop: "2px",
                }}
              >
                {abbrA}
              </div>
            </div>
          </div>

          <span
            style={{
              fontSize: "20px",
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
              paddingBottom: "8px",
              textAlign: "end",
              minWidth: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "14px",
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
                  fontSize: "13px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.muted,
                  marginTop: "2px",
                }}
              >
                {abbrB}
              </div>
            </div>
            <ClubCrest club={refB} locale={locale} size={crestSize} framed decorative />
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
            padding: "32px 58px",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <CanvasHeader
              eyebrow={eyebrow}
              endLabel={
                <IsoNum style={{ color: STUDIO_COLORS.muted }}>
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
              fontSize={20}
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
            {/* Start Column (7): Matchup Title, Rank/xPTS, Monte Carlo, Pressing & Territory, 15-min Spells */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
                paddingInlineEnd: "40px",
                borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
                minWidth: 0,
              }}
            >
              {matchupTitle(42, 26, 56)}

              <div
                style={{
                  backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                }}
              >
                {mirrorRow(
                  r.rankVsXpts,
                  renderRankBlock(clubA, false, false),
                  renderRankBlock(clubB, true, false),
                  { paddingY: 8, labelWidth: 210 },
                )}
                {mirrorRow(
                  sc.forecastHeading,
                  renderForecastBlock(clubA, false, false),
                  renderForecastBlock(clubB, true, false),
                  { paddingY: 8, labelWidth: 210 },
                )}
                {mirrorRow(
                  r.form,
                  <FormPips form={clubA.form} locale={locale} size={26} fontSize={13} gap={6} />,
                  <FormPips form={clubB.form} locale={locale} size={26} fontSize={13} gap={6} />,
                  { paddingY: 8, labelWidth: 210 },
                )}
                {mirrorRow(
                  sc.pressingTerritory,
                  renderTacticalBlock(clubA, false, false),
                  renderTacticalBlock(clubB, true, false),
                  { paddingY: 8, labelWidth: 210 },
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={14}>
                  {r.intervalsTitle}
                </SectionHeading>
                {hasIntervals ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "24px",
                      padding: "12px 18px",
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
                      rowHeight={28}
                    />
                    <IntervalPanel
                      title={intervalDefenseTitle}
                      rows={intervalRows}
                      mode="bFor_aAgainst"
                      maxVal={maxIntervalVal}
                      isArabic={isArabic}
                      rowHeight={28}
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "22px",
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

            {/* End Column (5): Quota + Youth U23, Bench, Game State, Top 2 Players */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
                paddingInlineStart: "40px",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  padding: theme.isTransparent ? "12px 16px" : "0 0 14px 0",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                  backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderBottom: theme.isTransparent
                    ? theme.panelBorder
                    : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={14}>
                  {`${r.qfaQuota} · ${sc.youthU23Heading}`}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                    marginTop: "10px",
                  }}
                >
                  {renderQuotaAndYouthBlock(clubA, false, false)}
                  {renderQuotaAndYouthBlock(clubB, true, false)}
                </div>
              </div>

              <div
                style={{
                  padding: theme.isTransparent ? "12px 16px" : "0 0 14px 0",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                  backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderBottom: theme.isTransparent
                    ? theme.panelBorder
                    : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={14}>
                  {r.benchImpact}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                    marginTop: "10px",
                  }}
                >
                  {renderBenchBlock(clubA, benchRatioA, false, false)}
                  {renderBenchBlock(clubB, benchRatioB, true, false)}
                </div>
              </div>

              <div
                style={{
                  padding: theme.isTransparent ? "12px 16px" : "0 0 14px 0",
                  borderRadius: theme.isTransparent ? "2px" : undefined,
                  backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
                  border: theme.isTransparent ? theme.panelBorder : "none",
                  borderBottom: theme.isTransparent
                    ? theme.panelBorder
                    : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={14}>
                  {r.gameState}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                    marginTop: "10px",
                  }}
                >
                  {renderGameStateBlock(clubA, false, false)}
                  {renderGameStateBlock(clubB, true, false)}
                </div>
              </div>

              <div>
                <SectionHeading isArabic={isArabic} fontSize={14}>
                  {r.topPlayers}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "16px",
                    marginTop: "10px",
                  }}
                >
                  <TopPlayersColumn
                    players={clubA.topPlayers}
                    alignEnd={false}
                    locale={locale}
                    compact={false}
                    panelBg={theme.panelBg}
                    panelBorder={theme.panelBorder}
                  />
                  <TopPlayersColumn
                    players={clubB.topPlayers}
                    alignEnd
                    locale={locale}
                    compact={false}
                    panelBg={theme.panelBg}
                    panelBorder={theme.panelBorder}
                  />
                </div>
              </div>
            </div>
          </div>

          <CanvasFooter
            text={footerLeft}
            fontSize={15}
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
          padding: "28px 46px",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <CanvasHeader
            eyebrow={eyebrow}
            endLabel={
              <IsoNum style={{ color: STUDIO_COLORS.muted }}>
                {t.brand.seasonBadge}
              </IsoNum>
            }
            isArabic={isArabic}
            fontSize={17}
            paddingBottom={8}
            transparent={theme.isTransparent}
          />
          <AutoInsightBanner
            text={autoInsight}
            isArabic={isArabic}
            fontSize={16.5}
            compact
            transparent={theme.isTransparent}
          />
        </div>

        {matchupTitle(36, 22, 48)}

        {/* Rank / xPTS + Monte Carlo Forecast + Form + Pressing & Territory */}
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
            { paddingY: 7, labelWidth: 175, compact: true },
          )}
          {mirrorRow(
            sc.forecastHeading,
            renderForecastBlock(clubA, false, true),
            renderForecastBlock(clubB, true, true),
            { paddingY: 7, labelWidth: 175, compact: true },
          )}
          {mirrorRow(
            r.form,
            <FormPips form={clubA.form} locale={locale} size={22} fontSize={11} gap={5} />,
            <FormPips form={clubB.form} locale={locale} size={22} fontSize={11} gap={5} />,
            { paddingY: 7, labelWidth: 175, compact: true },
          )}
          {mirrorRow(
            sc.pressingTerritory,
            renderTacticalBlock(clubA, false, true),
            renderTacticalBlock(clubB, true, true),
            { paddingY: 7, labelWidth: 175, compact: true },
          )}
        </div>

        {/* 15-min Spells with real club abbreviations */}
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
                padding: "10px 14px",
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
                fontSize: "14px",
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
            { paddingY: 8, labelWidth: 175, compact: true },
          )}
          {mirrorRow(
            r.benchImpact,
            renderBenchBlock(clubA, benchRatioA, false, true),
            renderBenchBlock(clubB, benchRatioB, true, true),
            { paddingY: 8, labelWidth: 175, compact: true },
          )}
          {mirrorRow(
            r.gameState,
            renderGameStateBlock(clubA, false, true),
            renderGameStateBlock(clubB, true, true),
            { paddingY: 8, labelWidth: 175, compact: true },
          )}
        </div>

        {/* Top 2 Decisive Players */}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <SectionHeading isArabic={isArabic} fontSize={13}>
            {r.topPlayers}
          </SectionHeading>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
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
          fontSize={14}
          paddingTop={8}
          transparent={theme.isTransparent}
        />
      </div>
    );
  },
);
