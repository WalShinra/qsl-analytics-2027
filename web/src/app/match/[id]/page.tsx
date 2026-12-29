import type { Metadata } from "next";
import { MatchStudioClient } from "@/components/MatchStudioClient";
import { loadClubs, loadMatches } from "@/lib/load-data";

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const match = loadMatches().matches.find((m) => m.match_id === id);
  if (!match) {
    return {
      title: "Match Card · QSL Analytics",
      description:
        "Match stats, tactical lineups, and PNG cards for the Qatar Stars League 2026-2027.",
    };
  }
  const hasScore = match.score.home !== null && match.score.away !== null;
  const headline = hasScore
    ? `${match.home_team.name.en} ${match.score.home}-${match.score.away} ${match.away_team.name.en}`
    : `${match.home_team.name.en} vs ${match.away_team.name.en}`;
  return {
    title: `${headline} · R${match.round_number}`,
    description: `${headline} (Round ${match.round_number}, Doha Bank Stars League 2026-2027): tactical stats, xG, 11v11 starting formations, and broadcast cards.`,
  };
}

export function generateStaticParams(): Array<{ id: string }> {
  const matchesData = loadMatches();
  if (matchesData.matches.length === 0) {
    return [{ id: "unavailable" }];
  }
  return matchesData.matches.map((m) => ({ id: m.match_id }));
}

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const matchesData = loadMatches();
  const leagueAverages = loadClubs().league_averages ?? null;

  const match = matchesData.matches.find((m) => m.match_id === id) ?? null;
  const allMatches = matchesData.matches.map((m) => ({
    match_id: m.match_id,
    round_number: m.round_number,
    home_name: m.home_team.name,
    away_name: m.away_team.name,
    home_score: m.score.home,
    away_score: m.score.away,
    score_label:
      m.score.home !== null && m.score.away !== null
        ? `${m.score.home}–${m.score.away}`
        : "N/A",
  }));

  return (
    <MatchStudioClient
      match={match}
      allMatches={allMatches}
      leagueAverages={leagueAverages}
    />
  );
}
