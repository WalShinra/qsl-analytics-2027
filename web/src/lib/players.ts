import type { PlayerCategory, PlayerStat } from "@/lib/types";

export type CategoryFilter = "all" | PlayerCategory;
export type SortKey = "impact90" | "goals" | "assists" | "bench";

export interface PlayersQuery {
  category: CategoryFilter;
  clubId: string | "all";
  minMinutes: number;
  sort: SortKey;
}

export const MIN_MINUTES_OPTIONS = [0, 90, 180, 360, 540] as const;

export const DEFAULT_PLAYERS_QUERY: PlayersQuery = {
  category: "all",
  clubId: "all",
  minMinutes: 180,
  sort: "impact90",
};

function compareNameAsc(a: PlayerStat, b: PlayerStat): number {
  return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
}

export function comparePlayersBySort(
  a: PlayerStat,
  b: PlayerStat,
  sort: SortKey,
): number {
  switch (sort) {
    case "impact90":
      return (
        b.gi_per_90 - a.gi_per_90 ||
        b.goal_involvements - a.goal_involvements ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "goals":
      return (
        b.goals - a.goals ||
        b.gi_per_90 - a.gi_per_90 ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "assists":
      return (
        b.assists - a.assists ||
        b.gi_per_90 - a.gi_per_90 ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "bench":
      return (
        b.sub_goal_involvements - a.sub_goal_involvements ||
        b.sub_goals - a.sub_goals ||
        b.sub_appearances - a.sub_appearances ||
        compareNameAsc(a, b)
      );
  }
}

export function filterAndSortPlayers(
  players: readonly PlayerStat[],
  query: PlayersQuery,
): PlayerStat[] {
  return players
    .filter((p) => {
      if (query.category !== "all" && p.category !== query.category) {
        return false;
      }
      if (query.clubId !== "all" && p.club_id !== query.clubId) {
        return false;
      }
      if (p.minutes_played < query.minMinutes) {
        return false;
      }
      return true;
    })
    .sort((a, b) => comparePlayersBySort(a, b, query.sort));
}

export function selectSuperSubs(
  players: readonly PlayerStat[],
  limit = 5,
  clubId: string | "all" = "all",
): PlayerStat[] {
  return players
    .filter(
      (p) =>
        (clubId === "all" || p.club_id === clubId) &&
        p.sub_appearances >= 1 &&
        p.sub_goal_involvements > 0,
    )
    .sort((a, b) => comparePlayersBySort(a, b, "bench"))
    .slice(0, limit);
}
