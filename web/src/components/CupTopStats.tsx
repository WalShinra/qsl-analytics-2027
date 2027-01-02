"use client";

import React, { useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatDecimal,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type { CupLeaderboards, CupPlayerStatRow } from "@/lib/types";

type StatTab = "scorers" | "assisters" | "rated";

export function CupTopStats({
  leaderboards,
}: {
  leaderboards: CupLeaderboards;
}) {
  const { locale, t } = useLanguage();
  const s = t.cups.stats;
  const [activeTab, setActiveTab] = useState<StatTab>("scorers");

  const tabs: Array<{ id: StatTab; label: string; rows: CupPlayerStatRow[] }> =
    [
      { id: "scorers", label: s.topScorers, rows: leaderboards.top_scorers },
      {
        id: "assisters",
        label: s.topAssisters,
        rows: leaderboards.top_assisters,
      },
      { id: "rated", label: s.topRated, rows: leaderboards.top_rated },
    ];

  const currentTab = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  return (
    <section
      aria-labelledby="cup-stats-heading"
      data-testid="cup-top-stats"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-2.5">
        <div>
          <h2
            id="cup-stats-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {s.heading}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {s.subheading}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={s.heading}
          className="flex flex-wrap items-center gap-1.5"
        >
          {tabs.map((tab) => {
            const selected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-8 rounded-[2px] border px-3 text-xs font-semibold transition-colors ${
                  selected
                    ? "border-[var(--accent-maroon)] bg-[var(--accent-maroon)] text-white"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {currentTab.rows.length === 0 ? (
        <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-5 text-xs text-[var(--text-secondary)]">
          <span className="font-mono font-semibold text-[var(--text-primary)]">
            {s.empty}
          </span>
        </div>
      ) : (
        <div
          className="overflow-x-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          tabIndex={0}
          role="region"
          aria-label={currentTab.label}
        >
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                <th scope="col" className="px-3 py-2 text-start">
                  #
                </th>
                <th scope="col" className="px-3 py-2 text-start">
                  {s.colPlayer}
                </th>
                <th scope="col" className="px-3 py-2 text-start">
                  {s.colClub}
                </th>
                <th scope="col" className="px-2 py-2 text-end">
                  {s.colMatches}
                </th>
                <th scope="col" className="px-2 py-2 text-end">
                  {s.colMinutes}
                </th>
                <th scope="col" className="px-3 py-2 text-end">
                  {activeTab === "scorers"
                    ? s.colGoals
                    : activeTab === "assisters"
                      ? s.colAssists
                      : s.colRating}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {currentTab.rows.map((row, idx) => (
                <tr
                  key={`${row.club_id}-${row.player_id}`}
                  className="hover:bg-[var(--bg-canvas)]"
                >
                  <td className="px-3 py-2 font-mono text-[var(--text-secondary)]">
                    <BidiNum>{idx + 1}</BidiNum>
                  </td>
                  <th
                    scope="row"
                    className="px-3 py-2 text-start font-medium text-[var(--text-primary)]"
                  >
                    <bdi>
                      {getPlayerDisplayName(
                        row.name,
                        row.name_ar,
                        locale,
                        t.common.na,
                      )}
                    </bdi>
                  </th>
                  <td className="px-3 py-2 text-start text-[var(--text-secondary)]">
                    {getLocalizedText(
                      row.club_short_name ?? row.club_name,
                      locale,
                    )}
                  </td>
                  <td className="px-2 py-2 text-end font-mono text-[var(--text-secondary)]">
                    <BidiNum>{row.matches_played}</BidiNum>
                  </td>
                  <td className="px-2 py-2 text-end font-mono text-[var(--text-secondary)]">
                    {row.minutes_played > 0 ? (
                      <BidiNum>{`${row.minutes_played}'`}</BidiNum>
                    ) : (
                      <span>{t.common.na}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-end font-mono font-bold text-[var(--accent-maroon)]">
                    {activeTab === "scorers" ? (
                      <BidiNum>{row.goals}</BidiNum>
                    ) : activeTab === "assisters" ? (
                      <BidiNum>{row.assists}</BidiNum>
                    ) : row.avg_rating !== null ? (
                      <BidiNum>{formatDecimal(row.avg_rating, 2)}</BidiNum>
                    ) : (
                      <span className="font-normal text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
