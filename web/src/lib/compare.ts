import type {
  ClubBenchImpact,
  ClubMatchTrendPoint,
  ClubRef,
  ClubsOutput,
  GoalIntervalBucket,
  IntervalLabel,
  LeagueTacticalAverages,
  Locale,
  LocalizedText,
  MatchResultCode,
  PlayerStat,
  PlayersOutput,
  StandingsOutput,
} from "@/lib/types";

export interface CompareQuotaShare {
  quota_minutes_share_pct: number | null;
  quota_gi_share_pct: number | null;
  foreign_min_pct: number | null;
  talented_min_pct: number | null;
  local_min_pct: number | null;
}

export interface CompareGameStateVM {
  scoredFirst: number;
  ptsAfterScoredFirst: number;
  ppmScoredFirst: number | null;
  concededFirst: number;
  ptsAfterConcededFirst: number;
  ppmConcededFirst: number | null;
}

export interface CompareClubTacticalVM {
  cleanSheets: number | null;
  bigChancesPerMatch: number | null;
  passesFinalThirdPerMatch: number | null;
  fieldTiltPct: number | null;
  ppdaProxy: number | null;
  xgForPerMatch?: number | null;
}

export interface CompareClubForecastVM {
  projected_points_mean: number;
  title_prob_pct: number;
  top3_prob_pct?: number | null;
  fdr_next_5: number | null;
}

export interface CompareClubYouthVM {
  u23MinutesSharePct: number | null;
  u23LocalMinutesSharePct: number | null;
  avgSquadAge: number | null;
}

export interface CompareClubHomeAwayVM {
  homePpg: number | null;
  awayPpg: number | null;
  homePlayed: number;
  awayPlayed: number;
}

export interface CompareClubVM {
  club_id: string;
  name: LocalizedText;
  short_name: LocalizedText | null;
  logo_url?: string | null;
  rank: number;
  points: number;
  played: number;
  goal_difference: number;
  expected_rank: number | null;
  xpts: number | null;
  points_minus_xpts: number | null;
  form: MatchResultCode[];
  goal_events_matches_available: number;
  intervals: GoalIntervalBucket[];
  qfa: CompareQuotaShare;
  bench: ClubBenchImpact | null;
  gameState: CompareGameStateVM | null;
  tactical: CompareClubTacticalVM;
  homeAway: CompareClubHomeAwayVM | null;
  forecast: CompareClubForecastVM | null;
  youth: CompareClubYouthVM | null;
  matchTrend?: ClubMatchTrendPoint[];
  topPlayers: PlayerStat[];
}

export interface CompareDataset {
  season: string;
  generatedAt: string | null;
  roundsProcessed: number;
  clubs: CompareClubVM[];
  players?: PlayerStat[];
  leagueAverages?: LeagueTacticalAverages | null;
}

export function compareClubToRef(club: CompareClubVM): ClubRef {
  return {
    id: club.club_id,
    name: club.name,
    short_name: club.short_name,
    logo_url: club.logo_url ?? `/logos/${club.club_id}.png`,
  };
}

export interface IntervalMatchupRow {
  interval: IntervalLabel;
  aFor: number;
  bAgainst: number;
  aAgainst: number;
  bFor: number;
}

export const INTERVAL_ORDER: readonly IntervalLabel[] = [
  "0-15",
  "16-30",
  "31-45+",
  "46-60",
  "61-75",
  "76-90+",
];

function safeRatio(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return numerator / denominator;
}

export function selectTopDecisivePlayers(
  players: readonly PlayerStat[],
  limit = 2,
): PlayerStat[] {
  return [...players]
    .sort(
      (a, b) =>
        b.goal_involvements - a.goal_involvements ||
        (b.gi_per_90 ?? -1) - (a.gi_per_90 ?? -1) ||
        b.minutes_played - a.minutes_played ||
        a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
    )
    .slice(0, limit);
}

