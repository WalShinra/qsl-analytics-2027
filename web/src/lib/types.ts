export type Locale = "ar" | "en" | "fr";

export interface LocalizedText {
  ar: string;
  en: string;
  fr: string;
}

export interface ClubRef {
  id: string;
  name: LocalizedText;
  short_name: LocalizedText | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  logo_url?: string | null;
}

export type MatchResultCode = "W" | "D" | "L";
export type MatchStatus = "finished" | "scheduled" | "postponed";
export type XgSource = "provider" | "model";
export type AggregateXgSource = "provider" | "model" | "mixed";
export type IntervalLabel =
  | "0-15"
  | "16-30"
  | "31-45+"
  | "46-60"
  | "61-75"
  | "76-90+";

export interface ClubStanding {
  rank: number;
  expected_rank: number | null;
  rank_diff: number | null;
  club_id: string;
  name: LocalizedText;
  short_name: LocalizedText | null;
  logo_url?: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
  xg_matches_played: number;
  xg_coverage_complete: boolean;
  xg_source?: AggregateXgSource | null;
  xg_for: number | null;
  xg_against: number | null;
  xg_diff: number | null;
  xpts: number | null;
  points_minus_xpts: number | null;
  attack_goals_minus_xg: number | null;
  defense_goals_minus_xg: number | null;
  form: MatchResultCode[];
}

export interface UpcomingFixturePill {
  round_number: number;
  match_id: string;
  opponent_id: string;
  opponent_name: LocalizedText;
  opponent_short_name?: LocalizedText | null;
  is_home: boolean;
  difficulty_tier: 1 | 2 | 3 | 4 | 5;
  win_prob_pct?: number | null;
}

export interface ClubForecastRow {
  club_id: string;
  current_rank: number;
  current_points: number;
  remaining_matches: number;
  projected_points_mean: number;
  projected_points_p10: number;
  projected_points_median: number;
  projected_points_p90: number;
  title_prob_pct: number;
  top3_prob_pct: number;
  bottom2_prob_pct: number;
  fdr_next_5?: number | null;
  upcoming: UpcomingFixturePill[];
}

export interface SeasonForecast {
  simulations: number;
  remaining_matches: number;
  next_round_number?: number | null;
  clubs: ClubForecastRow[];
}

export interface CalibrationBin {
  label: "underdog_lt30" | "balanced_30_55" | "favorite_gt55";
  predictions_count: number;
  mean_predicted_pct?: number | null;
  actual_hit_rate_pct?: number | null;
}

export interface ModelValidationMetrics {
  matches_evaluated: number;
  total_actual_goals: number;
  total_expected_goals: number;
  goals_minus_xg_total: number;
  xg_per_goal_ratio?: number | null;
  brier_score_1x2?: number | null;
  brier_baseline_climatology?: number | null;
  brier_skill_score_pct?: number | null;
  log_loss_1x2?: number | null;
  calibration_bins: CalibrationBin[];
}

export interface StandingsOutput {
  season: string;
  league: string;
  generated_at: string | null;
  rounds_processed: number;
  rounds_completed?: number;
  clubs_count: number;
  matches_finished: number;
  matches_scheduled?: number;
  matches_with_xg: number;
  xg_source?: AggregateXgSource | null;
  standings: ClubStanding[];
  forecast?: SeasonForecast | null;
  model_validation?: ModelValidationMetrics | null;
}

export interface QfaQuotaRule {
  season: string;
  max_foreign: number;
  max_talented: number;
  label: string;
}

export interface ClubSummary {
  rank: number;
  expected_rank: number | null;
  played: number;
  points: number;
  xpts: number | null;
  goals_for: number;
  goals_against: number;
  xg_for: number | null;
  xg_against: number | null;
  xg_source?: AggregateXgSource | null;
  attack_goals_minus_xg: number | null;
  defense_goals_minus_xg: number | null;
}

