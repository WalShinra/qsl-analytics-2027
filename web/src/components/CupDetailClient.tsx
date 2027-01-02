"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { CupBracket } from "@/components/CupBracket";
import { CupGroupTables } from "@/components/CupGroupTables";
import { CupTopStats } from "@/components/CupTopStats";
import { useLanguage } from "@/components/LanguageProvider";
import { getLocalizedText } from "@/lib/format";
import type { CompetitionIndexEntry, CupOutput } from "@/lib/types";

export function CupDetailClient({
  cup,
  allCups = [],
}: {
  cup: CupOutput | null;
  allCups?: CompetitionIndexEntry[];
}) {
  const { locale, t } = useLanguage();
  const c = t.cups;

  if (!cup) {
    return (
      <div className="space-y-4">
        <Link
          href="/cups/"
          className="text-xs font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
        >
          {c.backToCups}
        </Link>
        <section className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-5">
          <h1 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {c.unavailable.title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {c.unavailable.body}
          </p>
        </section>
      </div>
    );
  }

  const cupName = getLocalizedText(cup.name, locale);
  const statusLabel = c.statusLabels[cup.status];
  const formatLabel = c.formatLabels[cup.format];

  return (
    <div className="min-w-0 max-w-full space-y-6">
      {/* Breadcrumb + cup switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="underline-offset-4 hover:text-[var(--accent-maroon)] hover:underline"
          >
            {t.nav.standings}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <Link
            href="/cups/"
            className="underline-offset-4 hover:text-[var(--accent-maroon)] hover:underline"
          >
            {c.breadcrumbRoot}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {cupName}
          </span>
        </nav>

        {allCups.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2">
            {allCups.map((item) => {
              const active = item.id === cup.competition_id;
              return (
                <Link
                  key={item.id}
                  href={`/cups/${item.id}/`}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-[2px] border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--accent-maroon)] bg-[var(--accent-maroon)] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {getLocalizedText(item.short_name, locale)}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Asymmetric 8/4 Editorial Masthead */}
      <header className="grid grid-cols-1 gap-5 border-b border-[var(--border-subtle)] pb-5 lg:grid-cols-12 lg:items-end lg:gap-0">
        <div className="min-w-0 space-y-2 lg:col-span-8 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <p className="text-xs font-semibold text-[var(--accent-maroon)]">
            {formatLabel} · <BidiNum>{cup.season}</BidiNum> · {statusLabel}
          </p>
          <h1
            className="font-editorial font-semibold text-[var(--text-primary)]"
            style={{
              fontSize: "clamp(1.6rem, 1.25rem + 1.35vw, 2.35rem)",
              lineHeight: 1.12,
            }}
          >
            {cupName}
          </h1>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs">
            <div>
              <dt className="text-[var(--text-secondary)]">
                {c.meta.matchesPlayed}
              </dt>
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
            <div>
              <dt className="text-[var(--text-secondary)]">{c.meta.status}</dt>
              <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                {statusLabel}
              </dd>
            </div>
          </dl>
        </div>

        <div className="min-w-0 lg:col-span-4 lg:ps-8">
          {cup.winner ? (
            <div className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-[0.6875rem] font-semibold tracking-wide text-[var(--accent-maroon)] uppercase">
                {c.meta.winner}
              </p>
              <div className="mt-1.5 flex items-center gap-2.5">
                <ClubCrest
                  club={cup.winner}
                  locale={locale}
                  size={28}
                  framed={false}
                  decorative
                />
                <span className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                  {getLocalizedText(cup.winner.name, locale)}
                </span>
              </div>
              {cup.runner_up ? (
                <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-xs text-[var(--text-secondary)]">
                  {c.meta.runnerUp}:{" "}
                  <span className="font-medium text-[var(--text-primary)]">
                    {getLocalizedText(cup.runner_up.name, locale)}
                  </span>
                </p>
              ) : null}
            </div>
          ) : (
            <p className="border-s-[3px] border-s-[var(--accent-sand)] ps-3 text-xs text-[var(--text-secondary)]">
              {c.isolationNote}
            </p>
          )}
        </div>
      </header>

      {/* Group Tables (for group_and_knockout cups like QSL Cup) */}
      {cup.groups.length > 0 ? <CupGroupTables groups={cup.groups} /> : null}

      {/* Main Asymmetric 8/4 Body: Knockout Bracket + Cup Individual Leaders */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-0">
        <div className="min-w-0 lg:col-span-8 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <CupBracket stages={cup.stages} />
        </div>
        <div className="min-w-0 lg:col-span-4 lg:ps-8">
          <CupTopStats leaderboards={cup.leaderboards} />
        </div>
      </div>
    </div>
  );
}
