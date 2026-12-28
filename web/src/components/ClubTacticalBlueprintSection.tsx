"use client";

import React from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerLink } from "@/components/PlayerLink";
import {
  formatDecimal,
  formatPercent,
  getPlayerDisplayName,
} from "@/lib/format";
import { shortName } from "@/lib/pitch";
import type {
  ClubBestXI,
  ClubFormationUsage,
  GoalPartnership,
  PlayerCategory,
} from "@/lib/types";

function categoryRingColor(cat: PlayerCategory): string {
  if (cat === "local") return "#8A1538";
  if (cat === "talented") return "#B8935A";
  return "#5E5552";
}

export function ClubTacticalBlueprintSection({
  bestXi,
  formationsUsed = [],
  goalPartnerships = [],
}: {
  bestXi?: ClubBestXI | null;
  formationsUsed?: ClubFormationUsage[];
  goalPartnerships?: GoalPartnership[];
}) {
  const { locale, t } = useLanguage();
  const isArabic = locale === "ar";
  const labelFont = isArabic
    ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
    : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";
  const monoFont = "var(--font-jetbrains-mono), 'JetBrains Mono', monospace";

  const hasXi = Boolean(bestXi && bestXi.starters.length === 11);
  const starters = bestXi?.starters ?? [];
  const maxLine = starters.reduce(
    (acc, p) => Math.max(acc, p.formation_line),
    4,
  );

  const W = 720;
  const H = 430;
  const px = 24;
  const py = 24;
  const pw = W - 48;
  const ph = H - 48;

  return (
    <div
      data-testid="club-tactical-blueprint-section"
      className="grid grid-cols-1 gap-10 border-t border-[var(--border-subtle)] pt-8 lg:grid-cols-12 lg:gap-0"
    >
      {/* Left 7 cols: Most-Used Starting XI SVG Pitch + Formations Used */}
      <section
        aria-labelledby="club-best-xi-heading"
        className="min-w-0 space-y-4 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="club-best-xi-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.club.bestXi.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.club.bestXi.subheading}
            </p>
          </div>
          {bestXi?.formation ? (
            <span className="rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent-maroon)]">
              <BidiNum>{bestXi.formation}</BidiNum>
            </span>
          ) : null}
        </div>

        {!hasXi ? (
          <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
            {t.club.bestXi.empty}
          </div>
        ) : (
          <div
            dir="ltr"
            className="rounded-[2px] border border-[var(--border-subtle)] bg-[#FAF8F5] p-2"
          >
            <svg
              role="img"
              aria-label={t.club.bestXi.pitchAria}
              direction="ltr"
              viewBox={`0 0 ${W} ${H}`}
              style={{
                direction: "ltr",
                display: "block",
                width: "100%",
                height: "auto",
              }}
            >
              <rect x={0} y={0} width={W} height={H} fill="#FAF8F5" />
              <rect
                x={px}
                y={py}
                width={pw}
                height={ph}
                fill="#FFFFFF"
                stroke="#D5CEC4"
                strokeWidth={1.2}
              />
              {/* Halfway line & center circle */}
              <line
                x1={W / 2}
                y1={py}
                x2={W / 2}
                y2={py + ph}
                stroke="#E6E0D8"
                strokeWidth={1.2}
              />
              <circle
                cx={W / 2}
                cy={H / 2}
                r={46}
                fill="none"
                stroke="#E6E0D8"
                strokeWidth={1.2}
              />
              {/* Left penalty & 6-yard box */}
              <rect
                x={px}
                y={H / 2 - 96}
                width={92}
                height={192}
                fill="none"
                stroke="#E6E0D8"
                strokeWidth={1.2}
              />
              <rect
                x={px}
                y={H / 2 - 44}
                width={34}
                height={88}
                fill="none"
                stroke="#E6E0D8"
                strokeWidth={1.2}
              />
              {/* Right penalty & 6-yard box */}
              <rect
                x={px + pw - 92}
                y={H / 2 - 96}
                width={92}
                height={192}
                fill="none"
                stroke="#E6E0D8"
                strokeWidth={1.2}
              />
              <rect
                x={px + pw - 34}
                y={H / 2 - 44}
                width={34}
                height={88}
                fill="none"
                stroke="#E6E0D8"
                strokeWidth={1.2}
              />

              {/* Subtle attacking arrow */}
              <text
                x={W / 2}
                y={py + 14}
                textAnchor="middle"
                fill="#8C827D"
                style={{
                  fontFamily: monoFont,
                  fontSize: "10px",
                  fontWeight: 600,
                }}
              >
                {bestXi?.formation ? `${bestXi.formation} →` : "→"}
              </text>

              {starters.map((p) => {
                const denom = Math.max(1, maxLine - 1);
                const x =
                  78 + ((p.formation_line - 1) / denom) * (W - 156);
                const clampedSide = Math.max(10, Math.min(90, p.field_side));
                const y = 62 + (clampedSide / 100) * (H - 128);
                const ring = categoryRingColor(p.category);
                const rawName = getPlayerDisplayName(
                  p.name,
                  p.name_ar,
                  locale,
                  t.common.na,
                );
                const label = shortName(rawName);
                const badgeText =
                  p.jersey_number !== null && p.jersey_number !== undefined
                    ? String(p.jersey_number)
                    : p.position_group ?? "";

                return (
                  <a
                    key={p.player_id}
                    href={`/player/${p.player_id}/`}
                  >
                    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
                      <circle
                        cx={0}
                        cy={0}
                        r={19}
                        fill="#FFFFFF"
                        stroke={ring}
                        strokeWidth={2.4}
                      />
                      <text
                        x={0}
                        y={1}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#181414"
                        style={{
                          fontFamily: monoFont,
                          fontSize: "11.5px",
                          fontWeight: 700,
                        }}
                      >
                        {badgeText}
                      </text>

                      {p.avg_rating !== null && p.avg_rating !== undefined ? (
                        <g transform="translate(17, -15)">
                          <rect
                            x={-15}
                            y={-8}
                            width={30}
                            height={16}
                            rx={2}
                            fill={p.avg_rating >= 7.5 ? "#8A1538" : "#181414"}
                          />
                          <text
                            x={0}
                            y={0.5}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#FFFFFF"
                            style={{
                              fontFamily: monoFont,
                              fontSize: "9.5px",
                              fontWeight: 700,
                            }}
                          >
                            {p.avg_rating.toFixed(1)}
                          </text>
                        </g>
                      ) : null}

                      <rect
                        x={-44}
                        y={22}
                        width={88}
                        height={27}
                        rx={2}
                        fill="#FAF8F5"
                        fillOpacity={0.94}
                      />
                      <text
                        x={0}
                        y={31}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#181414"
                        style={{
                          fontFamily: labelFont,
                          fontSize: "10.5px",
                          fontWeight: 700,
                          unicodeBidi: "plaintext",
                        }}
                      >
                        {label}
                      </text>
                      <text
                        x={0}
                        y={43}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#5E5552"
                        style={{
                          fontFamily: labelFont,
                          fontSize: "9px",
                          fontWeight: 500,
                          unicodeBidi: "plaintext",
                        }}
                      >
                        {`${p.starts} ${t.club.bestXi.startsSuffix}`}
                      </text>
                    </g>
                  </a>
                );
              })}
            </svg>
          </div>
        )}

        {formationsUsed.length > 0 ? (
          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.bestXi.formationsHeading}
            </h3>
            <div className="flex flex-wrap gap-2">
              {formationsUsed.map((f) => (
                <div
                  key={f.formation}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                >
                  <BidiNum className="font-bold text-[var(--accent-maroon)]">
                    {f.formation}
                  </BidiNum>
                  <span className="text-[var(--text-secondary)]">
                    <BidiNum>{formatPercent(f.share_pct, 0)}</BidiNum> (
                    <BidiNum>{f.matches}</BidiNum>{" "}
                    {t.club.bestXi.matchesSuffix})
                  </span>
                  {f.points_per_match !== null &&
                  f.points_per_match !== undefined ? (
                    <span className="border-s border-[var(--border-subtle)] ps-2 font-semibold text-[var(--text-primary)]">
                      <BidiNum>{formatDecimal(f.points_per_match, 2)}</BidiNum>{" "}
                      {t.club.bestXi.ppmSuffix}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Right 5 cols: Assist -> Scorer Goal Combinations */}
      <section
        aria-labelledby="club-partnerships-heading"
        className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0"
      >
        <div>
          <h2
            id="club-partnerships-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.club.partnerships.heading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.club.partnerships.subheading}
          </p>
        </div>

        {goalPartnerships.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
            {t.club.partnerships.empty}
          </div>
        ) : (
          <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full border-collapse text-xs sm:text-[0.8125rem]">
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  <th scope="col" className="px-3 py-2.5 text-start">
                    {t.club.partnerships.colAssister}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-start">
                    {t.club.partnerships.colScorer}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end">
                    {t.club.partnerships.colGoals}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {goalPartnerships.map((gp) => {
                  const assisterDisplay = getPlayerDisplayName(
                    gp.assister_name,
                    gp.assister_name_ar,
                    locale,
                    t.common.na,
                  );
                  const scorerDisplay = getPlayerDisplayName(
                    gp.scorer_name,
                    gp.scorer_name_ar,
                    locale,
                    t.common.na,
                  );
                  return (
                    <tr key={`${gp.assister_id}-${gp.scorer_id}`}>
                      <td className="px-3 py-2.5 text-start">
                        <PlayerLink
                          playerId={gp.assister_id}
                          name={assisterDisplay}
                          className="font-medium text-[var(--text-primary)]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-start">
                        <PlayerLink
                          playerId={gp.scorer_id}
                          name={scorerDisplay}
                          className="font-semibold text-[var(--text-primary)]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-end">
                        <BidiNum className="font-bold text-[var(--accent-maroon)]">
                          {gp.goals}
                        </BidiNum>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
