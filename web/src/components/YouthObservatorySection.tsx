"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { ExportPreviewModal } from "@/components/studio/ExportPreviewModal";
import { YouthObservatoryCanvas } from "@/components/studio/YouthObservatoryCanvas";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
} from "@/lib/format";
import type { ClubProfile, LeagueYouthSummary } from "@/lib/types";

export function YouthObservatorySection({
  clubs,
  summary,
  roundsCompleted,
}: {
  clubs: readonly ClubProfile[];
  summary: LeagueYouthSummary | null | undefined;
  roundsCompleted?: number | null;
}) {
  const { locale, t } = useLanguage();
  const [exportOpen, setExportOpen] = useState(false);
  const y = t.dashboard.youthObservatory;

  const sortedClubs = useMemo(() => {
    return [...clubs].sort((a, b) => {
      const aLoc = a.youth_development?.u23_local_minutes_share_pct ?? -1;
      const bLoc = b.youth_development?.u23_local_minutes_share_pct ?? -1;
      if (bLoc !== aLoc) return bLoc - aLoc;
      const aU23 = a.youth_development?.u23_minutes_share_pct ?? -1;
      const bU23 = b.youth_development?.u23_minutes_share_pct ?? -1;
      return bU23 - aU23;
    });
  }, [clubs]);

  if (!summary || summary.players_with_birth_year === 0 || clubs.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="youth-observatory-heading"
      className="min-w-0 space-y-5 border-t border-[var(--border-subtle)] pt-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2
            id="youth-observatory-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {y.heading}
          </h2>
          <p className="max-w-[70ch] text-xs text-[var(--text-secondary)]">
            {y.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="inline-flex min-h-9 shrink-0 items-center justify-center self-start rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold whitespace-nowrap text-[var(--accent-maroon)] transition-colors hover:bg-[var(--accent-maroon)] hover:text-white sm:self-end"
        >
          {t.studio.youthExport.button}
        </button>
      </div>

      {/* Horizontal 4-item editorial ledger (no KPI card boxes) */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:grid-cols-4">
        <div>
          <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
            {y.u23LocalShareLabel}
          </dt>
          <dd className="mt-1 text-xl font-bold text-[var(--accent-maroon)]">
            {summary.u23_local_minutes_share_pct !== null ? (
              <BidiNum>
                {formatPercent(summary.u23_local_minutes_share_pct, 1)}
              </BidiNum>
            ) : (
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                {t.common.na}
              </span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
            {y.u23ShareLabel}
          </dt>
          <dd className="mt-1 text-xl font-bold text-[var(--text-primary)]">
            {summary.u23_minutes_share_pct !== null ? (
              <BidiNum>
                {formatPercent(summary.u23_minutes_share_pct, 1)}
              </BidiNum>
            ) : (
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                {t.common.na}
              </span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
            {y.u23PlayersLabel}
          </dt>
          <dd className="mt-1 flex flex-wrap items-baseline gap-1.5">
            <BidiNum className="text-xl font-bold text-[var(--text-primary)]">
              {summary.total_u23_players}
            </BidiNum>
            <span className="text-xs text-[var(--text-secondary)]">
              (<BidiNum className="font-semibold text-[var(--accent-maroon)]">
                {summary.total_u23_local_players}
              </BidiNum>{" "}
              {y.u23LocalPlayersSuffix})
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
            {y.u23GiLabel}
          </dt>
          <dd className="mt-1 text-xl font-bold text-[var(--text-primary)]">
            <BidiNum>{summary.u23_goal_involvements}</BidiNum>
          </dd>
        </div>
      </dl>

      {/* Financial-newspaper 12-club table */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="youth-observatory-heading"
        className="standings-wrapper border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <table className="w-full min-w-[38rem] border-collapse text-xs sm:text-[0.8125rem]">
          <thead>
            <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              <th scope="col" className="sticky-club-cell px-3 py-2.5 text-start">
                {y.colClub}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {y.colAvgAge}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {y.colU23Players}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {y.colU23LocalPlayers}
              </th>
              <th scope="col" className="px-3 py-2.5 text-end whitespace-nowrap">
                {y.colLocalU23MinutesPct}
              </th>
              <th scope="col" className="px-3 py-2.5 text-end whitespace-nowrap">
                {y.colU23MinutesPct}
              </th>
              <th scope="col" className="px-3 py-2.5 text-end whitespace-nowrap">
                {y.colU23Gi}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {sortedClubs.map((club) => {
              const yd = club.youth_development;
              const locPct = yd?.u23_local_minutes_share_pct ?? null;
              const u23Pct = yd?.u23_minutes_share_pct ?? null;
              return (
                <tr key={`youth-${club.club_id}`}>
                  <th
                    scope="row"
                    className="sticky-club-cell px-3 py-2.5 text-start font-semibold"
                  >
                    <Link
                      href={`/club/${club.club_id}/`}
                      className="inline-flex items-center gap-2 text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                    >
                      <ClubCrest
                        club={{
                          id: club.club_id,
                          name: club.name,
                          short_name: club.short_name,
                          logo_url: club.logo_url ?? null,
                        }}
                        locale={locale}
                        size={20}
                        framed={false}
                        decorative
                      />
                      <span className="truncate">
                        {getLocalizedText(club.name, locale)}
                      </span>
                    </Link>
                  </th>
                  <td className="px-2.5 py-2.5 text-end text-[var(--text-secondary)]">
                    {yd?.avg_squad_age !== null &&
                    yd?.avg_squad_age !== undefined ? (
                      <BidiNum>{formatDecimal(yd.avg_squad_age, 1)}</BidiNum>
                    ) : (
                      <span>{t.common.na}</span>
                    )}
                  </td>
                  <td className="px-2.5 py-2.5 text-end text-[var(--text-primary)]">
                    <BidiNum>{yd?.u23_unique_players ?? 0}</BidiNum>
                  </td>
                  <td className="px-2.5 py-2.5 text-end font-semibold text-[var(--accent-maroon)]">
                    <BidiNum>{yd?.u23_local_players ?? 0}</BidiNum>
                  </td>
                  <td className="px-3 py-2.5 text-end">
                    <div className="flex flex-col items-end gap-1">
                      {locPct !== null ? (
                        <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                          {formatPercent(locPct, 1)}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                      <div
                        dir="ltr"
                        aria-hidden="true"
                        className="h-[3px] w-16 bg-[var(--border-subtle)]"
                      >
                        {locPct !== null && locPct > 0 ? (
                          <div
                            className="h-full bg-[var(--accent-maroon)]"
                            style={{
                              width: `${Math.min(100, (locPct / 40) * 100)}%`,
                            }}
                          />
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-end">
                    <div className="flex flex-col items-end gap-1">
                      {u23Pct !== null ? (
                        <BidiNum className="font-semibold text-[var(--text-primary)]">
                          {formatPercent(u23Pct, 1)}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                      <div
                        dir="ltr"
                        aria-hidden="true"
                        className="h-[3px] w-16 bg-[var(--border-subtle)]"
                      >
                        {u23Pct !== null && u23Pct > 0 ? (
                          <div
                            className="h-full bg-[var(--accent-sand)]"
                            style={{
                              width: `${Math.min(100, (u23Pct / 50) * 100)}%`,
                            }}
                          />
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                    <BidiNum>{yd?.u23_goal_involvements ?? 0}</BidiNum>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ExportPreviewModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title={`${t.studio.modal.title} · ${y.heading}`}
        kind="youth"
        slug="u23-locals-observatory-2026-27"
        availablePresets={["social", "broadcast"]}
        initialPreset="social"
        previewAlt={y.heading}
        renderCanvas={({ ref, locale: exportLang, preset, backgroundMode }) => (
          <YouthObservatoryCanvas
            ref={ref}
            clubs={sortedClubs}
            summary={summary}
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
