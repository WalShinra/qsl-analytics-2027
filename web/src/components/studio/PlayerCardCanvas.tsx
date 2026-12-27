"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import { PizzaChartSvg } from "@/components/PizzaChart";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import {
  CanvasFooter,
  CanvasHeader,
  IsoNum,
} from "@/components/studio/primitives";
import {
  EXPORT_PRESETS,
  STUDIO_COLORS,
  STUDIO_FONTS,
} from "@/components/studio/tokens";
import {
  formatDecimal,
  formatPercent,
  getDirection,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import {
  buildGkPizzaSlices,
  buildPizzaSlices,
  getScoutingState,
  hasGkRadar,
  resolvePositionGroup,
} from "@/lib/player-profile";
import type {
  ClubRef,
  Locale,
  PlayerCategory,
  PlayerStat,
  PositionGroup,
} from "@/lib/types";

export interface PlayerCardSimilarLookupEntry {
  club: ClubRef;
  position_group: PositionGroup | null;
  avg_rating: number | null;
  photo_url?: string | null;
}

export interface PlayerCardCanvasProps {
  player: PlayerStat;
  club: ClubRef;
  locale: Locale;
  cohortSize: number;
  similarLookup: Record<string, PlayerCardSimilarLookupEntry>;
}

function categoryBadgeStyle(category: PlayerCategory): React.CSSProperties {
  if (category === "local") {
    return {
      border: `1.5px solid ${STUDIO_COLORS.maroon}`,
      color: STUDIO_COLORS.maroon,
      backgroundColor: STUDIO_COLORS.surface,
    };
  }
  if (category === "talented") {
    return {
      border: `1.5px solid ${STUDIO_COLORS.sand}`,
      color: STUDIO_COLORS.ink,
      backgroundColor: STUDIO_COLORS.paper,
    };
  }
  return {
    border: `1px solid ${STUDIO_COLORS.borderStrong}`,
    color: STUDIO_COLORS.muted,
    backgroundColor: STUDIO_COLORS.surface,
  };
}

export const PlayerCardCanvas = forwardRef<
  HTMLDivElement,
  PlayerCardCanvasProps
>(function PlayerCardCanvas(
  { player, club, locale, cohortSize, similarLookup },
  ref,
) {
  const dims = EXPORT_PRESETS.player;
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const ce = t.player.cardExport;
  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;
  const na = t.common.na;

  const posGroup = resolvePositionGroup(player.position_group);
  const scoutingState = getScoutingState(player);
  const gkRadarReady = hasGkRadar(player);
  const showRadar = scoutingState === "ready" || gkRadarReady;
  const slices = gkRadarReady ? buildGkPizzaSlices(player) : buildPizzaSlices(player);
  const topSimilar = (player.similar_all ?? []).slice(0, 3);
  const positionPluralLabel = posGroup ? t.player.positionPlural[posGroup] : "";
  const pizzaHeading = gkRadarReady
    ? t.player.gkPizza.heading
    : posGroup
      ? `${t.player.pizza.headingPrefix} ${positionPluralLabel}`
      : t.player.pizza.headingPrefix;

  const keyStats: Array<{ label: string; value: string; accent?: boolean }> =
    posGroup === "GK" && (player.saves != null || gkRadarReady)
      ? [
          {
            label: t.player.gkPizza.axes.saves_per_90,
            value:
              player.saves_per_90 != null
                ? formatDecimal(player.saves_per_90, 2)
                : na,
            accent: true,
          },
          {
            label: t.player.gkPizza.axes.save_pct,
            value:
              player.save_pct != null ? formatPercent(player.save_pct, 1) : na,
          },
          {
            label: t.player.gkPizza.axes.goals_conceded_per_90,
            value:
              player.goals_conceded_per_90 != null
                ? formatDecimal(player.goals_conceded_per_90, 2)
                : na,
          },
          {
            label: t.player.gkPizza.axes.clean_sheet_pct,
            value:
              player.clean_sheet_pct != null
                ? formatPercent(player.clean_sheet_pct, 1)
                : na,
          },
          {
            label: t.player.gkPizza.axes.passes_completed_per_90,
            value:
              player.passes_completed_per_90 != null
                ? formatDecimal(player.passes_completed_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.passAccuracyPct,
            value:
              player.avg_pass_accuracy != null
                ? formatPercent(player.avg_pass_accuracy, 1)
                : na,
          },
        ]
      : [
          {
            label: ce.goalsShort,
            value: String(player.goals),
          },
          {
            label: ce.assistsShort,
            value: String(player.assists),
          },
          {
            label: ce.giPer90,
            value: formatDecimal(player.gi_per_90, 2),
            accent: true,
          },
          {
            label: t.player.detailedStats.npgPer90,
            value:
              player.npg_per_90 !== null && player.npg_per_90 !== undefined
                ? formatDecimal(player.npg_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.shotConversionPct,
            value:
              player.shot_conversion_pct !== null &&
              player.shot_conversion_pct !== undefined
                ? formatPercent(player.shot_conversion_pct, 1)
                : na,
          },
          {
            label: ce.keyPassesPer90,
            value:
              player.key_passes_per_90 !== null &&
              player.key_passes_per_90 !== undefined
                ? formatDecimal(player.key_passes_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.dribblesWonPer90,
            value:
              player.dribbles_won_per_90 !== null &&
              player.dribbles_won_per_90 !== undefined
                ? formatDecimal(player.dribbles_won_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.interceptionsPer90,
            value:
              player.interceptions_per_90 !== null &&
              player.interceptions_per_90 !== undefined
                ? formatDecimal(player.interceptions_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.passAccuracyPct,
            value:
              player.avg_pass_accuracy !== null &&
              player.avg_pass_accuracy !== undefined
                ? formatPercent(player.avg_pass_accuracy, 1)
                : na,
          },
        ];

  return (
    <div
      ref={ref}
      dir={dir}
      lang={locale}
      style={{
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "40px 56px",
        gap: "22px",
        fontFamily: bodyFont,
        backgroundColor: STUDIO_COLORS.paper,
        color: STUDIO_COLORS.ink,
        boxSizing: "border-box",
        borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
        letterSpacing: isArabic ? "0px" : undefined,
        lineHeight: isArabic ? 1.35 : 1.25,
      }}
    >
      <CanvasHeader
        eyebrow={ce.eyebrow}
        endLabel={
          <IsoNum style={{ color: STUDIO_COLORS.muted }}>
            {t.brand.seasonBadge}
          </IsoNum>
        }
        isArabic={isArabic}
        fontSize={18}
        paddingBottom={12}
      />

      {/* Player Identity Masthead */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "24px",
          paddingBottom: "20px",
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            minWidth: 0,
          }}
        >
          <PlayerAvatar
            name={player.name}
            nameAr={player.name_ar}
            photoUrl={player.photo_url}
            locale={locale}
            size={88}
            category={player.category}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "46px",
                fontWeight: isArabic ? 700 : 600,
                letterSpacing: isArabic ? "0px" : "-0.02em",
                lineHeight: 1.08,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              <bdi>{getPlayerDisplayName(player.name, player.name_ar, locale, na)}</bdi>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px",
                fontSize: "20px",
                color: STUDIO_COLORS.muted,
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  color: STUDIO_COLORS.ink,
                }}
              >
                <ClubCrest
                  club={club}
                  locale={locale}
                  size={28}
                  framed={false}
                  decorative
                />
                <span>{getLocalizedText(club.name, locale)}</span>
              </span>
              <span style={{ color: STUDIO_COLORS.borderStrong }}>·</span>
              <span
                style={{
                  fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
                  fontSize: "17px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.ink,
                }}
              >
                {posGroup ? t.player.positions[posGroup] : na}
              </span>
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: "2px",
                  fontSize: "15px",
                  fontWeight: 700,
                  ...categoryBadgeStyle(player.category),
                }}
              >
                {t.player.categories[player.category]}
              </span>
              {player.age !== null && player.age !== undefined ? (
                <>
                  <span style={{ color: STUDIO_COLORS.borderStrong }}>·</span>
                  <span style={{ fontSize: "17px", color: STUDIO_COLORS.muted }}>
                    <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                      {player.age}
                    </IsoNum>{" "}
                    {t.player.yearsSuffix}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Rating + Minutes right ledger */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "6px",
            flexShrink: 0,
            paddingInlineStart: "24px",
            borderInlineStart: `2px solid ${STUDIO_COLORS.maroon}`,
          }}
        >
          <span
            style={{
              fontSize: "14px",
              fontWeight: 600,
              color: STUDIO_COLORS.muted,
              textTransform: isArabic ? "none" : "uppercase",
              letterSpacing: isArabic ? "0px" : "0.06em",
            }}
          >
            {t.player.ratingLabel}
          </span>
          <IsoNum
            style={{
              fontSize: "48px",
              fontWeight: 700,
              color: STUDIO_COLORS.maroon,
              lineHeight: 1,
            }}
          >
            {player.avg_rating !== null && player.avg_rating !== undefined
              ? formatDecimal(player.avg_rating, 2)
              : na}
          </IsoNum>
          <span style={{ fontSize: "16px", color: STUDIO_COLORS.muted }}>
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {player.minutes_played}
            </IsoNum>{" "}
            {t.player.ratingTrend.minutesShort} ·{" "}
            <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
              {player.matches_played}
            </IsoNum>{" "}
            {t.player.matchesLabel}
          </span>
        </div>
      </div>

      {/* Main Middle Grid: Pizza Chart (left) | Key Stats Ledger (right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.22fr 0.78fr",
          gap: "0px",
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Pizza Chart / Percentile Visual */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            paddingInlineEnd: "28px",
            borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "24px",
                fontWeight: 600,
                color: STUDIO_COLORS.ink,
              }}
            >
              {pizzaHeading}
            </div>
            <div style={{ fontSize: "14px", color: STUDIO_COLORS.muted }}>
              {showRadar
                ? t.player.pizza.subheading.replace("{count}", String(cohortSize))
                : scoutingState === "gk"
                  ? t.player.pizza.gkNotice
                  : t.player.pizza.lowMinutesNotice}
            </div>
          </div>

          <div
            dir="ltr"
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: "8px",
            }}
          >
            {showRadar ? (
              <div
                style={{
                  width: "548px",
                  border: `1px solid ${STUDIO_COLORS.border}`,
                  borderRadius: "2px",
                  backgroundColor: STUDIO_COLORS.paper,
                  padding: "6px",
                }}
              >
                <PizzaChartSvg
                  slices={slices}
                  locale={locale}
                  ariaLabel={pizzaHeading}
                  exportMode
                  width={534}
                  height={455}
                />
              </div>
            ) : (
              <div
                style={{
                  width: "100%",
                  border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                  borderRadius: "2px",
                  backgroundColor: STUDIO_COLORS.surface,
                  padding: "48px 28px",
                  textAlign: "center",
                  fontSize: "20px",
                  color: STUDIO_COLORS.muted,
                }}
              >
                {scoutingState === "gk"
                  ? t.player.pizza.gkNotice
                  : t.player.pizza.lowMinutesNotice}
              </div>
            )}
          </div>
        </div>

        {/* Key Stats Column */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            paddingInlineStart: "28px",
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "24px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
              marginBottom: "14px",
            }}
          >
            {ce.keyStatsHeading}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              borderTop: `1.5px solid ${STUDIO_COLORS.ink}`,
              borderBottom: `1px solid ${STUDIO_COLORS.border}`,
              backgroundColor: STUDIO_COLORS.surface,
            }}
          >
            {keyStats.map((stat, idx) => (
              <div
                key={stat.label}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: "12px",
                  padding: "13px 16px",
                  borderTop:
                    idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <span
                  style={{
                    fontSize: "16px",
                    fontWeight: 500,
                    color: STUDIO_COLORS.muted,
                  }}
                >
                  {stat.label}
                </span>
                <IsoNum
                  style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: stat.accent
                      ? STUDIO_COLORS.maroon
                      : STUDIO_COLORS.ink,
                  }}
                >
                  {stat.value}
                </IsoNum>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Top 3 Similar Profiles */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          paddingTop: "16px",
          borderTop: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div
          style={{
            fontFamily: displayFont,
            fontSize: "22px",
            fontWeight: 600,
            color: STUDIO_COLORS.ink,
          }}
        >
          {ce.similarHeading}
        </div>

        {topSimilar.length === 0 ? (
          <div
            style={{
              padding: "18px",
              border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
              borderRadius: "2px",
              backgroundColor: STUDIO_COLORS.surface,
              textAlign: "center",
              fontSize: "16px",
              color: STUDIO_COLORS.muted,
            }}
          >
            {t.player.similar.empty}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "14px",
            }}
          >
            {topSimilar.map((sim, idx) => {
              const entry = similarLookup[sim.player_id];
              const simClub: ClubRef = entry?.club ?? {
                id: sim.club_id,
                name: { ar: sim.club_id, en: sim.club_id, fr: sim.club_id },
                short_name: null,
                logo_url: `/logos/${sim.club_id}.png`,
              };
              const pctW = Math.max(0, Math.min(100, sim.similarity_pct));
              return (
                <div
                  key={`card-sim-${sim.player_id}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "14px 16px",
                    borderRadius: "2px",
                    border: `1px solid ${STUDIO_COLORS.border}`,
                    backgroundColor: STUDIO_COLORS.surface,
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
                    <IsoNum
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: STUDIO_COLORS.muted,
                      }}
                    >
                      {`#${idx + 1}`}
                    </IsoNum>
                    <IsoNum
                      style={{
                        fontSize: "20px",
                        fontWeight: 700,
                        color: STUDIO_COLORS.maroon,
                      }}
                    >
                      {formatPercent(sim.similarity_pct, 1)}
                    </IsoNum>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      minWidth: 0,
                    }}
                  >
                    <PlayerAvatar
                      name={sim.name}
                      nameAr={sim.name_ar}
                      photoUrl={sim.photo_url ?? entry?.photo_url ?? null}
                      locale={locale}
                      size={38}
                      category={sim.category}
                      decorative
                    />
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "2px",
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          fontSize: "17px",
                          fontWeight: 700,
                          color: STUDIO_COLORS.ink,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <bdi>{getPlayerDisplayName(sim.name, sim.name_ar, locale, na)}</bdi>
                      </div>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "13px",
                          color: STUDIO_COLORS.muted,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <ClubCrest
                          club={simClub}
                          locale={locale}
                          size={16}
                          framed={false}
                          decorative
                        />
                        <span>
                          {getLocalizedText(simClub.name, locale)} ·{" "}
                          {t.player.categories[sim.category]}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    dir="ltr"
                    style={{
                      width: "100%",
                      height: "3px",
                      backgroundColor: STUDIO_COLORS.border,
                    }}
                  >
                    <div
                      style={{
                        width: `${pctW}%`,
                        height: "100%",
                        backgroundColor: STUDIO_COLORS.maroon,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <CanvasFooter text={t.footer.line} fontSize={15} paddingTop={10} />
    </div>
  );
});
