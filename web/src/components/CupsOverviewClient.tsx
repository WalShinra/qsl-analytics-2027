"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDateTime, getLocalizedText } from "@/lib/format";
import type { CompetitionIndexEntry, CompetitionsIndexOutput } from "@/lib/types";

function CupDossierRow({ cup }: { cup: CompetitionIndexEntry }) {
  const { locale, t } = useLanguage();
  const c = t.cups;

  const statusLabel = c.statusLabels[cup.status];
  const formatLabel = c.formatLabels[cup.format];

  return (
    <article
      data-testid={`cup-card-${cup.id}`}
      className="grid grid-cols-1 gap-5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:grid-cols-12 lg:gap-0"
    >
      {/* Left 7 columns: Identity, status, stage, action */}
      <div className="min-w-0 space-y-3 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded-[2px] border px-2 py-0.5 font-semibold ${
              cup.status === "completed"
                ? "border-[var(--accent-maroon)] text-[var(--accent-maroon)]"
                : cup.status === "in_progress"
                  ? "border-[var(--accent-sand)] text-[var(--text-primary)]"
                  : "border-[var(--border-strong)] text-[var(--text-secondary)]"
            }`}
          >
            {statusLabel}
          </span>
          <span className="text-[var(--text-secondary)]">{formatLabel}</span>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <BidiNum className="text-[var(--text-secondary)]">
            {cup.season}
          </BidiNum>
        </div>

        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
          <Link
            href={`/cups/${cup.id}/`}
            className="underline decoration-[var(--border-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[var(--accent-maroon)] hover:decoration-[var(--accent-maroon)]"
          >
            {getLocalizedText(cup.name, locale)}
          </Link>
        </h2>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-[var(--text-secondary)]">{c.meta.currentStage}</dt>
            <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
              {cup.current_stage_name
                ? getLocalizedText(cup.current_stage_name, locale)
                : t.common.na}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-secondary)]">{c.meta.matchesPlayed}</dt>
            <dd className="mt-0.5 font-mono font-semibold text-[var(--text-primary)]">
              <BidiNum>{`${cup.matches_finished}/${cup.matches_total}`}</BidiNum>
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-secondary)]">
              {c.meta.clubsParticipating}
            </dt>
            <dd className="mt-0.5 font-mono font-semibold text-[var(--text-primary)]">
              <BidiNum>{cup.clubs_count}</BidiNum>
            </dd>
          </div>
        </dl>
      </div>

      {/* Right 5 columns: Winner / Runner-up or Next Kickoff + CTA */}
      <div className="flex min-w-0 flex-col justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0">
        {cup.winner ? (
          <div className="space-y-3">
            <div className="border-s-[3px] border-s-[var(--accent-maroon)] ps-3">
              <p className="text-[0.6875rem] font-semibold tracking-wide text-[var(--accent-maroon)] uppercase">
                {c.meta.winner}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <ClubCrest
                  club={cup.winner}
                  locale={locale}
                  size={24}
                  framed={false}
                  decorative
                />
                <span className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                  {getLocalizedText(cup.winner.name, locale)}
                </span>
              </div>
            </div>

            {cup.runner_up ? (
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>{c.meta.runnerUp}:</span>
                <ClubCrest
                  club={cup.runner_up}
                  locale={locale}
                  size={16}
                  framed={false}
                  decorative
                />
                <span className="font-medium text-[var(--text-primary)]">
                  {getLocalizedText(cup.runner_up.name, locale)}
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1.5 border-s-[3px] border-s-[var(--accent-sand)] ps-3">
            <p className="text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              {c.meta.nextKickoff}
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {cup.next_kickoff_utc ? (
                <BidiNum>
                  {formatDateTime(cup.next_kickoff_utc, locale)}
                </BidiNum>
              ) : (
                t.common.na
              )}
            </p>
          </div>
        )}

        <div className="flex items-center justify-end">
          <Link
            href={`/cups/${cup.id}/`}
            className="inline-flex min-h-9 items-center rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--accent-maroon)] transition-colors hover:bg-[var(--accent-maroon)] hover:text-white"
          >
            {c.openCup}
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CupsOverviewClient({
  data,
}: {
  data: CompetitionsIndexOutput;
}) {
  const { t } = useLanguage();
  const c = t.cups;

  return (
    <div className="min-w-0 max-w-full space-y-6">
      <header className="grid grid-cols-1 gap-4 border-b border-[var(--border-subtle)] pb-5 lg:grid-cols-12 lg:items-end lg:gap-0">
        <div className="min-w-0 space-y-1.5 lg:col-span-8 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <p className="text-xs font-semibold text-[var(--accent-maroon)]">
            {c.eyebrow}
          </p>
          <h1
            className="font-editorial font-semibold text-[var(--text-primary)]"
            style={{
              fontSize: "clamp(1.6rem, 1.25rem + 1.35vw, 2.35rem)",
              lineHeight: 1.12,
            }}
          >
            {c.title}
          </h1>
          <p className="max-w-[66ch] text-sm text-[var(--text-secondary)]">
            {c.subtitle}
          </p>
        </div>

        <aside className="min-w-0 border-s-[3px] border-s-[var(--accent-maroon)] ps-3.5 text-xs text-[var(--text-secondary)] lg:col-span-4 lg:ms-8">
          {c.isolationNote}
        </aside>
      </header>

      {data.competitions.length === 0 ? (
        <section className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
            {c.unavailable.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {c.unavailable.body}
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {data.competitions.map((cup) => (
            <CupDossierRow key={cup.id} cup={cup} />
          ))}
        </div>
      )}
    </div>
  );
}
