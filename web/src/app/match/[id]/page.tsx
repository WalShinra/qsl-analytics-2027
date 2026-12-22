import type { Metadata } from "next";
import { MatchStudioClient } from "@/components/MatchStudioClient";
import { loadMatches } from "@/lib/load-data";

export const dynamicParams = false;

export const metadata: Metadata = {
  title: "Match Card Studio — QSL Analytics Hub 2026-2027",
  description:
    "Editorial match card preview and PNG export for Qatar Stars League 2026-2027 fixtures.",
};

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

  return <MatchStudioClient match={match} allMatches={allMatches} />;
}