export function buildCompareDataset(
  standings: StandingsOutput,
  clubs: ClubsOutput,
  players: PlayersOutput,
): CompareDataset {
  const clubById = new Map(clubs.clubs.map((c) => [c.club_id, c]));
  const forecastById = new Map(
    (standings.forecast?.clubs ?? []).map((f) => [f.club_id, f]),
  );
  const playersByClub = new Map<string, PlayerStat[]>();

  for (const player of players.players) {
    const list = playersByClub.get(player.club_id);
    if (list) {
      list.push(player);
    } else {
      playersByClub.set(player.club_id, [player]);
    }
  }

  const orderedStandings = [...standings.standings].sort(
    (a, b) => a.rank - b.rank,
  );

  const clubVMs: CompareClubVM[] = orderedStandings.map((row) => {
    const profile = clubById.get(row.club_id);
    const fc = forecastById.get(row.club_id);
    const clubPlayers = playersByClub.get(row.club_id) ?? [];
    const gs = profile?.game_state;
    const quota = profile?.qfa_quota;
    const split = profile?.home_away_split ?? null;
    const tac = profile?.tactical_summary ?? null;
    const yd = profile?.youth_development ?? null;
    const cleanSheets =
      tac?.clean_sheets ??
      (split ? split.home.clean_sheets + split.away.clean_sheets : null);
    const bigChancesPerMatch =
      tac?.big_chances_per_match ?? profile?.big_chances_per_match ?? null;
    const passesFinalThirdPerMatch =
      tac?.passes_final_third_per_match ??
      profile?.passes_final_third_per_match ??
      null;
    const fieldTiltPct =
      tac?.field_tilt_pct ?? profile?.field_tilt_pct ?? null;
    const ppdaProxy = tac?.ppda_proxy ?? profile?.ppda_proxy ?? null;
    const xgForPerMatch =
      profile?.xg_for_per_match ??
      (row.xg_for !== null && row.xg_matches_played > 0
        ? row.xg_for / row.xg_matches_played
        : null);

    return {
      club_id: row.club_id,
      name: row.name,
      short_name: row.short_name ?? profile?.short_name ?? null,
      logo_url: row.logo_url ?? profile?.logo_url ?? `/logos/${row.club_id}.png`,
      rank: row.rank,
      points: row.points,
      played: row.played,
      goal_difference: row.goal_difference,
      expected_rank: row.expected_rank,
      xpts: row.xpts,
      points_minus_xpts: row.points_minus_xpts,
      form: row.form.slice(-5),
      goal_events_matches_available:
        profile?.goal_events_matches_available ?? 0,
      intervals: profile?.goal_intervals ?? [],
      qfa: {
        quota_minutes_share_pct:
          quota?.quota_group_vs_local.foreign_plus_talented.minutes_share_pct ??
          null,
        quota_gi_share_pct:
          quota?.quota_group_vs_local.foreign_plus_talented
            .goal_involvements_share_pct ?? null,
        foreign_min_pct: quota?.by_category.foreign.minutes_share_pct ?? null,
        talented_min_pct:
          quota?.by_category.talented.minutes_share_pct ?? null,
        local_min_pct: quota?.by_category.local.minutes_share_pct ?? null,
      },
      bench: profile?.bench_impact ?? null,
      gameState: gs
        ? {
            scoredFirst: gs.matches_scored_first,
            ptsAfterScoredFirst: gs.points_after_scoring_first,
            ppmScoredFirst: safeRatio(
              gs.points_after_scoring_first,
              gs.matches_scored_first,
            ),
            concededFirst: gs.matches_conceded_first,
            ptsAfterConcededFirst: gs.points_after_conceding_first,
            ppmConcededFirst: safeRatio(
              gs.points_after_conceding_first,
              gs.matches_conceded_first,
            ),
          }
        : null,
      tactical: {
        cleanSheets,
        bigChancesPerMatch,
        passesFinalThirdPerMatch,
        fieldTiltPct,
        ppdaProxy,
        xgForPerMatch,
      },
      homeAway: split
        ? {
            homePpg: split.home.ppg,
            awayPpg: split.away.ppg,
            homePlayed: split.home.played,
            awayPlayed: split.away.played,
          }
        : null,
      forecast: fc
        ? {
            projected_points_mean: fc.projected_points_mean,
            title_prob_pct: fc.title_prob_pct,
            top3_prob_pct: fc.top3_prob_pct ?? null,
            fdr_next_5: fc.fdr_next_5 ?? null,
          }
        : null,
      youth: yd
        ? {
            u23MinutesSharePct: yd.u23_minutes_share_pct ?? null,
            u23LocalMinutesSharePct: yd.u23_local_minutes_share_pct ?? null,
            avgSquadAge: yd.avg_squad_age ?? null,
          }
        : null,
      matchTrend: profile?.match_trend ?? [],
      topPlayers: selectTopDecisivePlayers(clubPlayers, 2),
    };
  });

  const sortedPlayers = [...players.players].sort(
    (a, b) =>
      b.goal_involvements - a.goal_involvements ||
      (b.avg_rating ?? -1) - (a.avg_rating ?? -1) ||
      b.minutes_played - a.minutes_played ||
      a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );

  const maxClubPlayed = orderedStandings.reduce(
    (max, row) => Math.max(max, row.played),
    0,
  );
  const completedRounds =
    standings.rounds_completed !== undefined
      ? standings.rounds_completed
      : orderedStandings.length > 0
        ? maxClubPlayed
        : standings.rounds_processed;

  return {
    season: standings.season,
    generatedAt: standings.generated_at,
    roundsProcessed: completedRounds,
    clubs: clubVMs,
    players: sortedPlayers,
    leagueAverages: clubs.league_averages ?? null,
  };
}

