"use client";

import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatDateTime,
  formatDecimal,
  formatPercent,
  formatSignedDecimal,
} from "@/lib/format";
import type { ModelValidationMetrics, QfaQuotaRule } from "@/lib/types";

export function MethodologyClient({
  season,
  league,
  qfaRule,
  matchesFinished,
  matchesWithXg,
  generatedAt = null,
  modelValidation = null,
}: {
  season: string;
  league: string;
  qfaRule: QfaQuotaRule;
  matchesFinished: number;
  matchesWithXg: number;
  generatedAt?: string | null;
  modelValidation?: ModelValidationMetrics | null;
}) {
  const { locale, t } = useLanguage();

  return (
    <article className="mx-auto max-w-2xl space-y-10">
      {/* Header */}
      <header className="space-y-4">
        <Link
          href="/"
          className="inline-block text-xs font-medium text-[var(--accent-maroon)] underline-offset-4 hover:underline"
        >
          {t.common.backToDashboard}
        </Link>

        <p className="text-xs font-semibold tracking-wide text-[var(--accent-maroon)] uppercase">
          {t.methodology.eyebrow}
        </p>

        <h1
          className="font-editorial font-semibold text-[var(--text-primary)]"
          style={{
            fontSize: "clamp(1.9rem, 1.4rem + 1.8vw, 2.6rem)",
            lineHeight: 1.12,
          }}
        >
          {t.methodology.title}
        </h1>

        <p className="font-editorial text-lg leading-relaxed text-[var(--text-secondary)]">
          {t.methodology.description}
        </p>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[var(--border-subtle)] py-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="font-medium text-[var(--text-secondary)]">
              {t.methodology.seasonLabel}
            </dt>
            <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
              <BidiNum>{season}</BidiNum>
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--text-secondary)]">
              {t.methodology.leagueLabel}
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-[var(--text-primary)]">
              {league}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--text-secondary)]">
              {t.methodology.quotaRuleLabel}
            </dt>
            <dd className="mt-0.5 font-semibold text-[var(--accent-maroon)]">
              <BidiNum>
                {qfaRule.max_foreign}+{qfaRule.max_talented}
              </BidiNum>
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--text-secondary)]">
              {t.methodology.xgMatchesLabel}
            </dt>
            <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
              <BidiNum>
                {matchesWithXg}/{matchesFinished}
              </BidiNum>
            </dd>
          </div>
          {generatedAt ? (
            <div className="col-span-2 sm:col-span-4">
              <dt className="inline font-medium text-[var(--text-secondary)]">
                {t.methodology.dataUpdatedLabel}
                {locale === "fr" ? " " : ": "}
              </dt>
              <dd className="inline font-semibold text-[var(--text-primary)]">
                <BidiNum>{formatDateTime(generatedAt, locale)}</BidiNum>
              </dd>
            </div>
          ) : null}
        </dl>
      </header>

      {/* Section 1: xG & xPTS */}
      <section className="space-y-4">
        <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
          {t.methodology.sections.xpts.title}
        </h2>

        <aside className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-4">
          <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            {t.methodology.sections.xpts.xgSummaryTitle}
          </h3>
          <p className="font-editorial mt-1.5 text-base leading-relaxed text-[var(--text-primary)]">
            {t.methodology.sections.xpts.xgSummaryBody}
          </p>
          <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
            {t.methodology.sections.xpts.xgWeightsLine}
          </p>
        </aside>

        <p className="font-editorial text-base leading-relaxed text-[var(--text-primary)]">
          {t.methodology.sections.xpts.p1}
        </p>
        <p className="font-editorial text-base leading-relaxed text-[var(--text-primary)]">
          {t.methodology.sections.xpts.p2}
        </p>

        <div className="space-y-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] px-4 py-4">
          <div
            dir="ltr"
            className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--text-primary)] sm:text-[0.8125rem]"
          >
            <p>
              <span className="whitespace-nowrap">P(H = i, A = j) =</span>{" "}
              <span className="whitespace-nowrap">(e^(-xG_home) · xG_home^i / i!)</span>{" "}
              <span className="whitespace-nowrap">× (e^(-xG_away) · xG_away^j / j!)</span>
            </p>
            <p className="mt-2 text-[var(--text-secondary)]">
              P_win_home = Σ P(i &gt; j) &nbsp;|&nbsp; P_draw = Σ P(i = j)
              &nbsp;|&nbsp; P_win_away = Σ P(i &lt; j)
            </p>
          </div>

          <p className="border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {t.methodology.sections.xpts.formulaNote}
          </p>

          <div
            dir="ltr"
            className="overflow-x-auto font-mono text-xs leading-relaxed font-semibold text-[var(--accent-maroon)] sm:text-[0.8125rem]"
          >
            <p>
              xPTS_home = 3 × P_win_home + P_draw &nbsp;|&nbsp; xPTS_away = 3 ×
              P_win_away + P_draw
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {t.methodology.sections.xpts.deltaBulletsTitle}
          </h3>
          <ul className="font-editorial list-disc space-y-1.5 ps-5 text-base leading-relaxed text-[var(--text-primary)]">
            <li>{t.methodology.sections.xpts.bulletAttack}</li>
            <li>{t.methodology.sections.xpts.bulletDefense}</li>
            <li>{t.methodology.sections.xpts.bulletPoints}</li>
          </ul>
        </div>

        <aside className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-sand)] bg-[var(--bg-surface)] p-4">
          <h3 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            {t.methodology.sections.xpts.missingXgTitle}
          </h3>
          <p className="font-editorial mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.methodology.sections.xpts.missingXgBody}
          </p>
        </aside>
      </section>

      {/* Section 2: 15-minute intervals */}
      <section className="space-y-4 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
          {t.methodology.sections.intervals.title}
        </h2>

        <p className="font-editorial text-base leading-relaxed text-[var(--text-primary)]">
          {t.methodology.sections.intervals.p1}
        </p>

        <div className="overflow-x-auto border-y border-[var(--text-primary)]/20 bg-[var(--bg-surface)]">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                <th scope="col" className="px-4 py-2.5 text-start">
                  {t.methodology.sections.intervals.bucketHeaders[0]}
                </th>
                <th scope="col" className="px-4 py-2.5 text-start">
                  {t.methodology.sections.intervals.bucketHeaders[1]}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {t.methodology.sections.intervals.buckets.map(
                ([interval, desc]) => (
                  <tr key={interval}>
                    <th
                      scope="row"
                      className="px-4 py-2.5 text-start font-semibold text-[var(--accent-maroon)]"
                    >
                      <BidiNum>{interval}</BidiNum>
                    </th>
                    <td className="font-editorial px-4 py-2.5 text-[var(--text-primary)]">
                      {desc}
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.methodology.sections.intervals.ownGoalNote}
        </p>
      </section>

      {/* Section 3: QFA 5+2 Quota */}
      <section className="space-y-4 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
          {t.methodology.sections.quota.title}
        </h2>

        <p className="font-editorial text-base leading-relaxed text-[var(--text-primary)]">
          {t.methodology.sections.quota.p1}
        </p>

        <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-baseline">
            <dt className="text-xs font-semibold text-[var(--accent-maroon)] uppercase">
              {t.club.quota.foreign}
            </dt>
            <dd className="font-editorial text-sm text-[var(--text-primary)]">
              {t.methodology.sections.quota.foreignRule}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-baseline">
            <dt className="text-xs font-semibold text-[var(--accent-sand)] uppercase">
              {t.club.quota.talented}
            </dt>
            <dd className="font-editorial text-sm text-[var(--text-primary)]">
              {t.methodology.sections.quota.talentedRule}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:items-baseline">
            <dt className="text-xs font-semibold text-[var(--text-secondary)] uppercase">
              {t.club.quota.local}
            </dt>
            <dd className="font-editorial text-sm text-[var(--text-primary)]">
              {t.methodology.sections.quota.localRule}
            </dd>
          </div>
        </dl>

        <p className="font-editorial text-sm leading-relaxed text-[var(--text-secondary)]">
          {t.methodology.sections.quota.metricsNote}
        </p>
      </section>

      {/* Section 4: Empirical Model Calibration & Brier Score Validation */}
      {modelValidation && modelValidation.matches_evaluated > 0 ? (
        <section
          data-testid="methodology-validation-section"
          className="space-y-4 border-t border-[var(--border-subtle)] pt-8"
        >
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
            {t.methodology.sections.validation.title}
          </h2>
          <p className="font-editorial text-base leading-relaxed text-[var(--text-primary)]">
            {t.methodology.sections.validation.p1}
          </p>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-xs sm:grid-cols-4">
            <div>
              <dt className="font-medium text-[var(--text-secondary)]">
                {t.methodology.sections.validation.matchesEvaluatedLabel}
              </dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                <BidiNum>{modelValidation.matches_evaluated}</BidiNum>
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--text-secondary)]">
                {t.methodology.sections.validation.goalsVsXgLabel}
              </dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                <BidiNum>
                  {`${modelValidation.total_actual_goals} / ${formatDecimal(modelValidation.total_expected_goals, 1)}`}
                </BidiNum>
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--text-secondary)]">
                {t.methodology.sections.validation.brierLabel}
              </dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--accent-maroon)]">
                {modelValidation.brier_score_1x2 !== null &&
                modelValidation.brier_score_1x2 !== undefined ? (
                  <BidiNum>
                    {formatDecimal(modelValidation.brier_score_1x2, 4)}
                  </BidiNum>
                ) : (
                  t.common.na
                )}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--text-secondary)]">
                {t.methodology.sections.validation.skillLabel}
              </dt>
              <dd className="mt-0.5 text-base font-bold text-[var(--data-positive)]">
                {modelValidation.brier_skill_score_pct !== null &&
                modelValidation.brier_skill_score_pct !== undefined ? (
                  <BidiNum>
                    {`${formatSignedDecimal(modelValidation.brier_skill_score_pct, 1)}%`}
                  </BidiNum>
                ) : (
                  t.common.na
                )}
              </dd>
            </div>
          </dl>

          {modelValidation.calibration_bins.length > 0 ? (
            <div className="overflow-x-auto border-y border-[var(--text-primary)]/20 bg-[var(--bg-surface)]">
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                    <th scope="col" className="px-4 py-2.5 text-start">
                      {t.methodology.sections.validation.binHeaders[0]}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-end">
                      {t.methodology.sections.validation.binHeaders[1]}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-end">
                      {t.methodology.sections.validation.binHeaders[2]}
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-end">
                      {t.methodology.sections.validation.binHeaders[3]}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {modelValidation.calibration_bins.map((bin) => (
                    <tr key={bin.label}>
                      <th
                        scope="row"
                        className="px-4 py-2.5 text-start font-medium text-[var(--text-primary)]"
                      >
                        {t.methodology.sections.validation.bins[bin.label]}
                      </th>
                      <td className="px-3 py-2.5 text-end text-[var(--text-secondary)]">
                        <BidiNum>{bin.predictions_count}</BidiNum>
                      </td>
                      <td className="px-3 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                        {bin.mean_predicted_pct !== null &&
                        bin.mean_predicted_pct !== undefined ? (
                          <BidiNum>
                            {formatPercent(bin.mean_predicted_pct, 1)}
                          </BidiNum>
                        ) : (
                          t.common.na
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-end font-bold text-[var(--accent-maroon)]">
                        {bin.actual_hit_rate_pct !== null &&
                        bin.actual_hit_rate_pct !== undefined ? (
                          <BidiNum>
                            {formatPercent(bin.actual_hit_rate_pct, 1)}
                          </BidiNum>
                        ) : (
                          t.common.na
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Section 5: Platform Scope & Technical Reference */}
      <section className="space-y-4 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
          {t.methodology.sections.colophon.title}
        </h2>
        <p className="font-editorial text-base leading-relaxed text-[var(--text-primary)]">
          {t.methodology.sections.colophon.body}
        </p>
        <p className="font-editorial text-sm leading-relaxed text-[var(--text-secondary)]">
          {t.methodology.sections.colophon.youthNote}
        </p>

        <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs">
          <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:items-baseline">
            <dt className="font-semibold text-[var(--text-secondary)] uppercase">
              {t.methodology.sections.colophon.authorHeading}
            </dt>
            <dd className="font-semibold text-[var(--text-primary)]">
              {t.methodology.sections.colophon.authorRole}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:items-baseline">
            <dt className="font-semibold text-[var(--text-secondary)] uppercase">
              {t.methodology.sections.colophon.contactLabel}
            </dt>
            <dd>
              <a
                href="mailto:benzinebwal@gmail.com"
                dir="ltr"
                className="font-mono font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                benzinebwal@gmail.com
              </a>
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:items-baseline">
            <dt className="font-semibold text-[var(--text-secondary)] uppercase">
              {t.methodology.sections.colophon.liveUrlLabel}
            </dt>
            <dd>
              <a
                href="https://qsl-analytics-2027.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-mono font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                https://qsl-analytics-2027.pages.dev/
              </a>
            </dd>
          </div>
        </dl>
      </section>
    </article>
  );
}
