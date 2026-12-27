"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import { getLocalizedText, getPlayerDisplayName } from "@/lib/format";
import type { PlayerStat } from "@/lib/types";

export function SuperSubsAside({ players }: { players: PlayerStat[] }) {
  const { locale, t } = useLanguage();

  return (
    <div>
      <h2
        id="supersubs-heading"
        className="font-editorial text-lg font-semibold text-[var(--text-primary)]"
      >
        {t.players.superSubs.heading}
      </h2>
      <p className="mt-0.5 text-[0.6875rem] font-medium text-[var(--accent-maroon)]">
        {t.players.superSubs.scopeNote}
      </p>
      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
        {t.players.superSubs.subtitle}
      </p>

      {players.length === 0 ? (
        <p className="mt-3 border-y border-[var(--border-subtle)] py-4 text-xs text-[var(--text-secondary)]">
          {t.players.superSubs.empty}
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
          {players.map((p) => (
            <li
              key={`sub-${p.player_id}-${p.club_id}`}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <PlayerAvatar
                  name={p.name}
                  nameAr={p.name_ar}
                  photoUrl={p.photo_url}
                  locale={locale}
                  size={32}
                  category={p.category}
                  decorative
                />
                <div className="min-w-0">
                  <PlayerLink
                    playerId={p.player_id}
                    name={getPlayerDisplayName(
                      p.name,
                      p.name_ar,
                      locale,
                      t.common.na,
                    )}
                    className="block truncate text-sm font-semibold text-[var(--text-primary)]"
                  />
                  <span className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <Link
                      href={`/club/${p.club_id}/`}
                      className="inline-flex items-center gap-1.5 hover:text-[var(--accent-maroon)] hover:underline"
                    >
                      <ClubCrest
                        club={{
                          id: p.club_id,
                          name: p.club_name,
                          short_name: null,
                          logo_url: `/logos/${p.club_id}.png`,
                        }}
                        locale={locale}
                        size={15}
                        framed={false}
                        decorative
                      />
                      <span>{getLocalizedText(p.club_name, locale)}</span>
                    </Link>
                    <span aria-hidden="true">·</span>
                    <span>
                      <BidiNum>{p.sub_appearances}</BidiNum>{" "}
                      {p.sub_appearances <= 1
                        ? t.players.superSubs.appsSuffixSingular
                        : t.players.superSubs.appsSuffix}
                    </span>
                  </span>
                </div>
              </div>

              <span className="shrink-0 whitespace-nowrap font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                  {p.sub_goal_involvements}
                </BidiNum>{" "}
                <span className="text-xs font-normal text-[var(--text-secondary)]">
                  (<BidiNum>{p.sub_goals}</BidiNum>{" "}
                  {t.players.superSubs.goalsShort} ·{" "}
                  <BidiNum>{p.sub_assists}</BidiNum>{" "}
                  {t.players.superSubs.assistsShort})
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
