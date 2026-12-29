import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayersClient } from "@/components/PlayersClient";
import { loadClubs, loadPlayers, loadStandings } from "@/lib/load-data";

export const metadata: Metadata = {
  title: "Players · QSL Analytics",
  description:
    "Scouting radar, U23 & QFA quota filters, per-90 metrics, and CSV export across the Qatar Stars League 2026-2027.",
};

export default function PlayersPage() {
  const playersData = loadPlayers();
  const clubsData = loadClubs();
  const standingsData = loadStandings();

  const clubs = clubsData.clubs.map((c) => ({
    club_id: c.club_id,
    name: c.name,
    short_name: c.short_name,
    logo_url: c.logo_url ?? `/logos/${c.club_id}.png`,
  }));

  const roundsCompleted =
    standingsData.rounds_completed ?? standingsData.rounds_processed;

  // Strip heavy profile-only fields (heatmap, rating_history, match_log, similarity arrays, radars) -> ~75% smaller HTML hydration
  const slimPlayers = playersData.players.map((p) => ({
    ...p,
    rating_history: undefined,
    match_log: undefined,
    heatmap: undefined,
    percentiles: undefined,
    gk_percentiles: undefined,
    similar_all: undefined,
    similar_local_u21: undefined,
  }));

  return (
    <Suspense
      fallback={
        <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-sm text-[var(--text-secondary)]">
          Loading…
        </div>
      }
    >
      <PlayersClient
        players={slimPlayers}
        clubs={clubs}
        roundsCompleted={roundsCompleted}
      />
    </Suspense>
  );
}
