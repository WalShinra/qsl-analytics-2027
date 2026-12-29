"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { ExportPreviewModal } from "@/components/studio/ExportPreviewModal";
import { TeamOfSeasonCanvas } from "@/components/studio/TeamOfSeasonCanvas";
import { computeTeamOfTheSeason } from "@/lib/auto-insight";
import {
  formatDecimal,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { shortName } from "@/lib/pitch";
import type { ClubRef, PlayerStat, PositionGroup } from "@/lib/types";

const ROW_ORDER: readonly PositionGroup[] = ["FWD", "MID", "DEF", "GK"];

export function TeamOfSeasonSection({
  players,
  clubs,
  roundsCompleted,
}: {
  players: readonly PlayerStat[];
  clubs: readonly ClubRef[];
  roundsCompleted?: number | null;
}) {
  const { locale, t } = useLanguage();
  const [exportOpen, setExportOpen] = useState(false);
  const ts = t.studio.teamOfSeason;
  const isArabic = locale === "ar";

  const xi = useMemo(
    () => computeTeamOfTheSeason(players, clubs, 180),
    [players, clubs],
  );

  if (xi.starters.length < 11) {
    return null;
  }

  return (
    <section
      aria-labelledby="team-of-season-heading"
      data-testid="team-of-season-section"
      className="space-y-4 border-t border-[var(--border-subtle)] pt-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[var(--accent-maroon)]">
            {ts.eyebrow} · <BidiNum>{xi.formation}</BidiNum>
          </p>
          <h2
            id="team-of-season-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {ts.heading}
          </h2>
          <p className="max-w-[70ch] text-xs text-[var(--text-secondary)]">
            {ts.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="inline-flex min-h-9 shrink-0 items-center justify-center self-start rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold whitespace-nowrap text-[var(--accent-maroon)] transition-colors hover:bg-[var(--accent-maroon)] hover:text-white sm:self-end"
        >
          {ts.exportButton}
        </button>
      </div>

      {/* Editorial Pitch Preview (4-3-3 rows) */}
      <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 text-xs text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              {ts.formationLabel}:{" "}
              <BidiNum className="font-bold text-[var(--accent-maroon)]">
                {xi.formation}
              </BidiNum>
            </span>
            <span>
              {ts.avgRatingLabel}:{" "}
              <BidiNum className="font-bold text-[var(--text-primary)]">
                {xi.avgRating !== null
                  ? formatDecimal(xi.avgRating, 2)
                  : t.common.na}
              </BidiNum>
            </span>
            <span>
              {ts.localQatLabel}:{" "}
              <BidiNum className="font-bold text-[var(--accent-maroon)]">
                {`${xi.localCount}/11`}
              </BidiNum>
            </span>
          </div>
          <span>{ts.qualifiedNote}</span>
        </div>

        <div className="relative overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[#FAF8F5] px-3 py-5 sm:px-6 sm:py-6">
          {/* Subtle pitch halfway line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-[var(--border-subtle)]"
          />

          <div className="relative z-10 space-y-5">
            {ROW_ORDER.map((group) => {
              const rowPlayers = xi.starters.filter((s) => s.slotGroup === group);
              return (
                <div
                  key={group}
                  className="flex flex-wrap items-center justify-center gap-3 sm:gap-5"
                >
                  {rowPlayers.map((item) => {
                    const displayName = getPlayerDisplayName(
                      item.player.name,
                      item.player.name_ar,
                      locale,
                      t.common.na,
                    );
                    const compactName = isArabic
                      ? displayName
                      : shortName(displayName);
                    const ratingStr =
                      item.player.avg_rating !== null &&
                      item.player.avg_rating !== undefined
                        ? formatDecimal(item.player.avg_rating, 2)
                        : t.common.na;
                    return (
                      <Link
                        key={`xi-node-${item.player.player_id}`}
                        href={`/player/${item.player.player_id}/`}
                        className="group flex w-[8.75rem] flex-col items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-center transition-colors hover:border-[var(--accent-maroon)] sm:w-[10.25rem]"
                      >
                        <div className="relative inline-flex">
                          <PlayerAvatar
                            name={item.player.name}
                            nameAr={item.player.name_ar}
                            photoUrl={item.player.photo_url}
                            locale={locale}
                            size={44}
                            category={item.player.category}
                            decorative
                          />
                          <span className="absolute -top-1.5 -end-2 rounded-[2px] bg-[var(--accent-maroon)] px-1.5 py-px font-mono text-[0.6875rem] font-bold text-white tabular-nums">
                            {ratingStr}
                          </span>
                        </div>
                        <span className="w-full truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-maroon)]">
                          <bdi>{compactName}</bdi>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[0.6875rem] text-[var(--text-secondary)]">
                          <ClubCrest
                            club={item.club}
                            locale={locale}
                            size={14}
                            framed={false}
                            decorative
                          />
                          <span>
                            {getLocalizedText(
                              item.club.short_name ?? item.club.name,
                              locale,
                            )}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ExportPreviewModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title={`${t.studio.modal.title} · ${ts.cardTitle}`}
        kind="toty"
        slug="qsl-best-xi-2026-27"
        availablePresets={["social", "broadcast"]}
        initialPreset="social"
        previewAlt={ts.cardTitle}
        renderCanvas={({ ref, locale: exportLang, preset, backgroundMode }) => (
          <TeamOfSeasonCanvas
            ref={ref}
            xi={xi}
            locale={exportLang}
            preset={preset}
            roundsCompleted={roundsCompleted}
            backgroundMode={backgroundMode}
          />
        )}
      />
    </section>
  );
}
