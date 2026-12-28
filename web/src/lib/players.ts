import type {
  Locale,
  PlayerCategory,
  PlayerStat,
  PositionGroup,
} from "@/lib/types";

export type CategoryFilter = "all" | PlayerCategory;
export type PositionFilter = "all" | PositionGroup;
export type AgeBandFilter = "all" | "u23" | "u21";
export type PlayersTableView = "summary" | "advanced";
export type SortKey =
  | "impact90"
  | "goals"
  | "assists"
  | "bench"
  | "rating"
  | "keyPasses90"
  | "tackles90"
  | "npg90"
  | "shotConversion"
  | "dribbles90"
  | "interceptions90"
  | "passAccuracy";

export const ADVANCED_SORT_KEYS: ReadonlySet<SortKey> = new Set<SortKey>([
  "npg90",
  "shotConversion",
  "dribbles90",
  "interceptions90",
  "passAccuracy",
]);

export interface PlayersQuery {
  category: CategoryFilter;
  position?: PositionFilter;
  ageBand?: AgeBandFilter;
  clubId: string | "all";
  minMinutes: number;
  sort: SortKey;
  search?: string;
}

export const MIN_MINUTES_OPTIONS = [0, 90, 180, 360, 540] as const;

export const DEFAULT_PLAYERS_QUERY: PlayersQuery = {
  category: "all",
  position: "all",
  ageBand: "all",
  clubId: "all",
  minMinutes: 180,
  sort: "impact90",
  search: "",
};

export function normalizePlayerQuery(value: string): string {
  return normalizeSearch(value);
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .trim();
}

function compareNameAsc(a: PlayerStat, b: PlayerStat): number {
  return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
}

function compareNullableDesc(
  a: number | null | undefined,
  b: number | null | undefined,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return b - a;
}

export function comparePlayersBySort(
  a: PlayerStat,
  b: PlayerStat,
  sort: SortKey,
): number {
  switch (sort) {
    case "impact90":
      return (
        compareNullableDesc(a.gi_per_90, b.gi_per_90) ||
        b.goal_involvements - a.goal_involvements ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "goals":
      return (
        b.goals - a.goals ||
        compareNullableDesc(a.gi_per_90, b.gi_per_90) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "assists":
      return (
        b.assists - a.assists ||
        compareNullableDesc(a.gi_per_90, b.gi_per_90) ||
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
    case "rating":
      return (
        compareNullableDesc(a.avg_rating, b.avg_rating) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "keyPasses90":
      return (
        compareNullableDesc(a.key_passes_per_90, b.key_passes_per_90) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "tackles90":
      return (
        compareNullableDesc(a.tackles_per_90, b.tackles_per_90) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "npg90":
      return (
        compareNullableDesc(a.npg_per_90, b.npg_per_90) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "shotConversion":
      return (
        compareNullableDesc(a.shot_conversion_pct, b.shot_conversion_pct) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "dribbles90":
      return (
        compareNullableDesc(a.dribbles_won_per_90, b.dribbles_won_per_90) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "interceptions90":
      return (
        compareNullableDesc(a.interceptions_per_90, b.interceptions_per_90) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
    case "passAccuracy":
      return (
        compareNullableDesc(a.avg_pass_accuracy, b.avg_pass_accuracy) ||
        b.minutes_played - a.minutes_played ||
        compareNameAsc(a, b)
      );
  }
}

export function filterAndSortPlayers(
  players: readonly PlayerStat[],
  query: PlayersQuery,
): PlayerStat[] {
  const normalizedQuery = query.search ? normalizeSearch(query.search) : "";
  const ageBand = query.ageBand ?? "all";
  const position = query.position ?? "all";
  return players
    .filter((p) => {
      if (query.category !== "all" && p.category !== query.category) {
        return false;
      }
      if (position !== "all" && p.position_group !== position) {
        return false;
      }
      if (ageBand === "u23") {
        const isU23 =
          (p.age !== null && p.age !== undefined && p.age <= 23) ||
          (p.birth_year !== null && p.birth_year !== undefined && p.birth_year >= 2003);
        if (!isU23) return false;
      } else if (ageBand === "u21") {
        const isU21 =
          (p.age !== null && p.age !== undefined && p.age <= 21) ||
          (p.birth_year !== null && p.birth_year !== undefined && p.birth_year >= 2005);
        if (!isU21) return false;
      }
      if (query.clubId !== "all" && p.club_id !== query.clubId) {
        return false;
      }
      if (p.minutes_played < query.minMinutes) {
        return false;
      }
      if (normalizedQuery) {
        const matchesLatin = normalizeSearch(p.name).includes(normalizedQuery);
        const matchesArabic = p.name_ar
          ? normalizeSearch(p.name_ar).includes(normalizedQuery)
          : false;
        if (!matchesLatin && !matchesArabic) {
          return false;
        }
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

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function fmtCsvNum(
  val: number | null | undefined,
  decimals: number,
  na: string,
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return na;
  }
  return val.toFixed(decimals);
}

export function buildPlayersCsv(
  players: readonly PlayerStat[],
  locale: Locale,
  naLabel = "N/A",
): string {
  const headers = [
    "Rank",
    "Player_ID",
    "Player",
    "Player_AR",
    "Club",
    "Position",
    "QFA_Category",
    "Age",
    "Matches",
    "Starts",
    "Minutes",
    "Avg_Rating",
    "Goals",
    "Assists",
    "GI_per_90",
    "NPG_per_90",
    "Shot_Conversion_Pct",
    "Key_Passes_per_90",
    "Dribbles_per_90",
    "Tackles_per_90",
    "Interceptions_per_90",
    "Pass_Accuracy_Pct",
  ];

  const lines = [headers.join(",")];
  players.forEach((p, idx) => {
    const clubName = p.club_name[locale] || p.club_name.en;
    const row = [
      String(idx + 1),
      p.player_id,
      p.name,
      p.name_ar ?? naLabel,
      clubName,
      p.position_group ?? naLabel,
      p.category,
      p.age !== null && p.age !== undefined ? String(p.age) : naLabel,
      String(p.matches_played),
      String(p.starts),
      String(p.minutes_played),
      fmtCsvNum(p.avg_rating, 2, naLabel),
      String(p.goals),
      String(p.assists),
      fmtCsvNum(p.gi_per_90, 2, naLabel),
      fmtCsvNum(p.npg_per_90, 2, naLabel),
      fmtCsvNum(p.shot_conversion_pct, 1, naLabel),
      fmtCsvNum(p.key_passes_per_90, 2, naLabel),
      fmtCsvNum(p.dribbles_won_per_90, 2, naLabel),
      fmtCsvNum(p.tackles_per_90, 2, naLabel),
      fmtCsvNum(p.interceptions_per_90, 2, naLabel),
      fmtCsvNum(p.avg_pass_accuracy, 1, naLabel),
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  });

  // Prepend UTF-8 BOM so Excel opens Arabic script cleanly.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
