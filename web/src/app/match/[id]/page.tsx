import type { Metadata } from "next";
import { MatchStudioClient } from "@/components/MatchStudioClient";
import {
  loadAllCups,
  loadAllMatchesWithCups,
  loadClubs,
  loadMatches,
} from "@/lib/load-data";

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const match = loadAllMatchesWithCups().find((m) => m.match_id === id);
  if (!match) {
    return {
      title: "Match Card · QSL Analytics",
      description:
        "Match stats, tactical lineups, and PNG cards for the Qatar Stars League and QFA Cups 2026-2027.",
    };
  }
  const hasScore = match.score.home !== null && match.score.away !== null;
  const headline = hasScore
    ? `${match.home_team.name.en} ${match.score.home}-${match.score.away} ${match.away_team.name.en}`
    : `${match.home_team.name.en} vs ${match.away_team.name.en}`;
  const isCup = Boolean(match.competition_id && match.competition_id !== "qsl");
  const contextTag = isCup
    ? `${match.competition_name?.en ?? "QFA Cup"}${match.stage_name ? ` · ${match.stage_name.en}` : ""}`
    : `R${match.round_number}`;
  return {
    title: `${headline} · ${contextTag}`,
    description: `${headline} (${contextTag}, 2026-2027): match stats, lineups, and tactical record.`,
  };
}

export function generateStaticParams(): Array<{ id: string }> {
  const allMatches = loadAllMatchesWithCups();
  if (allMatches.length === 0) {
    return [{ id: "unavailable" }];
  }
  return allMatches.map((m) => ({ id: m.match_id }));
}

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const matchesData = loadMatches();
  const cups = loadAllCups();
  const clubsData = loadClubs();
  const leagueAverages = clubsData.league_averages ?? null;
  const qslClubIds = clubsData.clubs.map((c) => c.club_id);

  const allCombined = [...matchesData.matches, ...cups.flatMap((c) => c.matches)];
  const match = allCombined.find((m) => m.match_id === id) ?? null;

  const isCup = Boolean(match?.competition_id && match.competition_id !== "qsl");
  const peerList = isCup
    ? (cups.find((c) => c.competition_id === match?.competition_id)?.matches ?? [])
    : matchesData.matches;

  const allMatches = peerList.map((m) => ({
    match_id: m.match_id,
    round_number: m.round_number,
    stage_name: m.stage_name ?? null,
    home_name: m.home_team.name,
    away_name: m.away_team.name,
    home_score: m.score.home,
    away_score: m.score.away,
    score_label:
      m.score.home !== null && m.score.away !== null
        ? `${m.score.home}-${m.score.away}`
        : "N/A",
  }));

  return (
    <MatchStudioClient
      match={match}
      allMatches={allMatches}
      leagueAverages={isCup ? null : leagueAverages}
      qslClubIds={qslClubIds}
    />
  );
}
