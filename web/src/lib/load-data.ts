import fs from "node:fs";
import path from "node:path";
import type {
  ClubsOutput,
  MatchesOutput,
  PlayersOutput,
  StandingsOutput,
} from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "public", "data");

function readJsonFile<T>(filename: string, fallback: T): T {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

export function loadStandings(): StandingsOutput {
  return readJsonFile<StandingsOutput>("standings.json", {
    season: "2026-2027",
    league: "Qatar Stars League",
    generated_at: null,
    rounds_processed: 0,
    clubs_count: 0,
    matches_finished: 0,
    matches_with_xg: 0,
    standings: [],
  });
}

export function loadClubs(): ClubsOutput {
  return readJsonFile<ClubsOutput>("clubs.json", {
    season: "2026-2027",
    league: "Qatar Stars League",
    generated_at: null,
    qfa_quota_rule: {
      season: "2026-2027",
      max_foreign: 5,
      max_talented: 2,
      label: "5 foreign + 2 talented",
    },
    clubs_count: 0,
    clubs: [],
  });
}

export function loadMatches(): MatchesOutput {
  return readJsonFile<MatchesOutput>("matches.json", {
    season: "2026-2027",
    league: "Qatar Stars League",
    generated_at: null,
    matches_count: 0,
    matches: [],
  });
}

export function loadPlayers(): PlayersOutput {
  return readJsonFile<PlayersOutput>("players.json", {
    season: "2026-2027",
    league: "Qatar Stars League",
    generated_at: null,
    players_count: 0,
    players: [],
  });
}
