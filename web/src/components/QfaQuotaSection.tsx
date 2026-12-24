"use client";

import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatPercent } from "@/lib/format";
import type {
  QfaQuotaBreakdown,
  QfaQuotaRule,
  QuotaGroupStats,
} from "@/lib/types";

function StackedShareRow({
  title,
  foreignPct,
  talentedPct,
  localPct,
  foreignLabel,
  talentedLabel,
  localLabel,
}: {
  title: string;
  foreignPct: number | null;
  talentedPct: number | null;
  localPct: number | null;
  foreignLabel: string;
  talentedLabel: string;
  localLabel: string;
}) {
  const { locale, t } = useLanguage();
  const hasAny =
    foreignPct !== null || talentedPct !== null || localPct !== null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--text-primary)]">{title}</span>
        <div className="flex flex-wrap items-center gap-3 text-[0.7rem] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-[1px] bg-[var(--accent-maroon)]"
            />
            {foreignLabel}{" "}
            {foreignPct !== null ? (
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {formatPercent(foreignPct, 1, t.common.na)}
              </BidiNum>
            ) : (
              <span className="font-semibold text-[var(--text-secondary)]">
                {t.common.na}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-[1px] bg-[var(--accent-sand)]"
            />
            {talentedLabel}{" "}
            {talentedPct !== null ? (
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {formatPercent(talentedPct, 1, t.common.na)}
              </BidiNum>
            ) : (
              <span className="font-semibold text-[var(--text-secondary)]">
                {t.common.na}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-[1px] bg-[var(--text-secondary)]"
            />
            {localLabel}{" "}
            {localPct !== null ? (
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {formatPercent(localPct, 1, t.common.na)}
              </BidiNum>
            ) : (
              <span className="font-semibold text-[var(--text-secondary)]">
                {t.common.na}
              </span>
            )}
          </span>
        </div>
      </div>

      {!hasAny ? (
        <div
          className={`flex h-2 items-center justify-end text-[0.7rem] text-[var(--text-secondary)] ${
            locale !== "ar" ? "font-mono tabular-nums" : ""
          }`}
        >
          <span>{t.common.na}</span>
        </div>
      ) : (
        <div
          dir="ltr"
          className="flex h-1.5 w-full overflow-hidden bg-[var(--border-subtle)]"
        >
          {foreignPct !== null && foreignPct > 0 ? (
            <div
              className="h-full bg-[var(--accent-maroon)]"
              style={{ width: `${Math.min(100, Math.max(0, foreignPct))}%` }}
              title={`${foreignLabel}: ${formatPercent(foreignPct, 1, t.common.na)}`}
            />
          ) : null}
          {talentedPct !== null && talentedPct > 0 ? (
            <div
              className="h-full bg-[var(--accent-sand)]"
              style={{ width: `${Math.min(100, Math.max(0, talentedPct))}%` }}
              title={`${talentedLabel}: ${formatPercent(talentedPct, 1, t.common.na)}`}
            />
          ) : null}
          {localPct !== null && localPct > 0 ? (
            <div
              className="h-full bg-[var(--text-secondary)]"
              style={{ width: `${Math.min(100, Math.max(0, localPct))}%` }}
              title={`${localLabel}: ${formatPercent(localPct, 1, t.common.na)}`}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

function UsageRow({
  label,
  capNote,
  extraNote,
  totalUsedLabel,
  used,
  totalUsed,
  cap,
  barColor,
  showCap = true,
}: {
  label: string;
  capNote?: string;
  extraNote?: string;
  totalUsedLabel?: string;
  used: number | null;
  totalUsed?: number | null;
  cap: number;
  barColor: string;
  showCap?: boolean;
}) {
  const { locale, t } = useLanguage();
  const pct = used !== null && cap > 0 ? Math.min(100, (used / cap) * 100) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-[var(--text-secondary)]">{label}</span>
        {used !== null ? (
          <BidiNum className="shrink-0 font-semibold text-[var(--text-primary)]">
            {showCap ? `${used} / ${cap}` : String(used)}
          </BidiNum>
        ) : (
          <span
            className={`shrink-0 font-semibold text-[var(--text-secondary)] ${
              locale !== "ar" ? "font-mono tabular-nums" : ""
            }`}
          >
            {t.common.na}
          </span>
        )}
      </div>
      {showCap ? (
        <div dir="ltr" className="h-[3px] w-full bg-[var(--border-subtle)]">
          <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      {capNote ? (
        <p className="text-[0.6875rem] leading-snug text-[var(--text-secondary)]">
          {capNote}
        </p>
      ) : null}
      {extraNote ? (
        <p className="text-[0.6875rem] leading-snug text-[var(--text-secondary)]">
          {extraNote}
        </p>
      ) : null}
      {totalUsedLabel ? (
        <p className="flex items-baseline justify-between gap-2 border-t border-dashed border-[var(--border-subtle)] pt-1.5 text-[0.6875rem] text-[var(--text-secondary)]">
          <span>{totalUsedLabel}</span>
          {totalUsed !== null && totalUsed !== undefined ? (
            <BidiNum className="shrink-0 font-semibold text-[var(--text-primary)]">
              {totalUsed}
            </BidiNum>
          ) : (
            <span className="shrink-0 font-semibold">{t.common.na}</span>
          )}
        </p>
      ) : null}
    </div>
  );
}

export function QfaQuotaSection({
  quota,
  rule,
}: {
  quota: QfaQuotaBreakdown;
  rule: QfaQuotaRule;
}) {
  const { t } = useLanguage();

  const rows: Array<{
    key: string;
    label: string;
    swatch: string;
    stats: QuotaGroupStats;
    highlight?: boolean;
  }> = [
    {
      key: "foreign",
      label: t.club.quota.foreign,
      swatch: "bg-[var(--accent-maroon)]",
      stats: quota.by_category.foreign,
    },
    {
      key: "talented",
      label: t.club.quota.talented,
      swatch: "bg-[var(--accent-sand)]",
      stats: quota.by_category.talented,
    },
    {
      key: "quota_group",
      label: t.club.quota.quotaGroup,
      swatch: "bg-[var(--accent-maroon)]",
      stats: quota.quota_group_vs_local.foreign_plus_talented,
      highlight: true,
    },
    {
      key: "local",
      label: t.club.quota.local,
      swatch: "bg-[var(--text-secondary)]",
      stats: quota.quota_group_vs_local.local,
    },
  ];

  return (
    <section aria-labelledby="quota-heading" className="space-y-5">
      {/* Header + 5+2 rule indicator */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="quota-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.club.quota.heading}
          </h2>
          <p className="mt-0.5 max-w-[60ch] text-xs text-[var(--text-secondary)]">
            {t.club.quota.subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="border-s-[3px] border-[var(--accent-maroon)] ps-2 font-semibold text-[var(--text-primary)]">
            {t.club.quota.ruleLabel}:{" "}
            <BidiNum className="text-[var(--accent-maroon)]">
              {rule.max_foreign}+{rule.max_talented}
            </BidiNum>
          </span>
          <span className="text-[var(--text-secondary)]">
            {t.club.quota.lineupsCoverage}:{" "}
            <BidiNum className="font-semibold text-[var(--text-primary)]">
              {quota.matches_with_lineups}
            </BidiNum>
          </span>
        </div>
      </div>

      {quota.matches_with_lineups === 0 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
          {t.club.quota.empty}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Peak usage + stacked share bars in clean editorial surface */}
          <div className="space-y-4 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <UsageRow
                label={t.club.quota.peakForeign}
                capNote={t.club.quota.peakForeignCapNote}
                extraNote={t.club.quota.foreignEstimateNote}
                totalUsedLabel={t.club.quota.totalUsedInMatch}
                used={
                  quota.quota_usage.max_foreign_starters_in_match ??
                  quota.quota_usage.max_foreign_in_match
                }
                totalUsed={quota.quota_usage.max_foreign_in_match}
                cap={quota.quota_usage.foreign_cap}
                barColor="bg-[var(--accent-maroon)]"
                showCap={false}
              />
              <UsageRow
                label={t.club.quota.peakTalented}
                capNote={t.club.quota.peakTalentedCapNote}
                totalUsedLabel={t.club.quota.totalUsedInMatch}
                used={
                  quota.quota_usage.max_talented_starters_in_match ??
                  quota.quota_usage.max_talented_in_match
                }
                totalUsed={quota.quota_usage.max_talented_in_match}
                cap={quota.quota_usage.talented_cap}
                barColor="bg-[var(--accent-sand)]"
              />
            </div>

            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <StackedShareRow
                title={t.club.quota.minutesShareTitle}
                foreignPct={quota.by_category.foreign.minutes_share_pct}
                talentedPct={quota.by_category.talented.minutes_share_pct}
                localPct={quota.by_category.local.minutes_share_pct}
                foreignLabel={t.club.quota.foreign}
                talentedLabel={t.club.quota.talented}
                localLabel={t.club.quota.local}
              />
              <StackedShareRow
                title={t.club.quota.giShareTitle}
                foreignPct={quota.by_category.foreign.goal_involvements_share_pct}
                talentedPct={
                  quota.by_category.talented.goal_involvements_share_pct
                }
                localPct={quota.by_category.local.goal_involvements_share_pct}
                foreignLabel={t.club.quota.foreign}
                talentedLabel={t.club.quota.talented}
                localLabel={t.club.quota.local}
              />
            </div>
          </div>

          {/* Clean Financial-Newspaper QFA 5+2 Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label={t.club.quota.groupVsLocalTitle}
            className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <table className="w-full min-w-[34rem] border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  <th scope="col" className="px-3 py-2.5 text-start">
                    {t.club.quota.colCategory}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.club.quota.colUniquePlayers}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.club.quota.colAppearances}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.club.quota.colMinutes}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.club.quota.colMinutesPct}
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-end">
                    {t.club.quota.colGoals}
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-end">
                    {t.club.quota.colAssists}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.club.quota.colGi}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end">
                    {t.club.quota.colGiPct}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {rows.map((row) => (
                  <tr
                    key={row.key}
                    className={
                      row.highlight
                        ? "bg-[var(--bg-canvas)] font-semibold"
                        : "bg-[var(--bg-surface)]"
                    }
                  >
                    <th
                      scope="row"
                      className={`px-3 py-2.5 text-start font-semibold text-[var(--text-primary)] ${
                        row.highlight
                          ? "border-s-2 border-[var(--accent-maroon)]"
                          : ""
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-[1px] ${row.swatch}`}
                        />
                        {row.label}
                      </span>
                    </th>
                    <td className="px-2.5 py-2.5 text-end text-[var(--text-secondary)]">
                      <BidiNum>{row.stats.unique_players}</BidiNum>
                    </td>
                    <td className="px-2.5 py-2.5 text-end text-[var(--text-secondary)]">
                      <BidiNum>{row.stats.appearances}</BidiNum>
                    </td>
                    <td className="px-2.5 py-2.5 text-end text-[var(--text-primary)]">
                      <BidiNum>{row.stats.minutes_played}</BidiNum>
                    </td>
                    <td className="px-2.5 py-2.5 text-end text-[var(--text-secondary)]">
                      {row.stats.minutes_share_pct !== null ? (
                        <BidiNum>
                          {formatPercent(
                            row.stats.minutes_share_pct,
                            1,
                            t.common.na,
                          )}
                        </BidiNum>
                      ) : (
                        <span>{t.common.na}</span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-end text-[var(--text-secondary)]">
                      <BidiNum>{row.stats.goals}</BidiNum>
                    </td>
                    <td className="px-2 py-2.5 text-end text-[var(--text-secondary)]">
                      <BidiNum>{row.stats.assists}</BidiNum>
                    </td>
                    <td className="px-2.5 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                      <BidiNum>{row.stats.goal_involvements}</BidiNum>
                    </td>
                    <td className="px-3 py-2.5 text-end font-semibold text-[var(--accent-maroon)]">
                      {row.stats.goal_involvements_share_pct !== null ? (
                        <BidiNum>
                          {formatPercent(
                            row.stats.goal_involvements_share_pct,
                            1,
                            t.common.na,
                          )}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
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