export interface GoalIntervalBucket {
  interval: IntervalLabel;
  goals_for: number;
  goals_against: number;
  net: number;
}

export interface QuotaGroupStats {
  unique_players: number;
  appearances: number;
  minutes_played: number;
  minutes_share_pct: number | null;
  goals: number;
  assists: number;
  goal_involvements: number;
  goal_involvements_share_pct: number | null;
}

export interface QuotaGroupVsLocal {
  foreign_plus_talented: QuotaGroupStats;
  local: QuotaGroupStats;
}

export interface QuotaUsageStats {
  max_foreign_in_match: number | null;
  max_talented_in_match: number | null;
  max_foreign_starters_in_match?: number | null;
  max_talented_starters_in_match?: number | null;
  foreign_cap: number;
  talented_cap: number;
}

export interface QfaQuotaBreakdown {
  matches_with_lineups: number;
  total_minutes: number;
  total_goal_involvements: number;
  by_category: {
    foreign: QuotaGroupStats;
    talented: QuotaGroupStats;
    local: QuotaGroupStats;
  };
  quota_group_vs_local: QuotaGroupVsLocal;
  quota_usage: QuotaUsageStats;
}

export interface ClubBenchImpact {
  bench_appearances: number;
  bench_goals: number;
  bench_assists: number;
  bench_goal_involvements: number;
}

export interface ClubGameState {
  matches_scored_first: number;
  points_after_scoring_first: number;
  matches_conceded_first: number;
  points_after_conceding_first: number;
}

export type PlayerCategory = "local" | "foreign" | "talented";
export type PositionGroup = "GK" | "DEF" | "MID" | "FWD";

export interface PlayerPercentiles {
  goals_per_90?: number | null;
  assists_per_90?: number | null;
  key_passes_per_90?: number | null;
  shots_per_90?: number | null;
  tackles_per_90?: number | null;
  avg_rating?: number | null;
  duels_won_per_90?: number | null;
}

export interface GkPercentiles {
  saves_per_90?: number | null;
  save_pct?: number | null;
  goals_conceded_per_90?: number | null;
  clean_sheet_pct?: number | null;
  avg_pass_accuracy?: number | null;
  passes_completed_per_90?: number | null;
  avg_rating?: number | null;
}

export interface SimilarPlayerMatch {
  player_id: string;
  name: string;
  name_ar?: string | null;
  photo_url?: string | null;
  club_id: string;
  category: PlayerCategory;
  age?: number | null;
  similarity_pct: number;
  level_similarity_pct?: number | null;
}

export type PlayerTacticalRole =
  | "clinical_finisher"
  | "creative_forward"
  | "pressing_forward"
  | "all_round_forward"
  | "chance_creator"
  | "ball_winner"
  | "goal_threat_mid"
  | "two_way_midfielder"
  | "attacking_fullback"
  | "stopper_duelist"
  | "ball_playing_defender"
  | "shot_stopper_gk"
  | "sweeper_keeper"
  | "command_goalkeeper";

export interface PlayerMatchLogEntry {
  round_number: number;
  match_id: string;
  kickoff_utc: string;
  opponent_id: string;
  opponent_short_name?: LocalizedText | null;
  is_home: boolean;
  team_goals?: number | null;
  opponent_goals?: number | null;
  result?: "W" | "D" | "L" | null;
  started: boolean;
  minutes_played: number;
  goals: number;
  assists: number;
  key_passes?: number | null;
  shots?: number | null;
  tackles?: number | null;
  rating?: number | null;
}

export interface PlayerRatingPoint {
  round_number: number;
  match_id: string;
  opponent_id: string;
  rating: number | null;
  minutes_played: number;
}

export interface PlayerCorridorShares {
  left_pct: number;
  center_pct: number;
  right_pct: number;
}

export interface PlayerThirdShares {
  defensive_pct: number;
  middle_pct: number;
  attacking_pct: number;
}

