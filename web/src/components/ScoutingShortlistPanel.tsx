"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import {
  formatDecimal,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { buildPlayersCsv } from "@/lib/players";
import type { PlayerStat } from "@/lib/types";

export function ScoutingShortlistPanel({
  shortlistedPlayers,
  onRemove,
  onClear,
}: {
  shortlistedPlayers: PlayerStat[];
  onRemove: (playerId: string) => void;
  onClear: () => void;
}) {
  const { locale, t } = useLanguage();
  const sl = t.players.shortlist;
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    let local = 0;
    let talented = 0;
    let foreign = 0;
    let ageSum = 0;
    let ageCount = 0;
    for (const p of shortlistedPlayers) {
      if (p.category === "local") local += 1;
      else if (p.category === "talented") talented += 1;
      else foreign += 1;
      if (p.age !== null && p.age !== undefined) {
        ageSum += p.age;
        ageCount += 1;
      }
    }
    return {
      local,
      talented,
      foreign,
      avgAge: ageCount > 0 ? ageSum / ageCount : null,
    };
  }, [shortlistedPlayers]);

  if (shortlistedPlayers.length === 0) return null;

  const handleCopyShareLink = () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set(
      "shortlist",
      shortlistedPlayers.map((p) => p.player_id).join(","),
    );
    const shareStr = url.toString();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareStr).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleExportShortlistCsv = () => {
    if (typeof window === "undefined") return;
    const csv = buildPlayersCsv(shortlistedPlayers, locale, t.common.na);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `qsl-2026-27-shortlist-${locale}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const compareHref =
    shortlistedPlayers.length >= 2
      ? `/compare/?mode=players&pa=${shortlistedPlayers[0].player_id}&pb=${shortlistedPlayers[1].player_id}`
      : null;

  return (
    <section
      data-testid="scouting-shortlist-panel"
      aria-label={sl.panelHeading}
      className="space-y-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
          <h2 className="font-editorial text-base font-semibold text-[var(--text-primary)]">
            {sl.panelHeading}
          </h2>
          <span className="font-semibold text-[var(--accent-maroon)]">
            <BidiNum>{shortlistedPlayers.length}</BidiNum> {sl.countSuffix}
          </span>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <span className="text-[var(--text-secondary)]">
            {sl.quotaSummaryLabel}:{" "}
            <strong className="text-[var(--accent-maroon)]">
              <BidiNum>{stats.local}</BidiNum> {t.players.badge.qat}
            </strong>{" "}
            /{" "}
            <strong className="text-[var(--text-primary)]">
              <BidiNum>{stats.talented}</BidiNum> {t.players.badge.u21}
            </strong>{" "}
            /{" "}
            <span>
              <BidiNum>{stats.foreign}</BidiNum> {t.player.categories.foreign}
            </span>
          </span>
          {stats.avgAge !== null ? (
            <>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <span className="text-[var(--text-secondary)]">
                {sl.avgAgeLabel}:{" "}
                <BidiNum className="font-semibold text-[var(--text-primary)]">
                  {formatDecimal(stats.avgAge, 1)}
                </BidiNum>
              </span>
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {compareHref ? (
            <Link
              href={compareHref}
              className="inline-flex min-h-7 items-center rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--accent-maroon)] px-2.5 py-1 font-semibold text-white transition-colors hover:bg-[var(--accent-maroon-hover)]"
            >
              {sl.compareTwoCta}
            </Link>
          ) : null}
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="min-h-7 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
          >
            {copied ? sl.linkCopied : sl.copyLinkCta}
          </button>
          <button
            type="button"
            onClick={handleExportShortlistCsv}
            className="min-h-7 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
          >
            {sl.exportCsvCta}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="min-h-7 px-1.5 py-1 font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--data-negative)] hover:underline"
          >
            {sl.clearCta}
          </button>
        </div>
      </div>

      <ul className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
        {shortlistedPlayers.map((p) => {
          const displayName = getPlayerDisplayName(
            p.name,
            p.name_ar,
            locale,
            t.common.na,
          );
          const posLabel = p.position_group
            ? t.player.positions[p.position_group]
            : t.common.na;
          return (
            <li
              key={`sl-${p.player_id}`}
              className="inline-flex items-center gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
            >
              <PlayerAvatar
                name={p.name}
                nameAr={p.name_ar}
                photoUrl={p.photo_url}
                locale={locale}
                size={24}
                category={p.category}
                decorative
              />
              <div className="min-w-0">
                <PlayerLink
                  playerId={p.player_id}
                  name={displayName}
                  className="font-semibold text-[var(--text-primary)]"
                />
                <span className="ms-1.5 text-[0.6875rem] text-[var(--text-secondary)]">
                  {getLocalizedText(p.club_name, locale)} · {posLabel}
                  {p.avg_rating !== null && p.avg_rating !== undefined ? (
                    <>
                      {" · "}
                      <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                        {formatDecimal(p.avg_rating, 2)}
                      </BidiNum>
                    </>
                  ) : null}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onRemove(p.player_id)}
                aria-label={`${sl.removeAria}: ${displayName}`}
                className="ms-1 inline-flex h-5 w-5 items-center justify-center rounded-[2px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--data-negative)]"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
