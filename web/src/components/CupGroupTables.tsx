"use client";

import React from "react";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { getLocalizedText } from "@/lib/format";
import type { CupGroupTable } from "@/lib/types";

export function CupGroupTables({ groups }: { groups: CupGroupTable[] }) {
  const { locale, t } = useLanguage();
  const g = t.cups.groups;

  if (!groups || groups.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="cup-groups-heading" className="space-y-4">
      <div className="border-b border-[var(--border-subtle)] pb-2.5">
        <h2
          id="cup-groups-heading"
          className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
        >
          {g.heading}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {groups.map((table) => (
          <div
            key={table.group_name}
            className="min-w-0 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--accent-maroon)] uppercase">
                {table.group_name}
              </h3>
            </div>
            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label={table.group_name}
            >
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                    <th scope="col" className="px-3 py-2 text-start">
                      #
                    </th>
                    <th scope="col" className="px-3 py-2 text-start">
                      {g.colClub}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end">
                      {g.colPlayed}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end">
                      {g.colWdl}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end">
                      {g.colGd}
                    </th>
                    <th scope="col" className="px-3 py-2 text-end">
                      {g.colPts}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {table.rows.map((row) => (
                    <tr
                      key={row.club.id}
                      className="hover:bg-[var(--bg-canvas)]"
                    >
                      <td className="px-3 py-2 font-mono text-[var(--text-secondary)]">
                        <BidiNum>{row.rank}</BidiNum>
                      </td>
                      <th
                        scope="row"
                        className="px-3 py-2 text-start font-medium text-[var(--text-primary)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <ClubCrest
                            club={row.club}
                            locale={locale}
                            size={18}
                            framed={false}
                            decorative
                          />
                          <span className="truncate">
                            {getLocalizedText(row.club.name, locale)}
                          </span>
                        </span>
                      </th>
                      <td className="px-2 py-2 text-end font-mono">
                        <BidiNum>{row.played}</BidiNum>
                      </td>
                      <td className="px-2 py-2 text-end font-mono text-[var(--text-secondary)]">
                        <BidiNum>{`${row.won}-${row.drawn}-${row.lost}`}</BidiNum>
                      </td>
                      <td className="px-2 py-2 text-end font-mono">
                        <BidiNum>
                          {row.goal_difference > 0
                            ? `+${row.goal_difference}`
                            : row.goal_difference}
                        </BidiNum>
                      </td>
                      <td className="px-3 py-2 text-end font-mono font-bold text-[var(--accent-maroon)]">
                        <BidiNum>{row.points}</BidiNum>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