export interface PlayerHeatmapData {
  available: boolean;
  source?: "lineup_coords" | "role_profile" | null;
  appearances_tracked: number;
  minutes_tracked: number;
  grid_rows: number;
  grid_cols: number;
  zones: number[];
  primary_zone_row?: number | null;
  primary_zone_col?: number | null;
  avg_depth_pct?: number | null;
  avg_width_pct?: number | null;
  corridor_shares?: PlayerCorridorShares | null;
  third_shares?: PlayerThirdShares | null;
}

export interface PlayerStat {
  player_id: string;
  alias_ids?: string[];
  name: string;
  name_ar?: string | null;
  photo_url?: string | null;
  club_id: string;
  club_name: LocalizedText;
  category: PlayerCategory;
  birth_year?: number | null;
  age?: number | null;
  nationality?: string | null;
  position_group?: PositionGroup | null;
  matches_played: number;
  starts: number;
  sub_appearances: number;
  minutes_played: number;
  goals: number;
  non_penalty_goals?: number | null;
  assists: number;
  goal_involvements: number;
  goals_per_90: number | null;
  npg_per_90?: number | null;
  assists_per_90: number | null;
  gi_per_90: number | null;
  shot_conversion_pct?: number | null;
  sub_goals: number;
  sub_assists: number;
  sub_goal_involvements: number;
  avg_rating?: number | null;
  avg_pass_accuracy?: number | null;
  key_passes_per_90?: number | null;
  tackles_per_90?: number | null;
  shots_per_90?: number | null;
  passes_completed_per_90?: number | null;
  dribbles_won_per_90?: number | null;
  interceptions_per_90?: number | null;
  duels_won_per_90?: number | null;
  saves?: number | null;
  goals_conceded?: number | null;
  clean_sheets?: number | null;
  saves_per_90?: number | null;
  goals_conceded_per_90?: number | null;
  save_pct?: number | null;
  clean_sheet_pct?: number | null;
  rating_history?: PlayerRatingPoint[];
  match_log?: PlayerMatchLogEntry[];
  tactical_role?: PlayerTacticalRole | null;
  heatmap?: PlayerHeatmapData | null;
  percentiles?: PlayerPercentiles | null;
  gk_percentiles?: GkPercentiles | null;
  similar_all?: SimilarPlayerMatch[];
  similar_local_u21?: SimilarPlayerMatch[];
}

export interface PlayersOutput {
  season: string;
  league: string;
  generated_at: string | null;
  players_count: number;
  similarity_metrics_count?: number | null;
  players: PlayerStat[];
}

export interface LeagueTacticalAverages {
  xg_for_per_match: number | null;
  xg_against_per_match: number | null;
  avg_possession: number | null;
  passes_final_third_per_match: number | null;
  big_chances_per_match: number | null;
  field_tilt_pct?: number | null;
  ppda_proxy?: number | null;
  high_turnovers_per_match?: number | null;
}

export interface ClubMatchTrendPoint {
  round_number: number;
  match_id: string;
  opponent_id: string;
  opponent_short_name?: LocalizedText | null;
  is_home: boolean;
  goals_for: number | null;
  goals_against: number | null;
  xg_for: number | null;
  xg_against: number | null;
  points: number | null;
}

export interface ClubSplitStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  ppg: number | null;
  goals_for: number;
  goals_against: number;
  xg_for: number | null;
  xg_against: number | null;
  clean_sheets: number;
}

export interface ClubHomeAwaySplit {
  home: ClubSplitStats;
  away: ClubSplitStats;
}

export interface ClubTacticalSummary {
  clean_sheets: number;
  big_chances_per_match: number | null;
  big_chances_missed_per_match?: number | null;
  passes_final_third_per_match: number | null;
  avg_possession?: number | null;
  field_tilt_pct?: number | null;
  ppda_proxy?: number | null;
  high_turnovers_per_match?: number | null;
  long_pass_share_pct?: number | null;
  crosses_per_match?: number | null;
  avg_first_sub_minute?: number | null;
  yellow_cards?: number;
  red_cards?: number;
  errors_leading_to_goal?: number;
}

