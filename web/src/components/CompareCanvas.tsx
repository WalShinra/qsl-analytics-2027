"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import {
  CanvasFooter,
  CanvasHeader,
  FormPips,
  IsoNum,
} from "@/components/studio/primitives";
import {
  EXPORT_PRESETS,
  STUDIO_COLORS,
  STUDIO_FONTS,
  type ExportPresetId,
} from "@/components/studio/tokens";
import { getClubAbbr } from "@/lib/club-branding";
import {
  buildIntervalRows,
  compareClubToRef,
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
}

function SectionHeading({
  children,
  isArabic,
  fontSize = 15,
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
  rowHeight = 26,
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
        gap: compact ? "6px" : "8px",
        minWidth: 0,
      }}
    >
      <div
        style={{
          fontSize: compact ? "14px" : "15px",
          fontWeight: 700,
          color: STUDIO_COLORS.ink,
          textAlign: "center",
          letterSpacing: isArabic ? "0px" : "0.03em",
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: compact ? "4px" : "6px",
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
                gridTemplateColumns: "32px 1fr 68px 1fr 32px",
                alignItems: "center",
                gap: "8px",
                height: `${rowHeight}px`,
              }}
            >
              <IsoNum
                style={{
                  fontSize: compact ? "15px" : "17px",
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
                  height: compact ? "7px" : "8px",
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
                  fontSize: compact ? "13px" : "14px",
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
                  height: compact ? "7px" : "8px",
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
                  fontSize: compact ? "15px" : "17px",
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
          fontSize: "11px",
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
          fontSize: "11px",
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
}: {
  players: PlayerStat[];
  alignEnd: boolean;
  locale: Locale;
  compact: boolean;
}) {
  const t = DICTIONARIES[locale];
  const r = t.compare.rows;

  if (players.length === 0) {
    return (
      <div
        style={{
          fontSize: "15px",
          color: STUDIO_COLORS.muted,
          textAlign: alignEnd ? "end" : "start",
        }}
      >
        {t.common.na}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: 0 }}>
      {players.map((p) => (
        <div
          key={`top-${p.player_id}-${p.club_id}`}
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            flexDirection: alignEnd ? "row-reverse" : "row",
            gap: "10px",
            padding: compact ? "6px 10px" : "8px 12px",
            borderRadius: "2px",
            border: `1px solid ${STUDIO_COLORS.border}`,
            backgroundColor: STUDIO_COLORS.surface,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexDirection: alignEnd ? "row-reverse" : "row",
              gap: "8px",
              minWidth: 0,
            }}
          >
            <bdi
              style={{
                fontSize: compact ? "16px" : "17px",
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
              gap: "8px",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            <IsoNum
              style={{
                fontSize: compact ? "17px" : "19px",
                fontWeight: 700,
                color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              }}
            >
              {p.goal_involvements}
            </IsoNum>
            <span style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
              (<IsoNum>{p.goals}</IsoNum>{r.goalsShort}·<IsoNum>{p.assists}</IsoNum>{r.assistsShort})
            </span>
            <IsoNum
              style={{
                fontSize: "13px",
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
          height: "8px",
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
        height: "8px",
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
  function CompareCanvas({ clubA, clubB, roundsProcessed, preset, locale }, ref) {
    const dims = EXPORT_PRESETS[preset];
    const dir = getDirection(locale);
    const isArabic = locale === "ar";
    const t = DICTIONARIES[locale];
    const r = t.compare.rows;

    const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
    const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;

    const nameA = getLocalizedText(clubA.name, locale);
    const nameB = getLocalizedText(clubB.name, locale);
    const refA = compareClubToRef(clubA);
    const refB = compareClubToRef(clubB);
    const abbrA = getClubAbbr(refA, locale);
    const abbrB = getClubAbbr(refB, locale);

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
          gridTemplateColumns: `1fr ${opts?.labelWidth ?? 200}px 1fr`,
          alignItems: "center",
          gap: "14px",
          padding: `${opts?.paddingY ?? 10}px 0`,
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div style={{ textAlign: "start", minWidth: 0 }}>{leftContent}</div>
        <SectionHeading isArabic={isArabic} fontSize={opts?.compact ? 13 : 14}>
          {label}
        </SectionHeading>
        <div style={{ textAlign: "end", minWidth: 0 }}>{rightContent}</div>
      </div>
    );

    const renderRankBlock = (club: CompareClubVM, alignEnd: boolean, compact: boolean) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: alignEnd ? "flex-end" : "flex-start",
          gap: "4px",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
          <IsoNum
            style={{
              fontSize: compact ? "26px" : "30px",
              fontWeight: 700,
              color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              lineHeight: 1.05,
            }}
          >
            {`#${club.rank}`}
          </IsoNum>
          <span style={{ fontSize: compact ? "16px" : "18px", fontWeight: 600, color: STUDIO_COLORS.ink }}>
            <IsoNum>{club.points}</IsoNum> {r.pointsShort}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "10px",
            fontSize: compact ? "13px" : "14px",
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

    const renderQuotaBlock = (club: CompareClubVM, alignEnd: boolean, compact: boolean) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          alignItems: alignEnd ? "flex-end" : "flex-start",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "10px",
            fontSize: compact ? "14px" : "15px",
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
            gap: "10px",
            fontSize: "12px",
            color: STUDIO_COLORS.muted,
          }}
        >
          <span>
            {r.quotaForeign}{" "}
            {club.qfa.foreign_min_pct !== null ? (
              <IsoNum>{formatPercent(club.qfa.foreign_min_pct, 0)}</IsoNum>
            ) : (
              <span>{t.common.na}</span>
            )}
          </span>
          <span>
            {r.quotaTalented}{" "}
            {club.qfa.talented_min_pct !== null ? (
              <IsoNum>{formatPercent(club.qfa.talented_min_pct, 0)}</IsoNum>
            ) : (
              <span>{t.common.na}</span>
            )}
          </span>
          <span>
            {r.quotaLocal}{" "}
            {club.qfa.local_min_pct !== null ? (
              <IsoNum>{formatPercent(club.qfa.local_min_pct, 0)}</IsoNum>
            ) : (
              <span>{t.common.na}</span>
            )}
          </span>
        </div>
      </div>
    );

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
                  fontSize: compact ? "22px" : "26px",
                  fontWeight: 700,
                  color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
                }}
              >
                {club.bench.bench_goal_involvements}
              </IsoNum>
              <span style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                {r.giShort} (<IsoNum>{club.bench.bench_goals}</IsoNum>
                {r.goalsShort} · <IsoNum>{club.bench.bench_assists}</IsoNum>
                {r.assistsShort})
              </span>
            </div>
            <div style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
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
          <span style={{ fontSize: "18px", color: STUDIO_COLORS.muted }}>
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
          gap: "4px",
          fontSize: compact ? "13px" : "15px",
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
          <span style={{ fontSize: "18px", color: STUDIO_COLORS.muted }}>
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
      backgroundColor: STUDIO_COLORS.paper,
      color: STUDIO_COLORS.ink,
      boxSizing: "border-box",
      borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
      letterSpacing: isArabic ? "0px" : undefined,
      lineHeight: isArabic ? 1.4 : 1.3,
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
            gap: "3px",
            fontSize: compact ? "12px" : "13.5px",
            color: STUDIO_COLORS.muted,
          }}
        >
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
            <IsoNum
              style={{
                fontWeight: 700,
                color: alignEnd ? STUDIO_COLORS.ink : STUDIO_COLORS.maroon,
              }}
            >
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

    const matchupTitle = (titleSize: number, crestSize: number) => (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: "24px",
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
                fontSize: `${titleSize}px`,
                fontWeight: isArabic ? 700 : 600,
                color: STUDIO_COLORS.ink,
                lineHeight: 1.1,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {nameA}
            </div>
            <div
              style={{
                fontSize: "13px",
                fontWeight: 600,
                color: STUDIO_COLORS.muted,
                marginTop: "2px",
              }}
            >
              {abbrA}
            </div>
          </div>
        </div>
        <span
          style={{
            fontSize: "22px",
            fontWeight: 600,
            color: STUDIO_COLORS.muted,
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
                fontSize: `${titleSize}px`,
                fontWeight: isArabic ? 700 : 600,
                color: STUDIO_COLORS.ink,
                lineHeight: 1.1,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {nameB}
            </div>
            <div
              style={{
                fontSize: "13px",
                fontWeight: 600,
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
            padding: "44px 64px",
            gap: "22px",
          }}
        >
          <CanvasHeader
            eyebrow={eyebrow}
            endLabel={
              <IsoNum style={{ color: STUDIO_COLORS.muted }}>
                {t.brand.seasonBadge}
              </IsoNum>
            }
            isArabic={isArabic}
            fontSize={20}
            paddingBottom={14}
          />

          <div
            style={{
              flex: 1,
              display: "grid",
              gridTemplateColumns: "7fr 5fr",
              minHeight: 0,
            }}
          >
            {/* Start Column (7): Matchup Title, Rank/xPTS, Form, 15-min Intervals */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                paddingInlineEnd: "44px",
                borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
                minWidth: 0,
              }}
            >
              {matchupTitle(46, 56)}

              <div>
                {mirrorRow(
                  r.rankVsXpts,
                  renderRankBlock(clubA, false, false),
                  renderRankBlock(clubB, true, false),
                  { paddingY: 12, labelWidth: 220 },
                )}
                {mirrorRow(
                  r.form,
                  <FormPips form={clubA.form} locale={locale} size={28} fontSize={14} gap={7} />,
                  <FormPips form={clubB.form} locale={locale} size={28} fontSize={14} gap={7} />,
                  { paddingY: 12, labelWidth: 220 },
                )}
                {mirrorRow(
                  r.tacticalProfile,
                  renderTacticalBlock(clubA, false, false),
                  renderTacticalBlock(clubB, true, false),
                  { paddingY: 12, labelWidth: 220 },
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  paddingTop: "12px",
                }}
              >
                <SectionHeading isArabic={isArabic} fontSize={15}>
                  {r.intervalsTitle}
                </SectionHeading>
                {hasIntervals ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "28px",
                      padding: "16px 20px",
                      borderRadius: "2px",
                      border: `1px solid ${STUDIO_COLORS.border}`,
                      backgroundColor: STUDIO_COLORS.surface,
                    }}
                  >
                    <IntervalPanel
                      title={r.intervalsAttack}
                      rows={intervalRows}
                      mode="aFor_bAgainst"
                      maxVal={maxIntervalVal}
                      isArabic={isArabic}
                      rowHeight={32}
                    />
                    <IntervalPanel
                      title={r.intervalsDefense}
                      rows={intervalRows}
                      mode="bFor_aAgainst"
                      maxVal={maxIntervalVal}
                      isArabic={isArabic}
                      rowHeight={32}
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "28px",
                      borderRadius: "2px",
                      border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                      textAlign: "center",
                      color: STUDIO_COLORS.muted,
                    }}
                  >
                    {r.intervalsEmpty}
                  </div>
                )}
              </div>
            </div>

            {/* End Column (5): Quota, Bench, Game State, Top 2 Players */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                paddingInlineStart: "44px",
                minWidth: 0,
              }}
            >
              <div>
                <SectionHeading isArabic={isArabic} fontSize={15}>
                  {r.qfaQuota}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "24px",
                    marginTop: "12px",
                    paddingBottom: "20px",
                    borderBottom: `1px solid ${STUDIO_COLORS.border}`,
                  }}
                >
                  {renderQuotaBlock(clubA, false, false)}
                  {renderQuotaBlock(clubB, true, false)}
                </div>
              </div>

              <div>
                <SectionHeading isArabic={isArabic} fontSize={15}>
                  {r.benchImpact}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "24px",
                    marginTop: "12px",
                    paddingBottom: "20px",
                    borderBottom: `1px solid ${STUDIO_COLORS.border}`,
                  }}
                >
                  {renderBenchBlock(clubA, benchRatioA, false, false)}
                  {renderBenchBlock(clubB, benchRatioB, true, false)}
                </div>
              </div>

              <div>
                <SectionHeading isArabic={isArabic} fontSize={15}>
                  {r.gameState}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "24px",
                    marginTop: "12px",
                    paddingBottom: "20px",
                    borderBottom: `1px solid ${STUDIO_COLORS.border}`,
                  }}
                >
                  {renderGameStateBlock(clubA, false, false)}
                  {renderGameStateBlock(clubB, true, false)}
                </div>
              </div>

              <div>
                <SectionHeading isArabic={isArabic} fontSize={15}>
                  {r.topPlayers}
                </SectionHeading>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "18px",
                    marginTop: "12px",
                  }}
                >
                  <TopPlayersColumn
                    players={clubA.topPlayers}
                    alignEnd={false}
                    locale={locale}
                    compact={false}
                  />
                  <TopPlayersColumn
                    players={clubB.topPlayers}
                    alignEnd
                    locale={locale}
                    compact={false}
                  />
                </div>
              </div>
            </div>
          </div>

          <CanvasFooter
            text={t.compare.cardFooter}
            endText={t.compare.cardEyebrow}
            fontSize={16}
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
          padding: "44px 56px",
          gap: "14px",
        }}
      >
        <CanvasHeader
          eyebrow={eyebrow}
          endLabel={
            <IsoNum style={{ color: STUDIO_COLORS.muted }}>
              {t.brand.seasonBadge}
            </IsoNum>
          }
          isArabic={isArabic}
          fontSize={18}
          paddingBottom={12}
        />

        {matchupTitle(40, 48)}

        {/* Rank / xPTS + Form + Tactical */}
        <div style={{ borderTop: `1px solid ${STUDIO_COLORS.border}` }}>
          {mirrorRow(
            r.rankVsXpts,
            renderRankBlock(clubA, false, true),
            renderRankBlock(clubB, true, true),
            { paddingY: 10, labelWidth: 190, compact: true },
          )}
          {mirrorRow(
            r.form,
            <FormPips form={clubA.form} locale={locale} size={24} fontSize={12} gap={5} />,
            <FormPips form={clubB.form} locale={locale} size={24} fontSize={12} gap={5} />,
            { paddingY: 10, labelWidth: 190, compact: true },
          )}
          {mirrorRow(
            r.tacticalProfile,
            renderTacticalBlock(clubA, false, true),
            renderTacticalBlock(clubB, true, true),
            { paddingY: 9, labelWidth: 190, compact: true },
          )}
        </div>

        {/* 15-min Intervals: Side-by-side panels keeps total height comfortably <= 1350px */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <SectionHeading isArabic={isArabic} fontSize={14}>
            {r.intervalsTitle}
          </SectionHeading>
          {hasIntervals ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "24px",
                padding: "14px 18px",
                borderRadius: "2px",
                border: `1px solid ${STUDIO_COLORS.border}`,
                backgroundColor: STUDIO_COLORS.surface,
              }}
            >
              <IntervalPanel
                title={r.intervalsAttack}
                rows={intervalRows}
                mode="aFor_bAgainst"
                maxVal={maxIntervalVal}
                isArabic={isArabic}
                rowHeight={26}
                compact
              />
              <IntervalPanel
                title={r.intervalsDefense}
                rows={intervalRows}
                mode="bFor_aAgainst"
                maxVal={maxIntervalVal}
                isArabic={isArabic}
                rowHeight={26}
                compact
              />
            </div>
          ) : (
            <div
              style={{
                padding: "20px",
                borderRadius: "2px",
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                textAlign: "center",
                fontSize: "15px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {r.intervalsEmpty}
            </div>
          )}
        </div>

        {/* Quota, Bench, Game State */}
        <div style={{ borderTop: `1px solid ${STUDIO_COLORS.border}` }}>
          {mirrorRow(
            r.qfaQuota,
            renderQuotaBlock(clubA, false, true),
            renderQuotaBlock(clubB, true, true),
            { paddingY: 12, labelWidth: 180, compact: true },
          )}
          {mirrorRow(
            r.benchImpact,
            renderBenchBlock(clubA, benchRatioA, false, true),
            renderBenchBlock(clubB, benchRatioB, true, true),
            { paddingY: 12, labelWidth: 180, compact: true },
          )}
          {mirrorRow(
            r.gameState,
            renderGameStateBlock(clubA, false, true),
            renderGameStateBlock(clubB, true, true),
            { paddingY: 12, labelWidth: 180, compact: true },
          )}
        </div>

        {/* Top 2 Decisive Players */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <SectionHeading isArabic={isArabic} fontSize={14}>
            {r.topPlayers}
          </SectionHeading>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "18px",
            }}
          >
            <TopPlayersColumn
              players={clubA.topPlayers}
              alignEnd={false}
              locale={locale}
              compact
            />
            <TopPlayersColumn
              players={clubB.topPlayers}
              alignEnd
              locale={locale}
              compact
            />
          </div>
        </div>

        <CanvasFooter text={t.compare.cardFooter} fontSize={15} paddingTop={12} />
      </div>
    );
  },
);
