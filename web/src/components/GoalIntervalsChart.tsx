"use client";

import { BidiNum } from "@/components/BidiNum";
import { DeltaBadge } from "@/components/DeltaBadge";
import { useLanguage } from "@/components/LanguageProvider";
import type { GoalIntervalBucket } from "@/lib/types";

export function GoalIntervalsChart({
  intervals,
  matchesAvailable,
  matchesPlayed,
}: {
  intervals: GoalIntervalBucket[];
  matchesAvailable: number;
  matchesPlayed: number;
}) {
  const { t } = useLanguage();

  const maxVal = intervals.reduce(
    (max, b) => Math.max(max, b.goals_for, b.goals_against),
    1,
  );
  const totalGoals = intervals.reduce(
    (acc, b) => acc + b.goals_for + b.goals_against,
    0,
  );

  // SVG layout dimensions (LTR coordinate system for clean chronological axis).
  const width = 460;
  const height = 220;
  const padTop = 24;
  const padBottom = 34;
  const padSide = 26;
  const chartHeight = height - padTop - padBottom;
  const slotWidth = (width - padSide * 2) / Math.max(intervals.length, 1);
  const barWidth = Math.min(20, slotWidth * 0.3);

  return (
    <section aria-labelledby="intervals-heading" className="space-y-4">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="intervals-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.club.intervals.heading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.club.intervals.subheading}
          </p>
        </div>

        <span className="shrink-0 text-xs text-[var(--text-secondary)]">
          {t.club.intervals.coverage}:{" "}
          <BidiNum className="font-semibold text-[var(--text-primary)]">
            {matchesAvailable}/{matchesPlayed}
          </BidiNum>
        </span>
      </div>

      {/* Minimalist Legend: Al Adaam (#8A1538) vs Sand (#B8935A) */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-[1px] bg-[var(--accent-maroon)]"
          />
          {t.club.intervals.goalsFor}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-[1px] bg-[var(--accent-sand)]"
          />
          {t.club.intervals.goalsAgainst}
        </span>
      </div>

      {matchesAvailable === 0 && totalGoals === 0 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
          {t.club.intervals.empty}
        </div>
      ) : (
        <div className="space-y-4">
          <div
            dir="ltr"
            className="editorial-panel overflow-x-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
          >
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label={t.club.intervals.heading}
              className="mx-auto block h-auto w-full min-w-[18rem]"
            >
              {/* Hairline horizontal gridlines */}
              {[0, 0.5, 1].map((frac) => {
                const y = padTop + chartHeight * (1 - frac);
                const gridVal = Math.round(maxVal * frac);
                return (
                  <g key={frac}>
                    <line
                      x1={padSide}
                      y1={y}
                      x2={width - padSide}
                      y2={y}
                      stroke={frac === 0 ? "#181414" : "#E6E0D8"}
                      strokeWidth={frac === 0 ? 1 : 1}
                    />
                    <text
                      x={padSide - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="#5E5552"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                    >
                      {gridVal}
                    </text>
                  </g>
                );
              })}

              {/* Bars per 15-min interval */}
              {intervals.map((bucket, idx) => {
                const centerX = padSide + slotWidth * (idx + 0.5);
                const hFor = (bucket.goals_for / maxVal) * chartHeight;
                const hAgainst = (bucket.goals_against / maxVal) * chartHeight;
                const yFor = padTop + chartHeight - hFor;
                const yAgainst = padTop + chartHeight - hAgainst;

                return (
                  <g key={bucket.interval}>
                    {/* Goals For (Al Adaam) */}
                    <rect
                      x={centerX - barWidth - 1.5}
                      y={yFor}
                      width={barWidth}
                      height={Math.max(hFor, 0)}
                      rx="1"
                      fill="#8A1538"
                    />
                    {bucket.goals_for > 0 ? (
                      <text
                        x={centerX - barWidth / 2 - 1.5}
                        y={yFor - 5}
                        textAnchor="middle"
                        fill="#8A1538"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="var(--font-mono)"
                      >
                        {bucket.goals_for}
                      </text>
                    ) : null}

                    {/* Goals Against (Sand) */}
                    <rect
                      x={centerX + 1.5}
                      y={yAgainst}
                      width={barWidth}
                      height={Math.max(hAgainst, 0)}
                      rx="1"
                      fill="#B8935A"
                    />
                    {bucket.goals_against > 0 ? (
                      <text
                        x={centerX + barWidth / 2 + 1.5}
                        y={yAgainst - 5}
                        textAnchor="middle"
                        fill="#5E5552"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="var(--font-mono)"
                      >
                        {bucket.goals_against}
                      </text>
                    ) : null}

                    {/* Interval X-axis label */}
                    <text
                      x={centerX}
                      y={height - 12}
                      textAnchor="middle"
                      fill="#181414"
                      fontSize="10.5"
                      fontWeight="500"
                      fontFamily="var(--font-mono)"
                    >
                      {bucket.interval}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Minimalist tabular breakdown */}
          <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  <th scope="col" className="px-3 py-2 text-start">
                    {t.methodology.sections.intervals.bucketHeaders[0]}
                  </th>
                  <th scope="col" className="px-3 py-2 text-end">
                    {t.club.intervals.goalsFor}
                  </th>
                  <th scope="col" className="px-3 py-2 text-end">
                    {t.club.intervals.goalsAgainst}
                  </th>
                  <th scope="col" className="px-3 py-2 text-end">
                    {t.club.intervals.net}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {intervals.map((bucket) => (
                  <tr key={bucket.interval}>
                    <th
                      scope="row"
                      className="px-3 py-2 text-start font-medium text-[var(--text-primary)]"
                    >
                      <BidiNum>{bucket.interval}</BidiNum>
                    </th>
                    <td className="px-3 py-2 text-end font-semibold text-[var(--accent-maroon)]">
                      <BidiNum>{bucket.goals_for}</BidiNum>
                    </td>
                    <td className="px-3 py-2 text-end text-[var(--text-secondary)]">
                      <BidiNum>{bucket.goals_against}</BidiNum>
                    </td>
                    <td className="px-3 py-2 text-end">
                      <DeltaBadge value={bucket.net} isInt />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