export interface ClubYouthRoundPoint {
  round_number: number;
  u23_minutes_share_pct: number | null;
  local_minutes_share_pct: number | null;
}

export interface ClubYouthDevelopment {
  u23_unique_players: number;
  u23_local_players: number;
  u23_minutes: number;
  u23_local_minutes: number;
  u23_minutes_share_pct: number | null;
  u23_local_minutes_share_pct: number | null;
  u23_goals: number;
  u23_assists: number;
  u23_goal_involvements: number;
  avg_squad_age: number | null;
  round_trend?: ClubYouthRoundPoint[];
}

export interface LeagueYouthSummary {
  u23_cutoff_birth_year: number;
  players_with_birth_year: number;
  total_u23_players: number;
  total_u23_local_players: number;
  u23_minutes_share_pct: number | null;
  u23_local_minutes_share_pct: number | null;
  u23_goal_involvements: number;
}

export interface ClubFormationUsage {
  formation: string;
  matches: number;
  share_pct: number;
  points_per_match?: number | null;
}

export interface ClubBestXIPlayer {
  player_id: string;
  name: string;
  name_ar?: string | null;
  photo_url?: string | null;
  category: PlayerCategory;
  position_group?: PositionGroup | null;
  jersey_number?: number | null;
  formation_line: number;
  field_side: number;
  starts: number;
  minutes_played: number;
  goals: number;
  assists: number;
  avg_rating?: number | null;
}

export interface ClubBestXI {
  formation?: string | null;
  formation_matches: number;
  matches_with_starters: number;
  starters: ClubBestXIPlayer[];
}

export interface GoalPartnership {
  club_id: string;
  assister_id: string;
  assister_name: string;
  assister_name_ar?: string | null;
  scorer_id: string;
  scorer_name: string;
  scorer_name_ar?: string | null;
  goals: number;
}

export interface ClubProfile {
  club_id: string;
  name: LocalizedText;
  short_name: LocalizedText | null;
  logo_url?: string | null;
  own_goals_for?: number;
  xg_for_per_match?: number | null;
  xg_against_per_match?: number | null;
  avg_possession?: number | null;
  passes_final_third_per_match?: number | null;
  big_chances_per_match?: number | null;
  field_tilt_pct?: number | null;
  ppda_proxy?: number | null;
  high_turnovers_per_match?: number | null;
  summary: ClubSummary;
  goal_events_matches_available: number;
  goal_intervals: GoalIntervalBucket[];
  qfa_quota: QfaQuotaBreakdown;
  bench_impact?: ClubBenchImpact;
  game_state?: ClubGameState;
  match_trend?: ClubMatchTrendPoint[];
  home_away_split?: ClubHomeAwaySplit | null;
  tactical_summary?: ClubTacticalSummary | null;
  youth_development?: ClubYouthDevelopment | null;
  formations_used?: ClubFormationUsage[];
  best_xi?: ClubBestXI | null;
  goal_partnerships?: GoalPartnership[];
}

export interface ClubsOutput {
  season: string;
  league: string;
  generated_at: string | null;
  qfa_quota_rule: QfaQuotaRule;
  clubs_count: number;
  xg_source?: AggregateXgSource | null;
  league_averages?: LeagueTacticalAverages | null;
  youth_summary?: LeagueYouthSummary | null;
  top_partnerships?: GoalPartnership[];
  clubs: ClubProfile[];
}

export interface SearchIndexClubItem {
  id: string;
  name: LocalizedText;
  short_name?: LocalizedText | null;
  logo_url?: string | null;
  rank: number;
  points: number;
}

export interface SearchIndexPlayerItem {
  id: string;
  name: string;
  name_ar?: string | null;
  photo_url?: string | null;
  club_id: string;
  club_name: LocalizedText;
  category: PlayerCategory;
  position_group?: PositionGroup | null;
  goals: number;
  assists: number;
}

