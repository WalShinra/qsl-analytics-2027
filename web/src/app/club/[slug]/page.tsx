import type { Metadata } from "next";
import { ClubProfileClient } from "@/components/ClubProfileClient";
import { loadClubs, loadMatches, loadPlayers, loadStandings } from "@/lib/load-data";

export function generateStaticParams(): Array<{ slug: string }> {
  const clubsData = loadClubs();
  if (clubsData.clubs.length === 0) {
    return [{ slug: "unavailable" }];
  }
  return clubsData.clubs.map((club) => ({ slug: club.club_id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const club = loadClubs().clubs.find((c) => c.club_id === slug);
  if (!club) {
    return { title: "Club · QSL Analytics" };
  }
  return {
    title: `${club.name.en} (${club.name.ar}) · Tactical Dossier`,
    description: `${club.name.en} tactical profile: Rank #${club.summary.rank}, ${club.summary.points} pts, xPTS, QFA 5+2 & U23 minutes, pressing, and 15-minute goal spells in QSL 2026-2027.`,
  };
}

export default async function ClubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const clubsData = loadClubs();
  const matchesData = loadMatches();
  const playersData = loadPlayers();
  const standingsData = loadStandings();

  const club = clubsData.clubs.find((c) => c.club_id === slug) ?? null;
  const clubForecast =
    club && standingsData.forecast
      ? (standingsData.forecast.clubs.find((r) => r.club_id === club.club_id) ??
        null)
      : null;
  const allClubs = clubsData.clubs.map((c) => ({
    club_id: c.club_id,
    name: c.name,
  }));
  const clubMatches = club
    ? matchesData.matches
        .filter(
          (m) => m.home_team.id === club.club_id || m.away_team.id === club.club_id,
        )
        .map((m) => ({ ...m, lineups: null }))
    : [];
  const clubPlayers = club
    ? playersData.players
        .filter((p) => p.club_id === club.club_id)
        .map((p) => ({
          ...p,
          rating_history: undefined,
          match_log: undefined,
          heatmap: undefined,
          percentiles: undefined,
          gk_percentiles: undefined,
          similar_all: undefined,
          similar_local_u21: undefined,
        }))
    : [];

  return (
    <ClubProfileClient
      club={club}
      allClubs={allClubs}
      qfaRule={clubsData.qfa_quota_rule}
      clubMatches={clubMatches}
      clubPlayers={clubPlayers}
      clubForecast={clubForecast}
    />
  );
}
