"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BidiNum } from "@/components/BidiNum";
import { DeltaBadge } from "@/components/DeltaBadge";
import { GoalIntervalsChart } from "@/components/GoalIntervalsChart";
import { useLanguage } from "@/components/LanguageProvider";
import { MatchCardView } from "@/components/MatchCardView";
import { QfaQuotaSection } from "@/components/QfaQuotaSection";
import { formatDecimal, getLocalizedText, NA } from "@/lib/format";
import type {
  ClubProfile,
  LocalizedText,
  MatchCard,
  QfaQuotaRule,
} from "@/lib/types";

export interface ClubNavOption {
  club_id: string;
  name: LocalizedText;
}

export function ClubProfileClient({
  club,
  allClubs,
  qfaRule,
  clubMatches,
}: {
  club: ClubProfile | null;
  allClubs: ClubNavOption[];
  qfaRule: QfaQuotaRule;
  clubMatches: MatchCard[];
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();

  if (!club) {
    return (
      <div className="mx-auto max-w-2xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-secondary)]">
          <Link
            href="/"
            className="font-medium text-[var(--accent-maroon)] underline-offset-4 hover:underline"
          >
            {t.common.backToDashboard}
          </Link>
        </nav>

        <section className="editorial-panel rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <h1 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
            {t.club.unavailable.title}
          </h1>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.club.unavailable.body}
          </p>
          <p className="mt-2 max-w-[64ch] text-xs text-[var(--text-secondary)]">
            {t.club.unavailable.emptyHint}
          </p>

          {/* Clean single-line typographic N/A summary (no KPI card grid) */}
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-4">
            {[
              t.club.rankLabel,
              t.club.xRankLabel,
              t.club.pointsLabel,
              t.club.xptsLabel,
            ].map((label) => (
              <div key={label}>
                <dt className="text-[0.7rem] font-medium text-[var(--text-secondary)] uppercase tracking-wide">
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-semibold text-[var(--text-secondary)]">
                  <BidiNum>{NA}</BidiNum>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <Link
              href="/"
              className="font-semibold text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)]/50 underline-offset-4 hover:text-[var(--accent-maroon-hover)]"
            >
              {t.common.backToDashboard}
            </Link>
            <Link
              href="/methodology/"
              className="font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
            >
              {t.common.readMethodology}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Breadcrumb + Club Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]"
        >
          <Link
            href="/"
            className="hover:text-[var(--accent-maroon)] hover:underline"
          >
            {t.nav.dashboard}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <span>{t.club.breadcrumb}</span>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {getLocalizedText(club.name, locale)}
          </span>
        </nav>

        {allClubs.length > 1 ? (
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>{t.club.switcherLabel}</span>
            <select
              value={club.club_id}
              onChange={(e) => router.push(`/club/${e.target.value}/`)}
              className="min-h-8 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
            >
              {allClubs.map((c) => (
                <option key={c.club_id} value={c.club_id}>
                  {getLocalizedText(c.name, locale)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {/* Editorial Club Masthead + Horizontal Ledger Summary */}
      <section className="space-y-5 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--accent-maroon)]">
              {t.brand.title} · <BidiNum>{t.brand.seasonBadge}</BidiNum>
            </p>
            <h1
              className="font-editorial mt-1 font-semibold text-[var(--text-primary)]"
              style={{
                fontSize: "clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem)",
                lineHeight: 1.12,
              }}
            >
              {getLocalizedText(club.name, locale)}
            </h1>
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            {t.dashboard.table.colPlayed}:{" "}
            <BidiNum className="font-semibold text-[var(--text-primary)]">
              {club.summary.played}
            </BidiNum>
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.rankLabel} / {t.club.xRankLabel}
            </dt>
            <dd className="mt-1 flex items-baseline gap-2 text-xl font-bold text-[var(--text-primary)]">
              <BidiNum>#{club.summary.rank}</BidiNum>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                (
                <BidiNum>
                  {club.summary.expected_rank !== null
                    ? `#${club.summary.expected_rank}`
                    : NA}
                </BidiNum>
                )
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.pointsLabel} / {t.club.xptsLabel}
            </dt>
            <dd className="mt-1 flex items-baseline gap-1.5 text-xl font-bold text-[var(--text-primary)]">
              <BidiNum>{club.summary.points}</BidiNum>
              <span className="text-sm font-medium text-[var(--accent-sand)]">
                / <BidiNum>{formatDecimal(club.summary.xpts)}</BidiNum>
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.goalsForLabel} / {t.club.xgForLabel}
            </dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-2">
              <BidiNum className="text-lg font-bold text-[var(--text-primary)]">
                {`${club.summary.goals_for} / ${formatDecimal(club.summary.xg_for)}`}
              </BidiNum>
              <DeltaBadge value={club.summary.attack_goals_minus_xg} />
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.goalsAgainstLabel} / {t.club.xgAgainstLabel}
            </dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-2">
              <BidiNum className="text-lg font-bold text-[var(--text-primary)]">
                {`${club.summary.goals_against} / ${formatDecimal(club.summary.xg_against)}`}
              </BidiNum>
              <DeltaBadge
                value={club.summary.defense_goals_minus_xg}
                invertPolarity
              />
            </dd>
          </div>
        </dl>
      </section>

      {/* Asymmetric 2-Column Magazine Layout: Goal Intervals (5) | QFA 5+2 Quota (7) */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
        <div className="min-w-0 lg:col-span-5 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <GoalIntervalsChart
            intervals={club.goal_intervals}
            matchesAvailable={club.goal_events_matches_available}
            matchesPlayed={club.summary.played}
          />
        </div>

        <div className="min-w-0 border-t border-[var(--border-subtle)] pt-8 lg:col-span-7 lg:border-t-0 lg:ps-8 lg:pt-0">
          <QfaQuotaSection quota={club.qfa_quota} rule={qfaRule} />
        </div>
      </div>

      {/* Club Match Log */}
      <section
        className="space-y-4 border-t border-[var(--border-subtle)] pt-8"
        aria-labelledby="club-matches-heading"
      >
        <div>
          <h2
            id="club-matches-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.club.matches.heading}
          </h2>
          <p className="mt-0.5 max-w-[68ch] text-xs text-[var(--text-secondary)]">
            {t.club.matches.subheading}
          </p>
        </div>

        {clubMatches.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
            {t.club.matches.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {clubMatches.map((m) => (
              <MatchCardView key={m.match_id} match={m} showGoals />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