export interface SearchIndexMatchItem {
  id: string;
  round: number;
  status: MatchStatus;
  home_name: LocalizedText;
  away_name: LocalizedText;
  score_home?: number | null;
  score_away?: number | null;
  competition_id?: string;
  competition_name?: LocalizedText | null;
  stage_name?: LocalizedText | null;
}

export interface SearchIndexCupItem {
  id: string;
  name: LocalizedText;
  short_name: LocalizedText;
  status: CupStatus;
  matches_finished: number;
  matches_total: number;
}

export interface SearchIndexPayload {
  clubs: SearchIndexClubItem[];
  players: SearchIndexPlayerItem[];
  matches: SearchIndexMatchItem[];
  cups?: SearchIndexCupItem[];
}

export type CompetitionFormat = "league" | "knockout" | "group_and_knockout";
export type CupStatus = "upcoming" | "in_progress" | "completed";

export interface MatchScore {
  home: number | null;
  away: number | null;
  winner: "home" | "away" | "draw" | null;
  went_to_extra_time?: boolean;
  penalties_home?: number | null;
  penalties_away?: number | null;
  qualified_team_id?: string | null;
}

export interface MatchXgStats {
  available: boolean;
  xg_source?: XgSource | null;
  home: number | null;
  away: number | null;
  diff_home: number | null;
  goals_minus_xg_home: number | null;
  goals_minus_xg_away: number | null;
}

export interface MatchPreMatchPrediction {
  projected_xg_home: number;
  projected_xg_away: number;
  win_prob_home: number;
  draw_prob: number;
  win_prob_away: number;
}

export interface MatchExpectedOutcome {
  win_prob_home: number;
  draw_prob: number;
  win_prob_away: number;
  xpts_home: number;
  xpts_away: number;
}

export interface EnrichedGoalEvent {
  minute: number;
  extra_minute: number | null;
  display_minute: string;
  interval: IntervalLabel;
  half: 1 | 2 | 3 | 4 | null;
  team_id: string;
  scorer_id: string | null;
  scorer_name: string | null;
  scorer_name_ar?: string | null;
  assist_id: string | null;
  assist_name: string | null;
  assist_name_ar?: string | null;
  is_own_goal: boolean;
  is_penalty: boolean;
}

export interface MatchTeamQuotaSummary {
  foreign_players: number;
  foreign_minutes: number;
  talented_players: number;
  talented_minutes: number;
  local_players: number;
  local_minutes: number;
}

export interface MatchQuotaBlock {
  available: boolean;
  home: MatchTeamQuotaSummary | null;
  away: MatchTeamQuotaSummary | null;
}

export interface MatchTeamStats {
  shots_home: number | null;
  shots_away: number | null;
  shots_on_target_home: number | null;
  shots_on_target_away: number | null;
  possession_home: number | null;
  possession_away: number | null;
  big_chances_home?: number | null;
  big_chances_away?: number | null;
  big_chances_missed_home?: number | null;
  big_chances_missed_away?: number | null;
  shots_inside_box_home?: number | null;
  shots_inside_box_away?: number | null;
  shots_outside_box_home?: number | null;
  shots_outside_box_away?: number | null;
  passes_final_third_home?: number | null;
  passes_final_third_away?: number | null;
  key_passes_home?: number | null;
  key_passes_away?: number | null;
  passes_opp_half_home?: number | null;
  passes_opp_half_away?: number | null;
  final_third_recoveries_home?: number | null;
  final_third_recoveries_away?: number | null;
  field_tilt_home_pct?: number | null;
  field_tilt_away_pct?: number | null;
  corners_home?: number | null;
  corners_away?: number | null;
  fouls_home?: number | null;
  fouls_away?: number | null;
  yellow_cards_home?: number | null;
  yellow_cards_away?: number | null;
  red_cards_home?: number | null;
  red_cards_away?: number | null;
  first_sub_minute_home?: number | null;
  first_sub_minute_away?: number | null;
}

