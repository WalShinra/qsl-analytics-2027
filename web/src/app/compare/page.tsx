import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareClient } from "@/components/CompareClient";
import { buildCompareDataset } from "@/lib/compare";
import { loadClubs, loadPlayers, loadStandings } from "@/lib/load-data";

export const metadata: Metadata = {
  title: "Pre-Match Comparator — QSL Analytics Hub 2026-2027",
  description:
    "Side-by-side pre-match comparison of Qatar Stars League 2026-2027 clubs with exportable PNG match sheets.",
};

export default function ComparePage() {
  const dataset = buildCompareDataset(
    loadStandings(),
    loadClubs(),
    loadPlayers(),
  );

  return (
    <Suspense
      fallback={
        <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-sm text-[var(--text-secondary)]">
          Loading…
        </div>
      }
    >
      <CompareClient dataset={dataset} />
    </Suspense>
  );
}