export function resolvePlayerCompareSelection(
  players: readonly PlayerStat[],
  aParam: string | null | undefined,
  bParam: string | null | undefined,
): { playerA: PlayerStat | null; playerB: PlayerStat | null } {
  if (players.length === 0) {
    return { playerA: null, playerB: null };
  }
  if (players.length === 1) {
    return { playerA: players[0], playerB: null };
  }

  const byId = new Map(players.map((p) => [p.player_id, p]));
  const defaultA = players[0];
  const defaultB =
    players.find((p) => p.player_id !== defaultA.player_id) ?? players[1];

  const playerA = (aParam ? byId.get(aParam) : undefined) ?? defaultA;
  let playerB = (bParam ? byId.get(bParam) : undefined) ?? defaultB;

  if (playerA.player_id === playerB.player_id) {
    playerB =
      players.find((p) => p.player_id !== playerA.player_id) ?? defaultB;
  }

  return { playerA, playerB };
}

export function resolveCompareSelection(
  clubs: readonly CompareClubVM[],
  aParam: string | null | undefined,
  bParam: string | null | undefined,
): { clubA: CompareClubVM | null; clubB: CompareClubVM | null } {
  if (clubs.length === 0) {
    return { clubA: null, clubB: null };
  }
  if (clubs.length === 1) {
    return { clubA: clubs[0], clubB: null };
  }

  const byId = new Map(clubs.map((c) => [c.club_id, c]));
  const defaultA = clubs[0];
  const defaultB = clubs[1];

  let clubA = (aParam ? byId.get(aParam) : undefined) ?? defaultA;
  let clubB = (bParam ? byId.get(bParam) : undefined) ?? defaultB;

  if (clubA.club_id === clubB.club_id) {
    clubB =
      clubs.find((c) => c.club_id !== clubA.club_id) ??
      (clubA.club_id === defaultA.club_id ? defaultB : defaultA);
  }

  if (!clubA) {
    clubA = defaultA;
  }

  return { clubA, clubB };
}

export function buildIntervalRows(
  clubA: CompareClubVM,
  clubB: CompareClubVM,
): IntervalMatchupRow[] {
  const mapA = new Map(clubA.intervals.map((b) => [b.interval, b]));
  const mapB = new Map(clubB.intervals.map((b) => [b.interval, b]));

  return INTERVAL_ORDER.map((interval) => {
    const bucketA = mapA.get(interval);
    const bucketB = mapB.get(interval);
    return {
      interval,
      aFor: bucketA?.goals_for ?? 0,
      bAgainst: bucketB?.goals_against ?? 0,
      aAgainst: bucketA?.goals_against ?? 0,
      bFor: bucketB?.goals_for ?? 0,
    };
  });
}

export function getBenchRatio(bench: ClubBenchImpact | null): number | null {
  if (!bench) {
    return null;
  }
  return safeRatio(bench.bench_goal_involvements, bench.bench_appearances);
}

/**
 * Formats 15-minute goal spell headers using real localized club abbreviations
 * instead of generic "A" and "B" placeholders.
 */
export function formatIntervalPanelTitle(
  scoringAbbr: string,
  concedingAbbr: string,
  locale: Locale,
): string {
  if (locale === "ar") {
    return `${scoringAbbr} يسجل / ${concedingAbbr} يستقبل`;
  }
  if (locale === "fr") {
    return `${scoringAbbr} marque / ${concedingAbbr} encaisse`;
  }
  return `${scoringAbbr} scores / ${concedingAbbr} concedes`;
}