export interface MatchLineupPlayer {
  player_id: string;
  name: string;
  name_ar?: string | null;
  category: PlayerCategory;
  jersey_number: number | null;
  position_line: number | null;
  field_side: number | null;
  rating: number | null;
  goals: number;
  assists: number;
  minutes_played: number;
}

export interface MatchTeamLineup {
  formation: string | null;
  starters: MatchLineupPlayer[];
}

export interface MatchLineups {
  available: boolean;
  home: MatchTeamLineup | null;
  away: MatchTeamLineup | null;
  best_rating_player_ids: string[];
}

export interface MatchCard {
  match_id: string;
  competition_id?: string;
  competition_name?: LocalizedText | null;
  competition_format?: CompetitionFormat;
  round_number: number;
  stage_code?: string | null;
  stage_name?: LocalizedText | null;
  group_name?: string | null;
  kickoff_utc: string;
  status: MatchStatus;
  stadium: LocalizedText | null;
  home_team: ClubRef;
  away_team: ClubRef;
  score: MatchScore;
  xg: MatchXgStats;
  expected_outcome: MatchExpectedOutcome | null;
  pre_match_prediction?: MatchPreMatchPrediction | null;
  formation_home?: string | null;
  formation_away?: string | null;
  stats?: MatchTeamStats;
  goals: EnrichedGoalEvent[];
  qfa_quota_match: MatchQuotaBlock;
  lineups?: MatchLineups | null;
}

export interface MatchesOutput {
  season: string;
  league: string;
  generated_at: string | null;
  matches_count: number;
  xg_source?: AggregateXgSource | null;
  matches: MatchCard[];
}

export interface CompetitionIndexEntry {
  id: string;
  name: LocalizedText;
  short_name: LocalizedText;
  format: CompetitionFormat;
  season: string;
  status: CupStatus;
  matches_total: number;
  matches_finished: number;
  matches_scheduled: number;
  clubs_count: number;
  current_stage_code: string | null;
  current_stage_name: LocalizedText | null;
  next_kickoff_utc: string | null;
  winner: ClubRef | null;
  runner_up: ClubRef | null;
  data_path: string;
}

export interface CompetitionsIndexOutput {
  season: string;
  generated_at: string | null;
  competitions: CompetitionIndexEntry[];
}

export interface CupStageBlock {
  stage_code: string;
  stage_name: LocalizedText;
  stage_order: number;
  matches: MatchCard[];
}

export interface CupGroupRow {
  rank: number;
  club: ClubRef;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

export interface CupGroupTable {
  group_name: string;
  rows: CupGroupRow[];
}

export interface CupPlayerStatRow {
  player_id: string;
  name: string;
  name_ar?: string | null;
  photo_url?: string | null;
  club_id: string;
  club_name: LocalizedText;
  club_short_name?: LocalizedText | null;
  matches_played: number;
  minutes_played: number;
  goals: number;
  assists: number;
  avg_rating: number | null;
}

export interface CupLeaderboards {
  top_scorers: CupPlayerStatRow[];
  top_assisters: CupPlayerStatRow[];
  top_rated: CupPlayerStatRow[];
}

export interface CupOutput {
  competition_id: string;
  name: LocalizedText;
  short_name: LocalizedText;
  format: CompetitionFormat;
  season: string;
  generated_at: string | null;
  status: CupStatus;
  matches_total: number;
  matches_finished: number;
  matches_scheduled: number;
  matches_with_xg: number;
  xg_source?: AggregateXgSource | null;
  clubs_count: number;
  winner: ClubRef | null;
  runner_up: ClubRef | null;
  stages: CupStageBlock[];
  groups: CupGroupTable[];
  matches: MatchCard[];
  leaderboards: CupLeaderboards;
}
