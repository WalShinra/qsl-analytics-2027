import type { PlayerStat, PositionGroup, SimilarPlayerMatch } from "@/lib/types";

export type ScoutingState = "ready" | "gk" | "low_minutes";
export type SimilarTab = "all" | "local_u21";

export type PizzaAxisKey =
  | "goals_per_90"
  | "shots_per_90"
  | "key_passes_per_90"
  | "assists_per_90"
  | "avg_rating"
  | "duels_won_per_90"
  | "tackles_per_90";

export type GkPizzaAxisKey =
  | "saves_per_90"
  | "save_pct"
  | "goals_conceded_per_90"
  | "clean_sheet_pct"
  | "avg_pass_accuracy"
  | "passes_completed_per_90"
  | "avg_rating";

export type AnyPizzaAxisKey = PizzaAxisKey | GkPizzaAxisKey;
export type PizzaAxisGroup = "attack" | "overall" | "defense";

export interface PizzaAxisSpec {
  key: PizzaAxisKey;
  group: PizzaAxisGroup;
  decimals: number;
}

export interface GkPizzaAxisSpec {
  key: GkPizzaAxisKey;
  group: PizzaAxisGroup;
  decimals: number;
  suffix?: string;
}

export const PIZZA_AXES: readonly PizzaAxisSpec[] = [
  { key: "goals_per_90", group: "attack", decimals: 2 },
  { key: "shots_per_90", group: "attack", decimals: 2 },
  { key: "key_passes_per_90", group: "attack", decimals: 2 },
  { key: "assists_per_90", group: "attack", decimals: 2 },
  { key: "avg_rating", group: "overall", decimals: 2 },
  { key: "duels_won_per_90", group: "defense", decimals: 2 },
  { key: "tackles_per_90", group: "defense", decimals: 2 },
];

export const GK_PIZZA_AXES: readonly GkPizzaAxisSpec[] = [
  { key: "saves_per_90", group: "attack", decimals: 2 },
  { key: "save_pct", group: "attack", decimals: 1, suffix: "%" },
  { key: "goals_conceded_per_90", group: "attack", decimals: 2 },
  { key: "clean_sheet_pct", group: "overall", decimals: 1, suffix: "%" },
  { key: "avg_rating", group: "overall", decimals: 2 },
  { key: "avg_pass_accuracy", group: "defense", decimals: 1, suffix: "%" },
  { key: "passes_completed_per_90", group: "defense", decimals: 2 },
];

export const SCOUTING_MIN_MINUTES = 180;

export interface PizzaSlice {
  key: AnyPizzaAxisKey;
  group: PizzaAxisGroup;
  percentile: number | null;
  rawValue: number | null;
  decimals: number;
  suffix?: string;
}

export function playerHref(playerId: string): string {
  return `/player/${playerId}/`;
}

export function getScoutingState(player: PlayerStat): ScoutingState {
  if (player.position_group === "GK") {
    return "gk";
  }
  if (player.minutes_played < SCOUTING_MIN_MINUTES || !player.percentiles) {
    return "low_minutes";
  }
  return "ready";
}

export function hasGkRadar(player: PlayerStat): boolean {
  return (
    player.position_group === "GK" &&
    player.minutes_played >= SCOUTING_MIN_MINUTES &&
    Boolean(player.gk_percentiles)
  );
}

export function buildGkPizzaSlices(player: PlayerStat): PizzaSlice[] {
  return GK_PIZZA_AXES.map((axis) => {
    const raw = player[axis.key];
    const pct = player.gk_percentiles?.[axis.key];
    return {
      key: axis.key,
      group: axis.group,
      percentile: typeof pct === "number" && !Number.isNaN(pct) ? pct : null,
      rawValue: typeof raw === "number" && !Number.isNaN(raw) ? raw : null,
      decimals: axis.decimals,
      suffix: axis.suffix,
    };
  });
}

export function buildPizzaSlices(player: PlayerStat): PizzaSlice[] {
  return PIZZA_AXES.map((axis) => {
    const raw = player[axis.key];
    const pct = player.percentiles?.[axis.key];
    return {
      key: axis.key,
      group: axis.group,
      percentile: typeof pct === "number" && !Number.isNaN(pct) ? pct : null,
      rawValue: typeof raw === "number" && !Number.isNaN(raw) ? raw : null,
      decimals: axis.decimals,
    };
  });
}

export function selectSimilarPlayers(
  player: PlayerStat,
  tab: SimilarTab,
): SimilarPlayerMatch[] {
  const list =
    tab === "all" ? player.similar_all : player.similar_local_u21;
  return Array.isArray(list) ? list.slice(0, 5) : [];
}

export function resolvePositionGroup(
  pos: PositionGroup | null | undefined,
): PositionGroup | null {
  if (pos === "FWD" || pos === "MID" || pos === "DEF" || pos === "GK") {
    return pos;
  }
  return null;
}
