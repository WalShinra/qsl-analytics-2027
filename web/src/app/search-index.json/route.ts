import { NextResponse } from "next/server";
import {
  loadAllCups,
  loadClubs,
  loadCompetitions,
  loadMatches,
  loadPlayers,
} from "@/lib/load-data";
import type { SearchIndexPayload } from "@/lib/types";

export const dynamic = "force-static";

export function GET() {
  const clubsData = loadClubs();
  const playersData = loadPlayers();
  const matchesData = loadMatches();
  const competitionsData = loadCompetitions();
  const allCups = loadAllCups();
  const allMatches = [
    ...matchesData.matches,
    ...allCups.flatMap((cup) => cup.matches),
  ];

  const payload: SearchIndexPayload = {
    clubs: clubsData.clubs.map((c) => ({
      id: c.club_id,
      name: c.name,
      short_name: c.short_name,
      logo_url: c.logo_url ?? `/logos/${c.club_id}.png`,
      rank: c.summary.rank,
      points: c.summary.points,
    })),
    cups: competitionsData.competitions.map((cup) => ({
      id: cup.id,
      name: cup.name,
      short_name: cup.short_name,
      status: cup.status,
      matches_finished: cup.matches_finished,
      matches_total: cup.matches_total,
    })),
    players: playersData.players.map((p) => ({
      id: p.player_id,
      name: p.name,
      name_ar: p.name_ar ?? null,
      photo_url: p.photo_url ?? null,
      club_id: p.club_id,
      club_name: p.club_name,
      category: p.category,
      position_group: p.position_group ?? null,
      goals: p.goals,
      assists: p.assists,
    })),
    matches: allMatches.map((m) => ({
      id: m.match_id,
      round: m.round_number,
      status: m.status,
      home_name: m.home_team.name,
      away_name: m.away_team.name,
      score_home: m.score.home,
      score_away: m.score.away,
      competition_id: m.competition_id ?? "qsl",
      competition_name: m.competition_name ?? null,
      stage_name: m.stage_name ?? null,
    })),
  };

  return NextResponse.json(payload);
}
