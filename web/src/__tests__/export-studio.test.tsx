import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toPng } from "html-to-image";
import { CompareCanvas } from "@/components/CompareCanvas";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { MatchStudioCanvas } from "@/components/MatchStudioCanvas";
import { PlayerHeatmap } from "@/components/PlayerHeatmap";
import { TeamOfSeasonSection } from "@/components/TeamOfSeasonSection";
import { YouthObservatorySection } from "@/components/YouthObservatorySection";
import { ComparePlayersCanvas } from "@/components/studio/ComparePlayersCanvas";
import { ExportPreviewModal } from "@/components/studio/ExportPreviewModal";
import { PlayerCardCanvas } from "@/components/studio/PlayerCardCanvas";
import type { CompareClubVM } from "@/lib/compare";
import type {
  ClubProfile,
  ClubRef,
  LeagueYouthSummary,
  MatchCard,
  PlayerStat,
} from "@/lib/types";

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  ),
  getFontEmbedCSS: vi.fn().mockResolvedValue("/* mock-css */"),
}));

const RAYYAN: ClubRef = {
  id: "al-rayyan",
  name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
  short_name: { ar: "ريان", en: "RAY", fr: "RAY" },
  logo_url: "/logos/al-rayyan.png",
};

const DUHAIL: ClubRef = {
  id: "al-duhail",
  name: { ar: "الدحيل", en: "Al-Duhail", fr: "Al-Duhail" },
  short_name: { ar: "دحيل", en: "DUH", fr: "DUH" },
  logo_url: "/logos/al-duhail.png",
};

const MATCH_FIXTURE: MatchCard = {
  match_id: "qsl-2026-27-r07-al-rayyan-al-duhail",
  round_number: 7,
  kickoff_utc: "2026-10-18T17:00:00Z",
  status: "finished",
  stadium: {
    ar: "استاد أحمد بن علي",
    en: "Ahmad Bin Ali Stadium",
    fr: "Stade Ahmad Bin Ali",
  },
  home_team: RAYYAN,
  away_team: DUHAIL,
  score: { home: 2, away: 1, winner: "home" },
  xg: {
    available: true,
    home: 2.1,
    away: 1.2,
    diff_home: 0.9,
    goals_minus_xg_home: -0.1,
    goals_minus_xg_away: -0.2,
  },
  expected_outcome: {
    win_prob_home: 0.59,
    draw_prob: 0.22,
    win_prob_away: 0.19,
    xpts_home: 1.99,
    xpts_away: 0.79,
  },
  formation_home: "4-2-3-1",
  formation_away: "4-3-3",
  stats: {
    shots_home: 15,
    shots_away: 12,
    shots_on_target_home: 6,
    shots_on_target_away: 4,
    possession_home: 44.5,
    possession_away: 55.5,
    big_chances_home: 4,
    big_chances_away: 2,
    shots_inside_box_home: 10,
    shots_inside_box_away: 7,
    passes_final_third_home: 64,
    passes_final_third_away: 71,
    field_tilt_home_pct: 47.4,
    field_tilt_away_pct: 52.6,
  },
  goals: [
    {
      minute: 23,
      extra_minute: null,
      display_minute: "23'",
      interval: "16-30",
      half: 1,
      team_id: "al-rayyan",
      scorer_id: "612126",
      scorer_name: "Roger Guedes",
      scorer_name_ar: "روجر غيديس",
      assist_id: null,
      assist_name: null,
      is_own_goal: false,
      is_penalty: false,
    },
  ],
  qfa_quota_match: {
    available: true,
    home: {
      foreign_players: 5,
      foreign_minutes: 450,
      talented_players: 1,
      talented_minutes: 90,
      local_players: 5,
      local_minutes: 450,
    },
    away: {
      foreign_players: 5,
      foreign_minutes: 450,
      talented_players: 2,
      talented_minutes: 180,
      local_players: 4,
      local_minutes: 360,
    },
  },
  lineups: {
    available: true,
    best_rating_player_ids: ["612126"],
    home: {
      formation: "4-2-3-1",
      starters: [
        {
          player_id: "612126",
          name: "Roger Guedes",
          name_ar: "روجر غيديس",
          category: "foreign",
          jersey_number: 96,
          position_line: 4,
          field_side: 50,
          rating: 8.6,
          goals: 1,
          assists: 1,
          minutes_played: 90,
        },
        {
          player_id: "510001",
          name: "Julien De Sart",
          name_ar: "جوليان دي سارت",
          category: "foreign",
          jersey_number: 8,
          position_line: 2,
          field_side: 40,
          rating: 7.9,
          goals: 0,
          assists: 1,
          minutes_played: 90,
        },
      ],
    },
    away: {
      formation: "4-3-3",
      starters: [
        {
          player_id: "375133",
          name: "Edmilson Junior",
          name_ar: "إدميلسون جونيور",
          category: "local",
          jersey_number: 10,
          position_line: 3,
          field_side: 25,
          rating: 7.4,
          goals: 0,
          assists: 0,
          minutes_played: 90,
        },
      ],
    },
  },
};

const LEAGUE_AVERAGES_FIXTURE = {
  xg_for_per_match: 1.82,
  xg_against_per_match: 1.82,
  avg_possession: 50.0,
  passes_final_third_per_match: 73.85,
  big_chances_per_match: 2.71,
  field_tilt_pct: 49.8,
  ppda_proxy: 10.14,
  high_turnovers_per_match: 2.81,
};

function makePlayer(overrides: Partial<PlayerStat>): PlayerStat {
  return {
    player_id: "p1",
    name: "Akram Afif",
    name_ar: "أكرم عفيف",
    club_id: "al-rayyan",
    club_name: RAYYAN.name,
    category: "local",
    age: 29,
    position_group: "FWD",
    matches_played: 12,
    starts: 12,
    sub_appearances: 0,
    minutes_played: 1050,
    goals: 10,
    assists: 7,
    goal_involvements: 17,
    goals_per_90: 0.86,
    npg_per_90: 0.77,
    assists_per_90: 0.6,
    gi_per_90: 1.46,
    shot_conversion_pct: 29.4,
    avg_rating: 8.55,
    avg_pass_accuracy: 83.4,
    key_passes_per_90: 4.1,
    tackles_per_90: 0.4,
    interceptions_per_90: 0.3,
    dribbles_won_per_90: 1.5,
    duels_won_per_90: 3.1,
    shots_per_90: 2.8,
    sub_goals: 0,
    sub_assists: 0,
    sub_goal_involvements: 0,
    rating_history: [
      { round_number: 1, match_id: "m1", opponent_id: "al-duhail", rating: 8.2, minutes_played: 90 },
      { round_number: 2, match_id: "m2", opponent_id: "al-duhail", rating: 8.9, minutes_played: 90 },
    ],
    percentiles: {
      goals_per_90: 94,
      assists_per_90: 98,
      key_passes_per_90: 96,
      shots_per_90: 82,
      tackles_per_90: 14,
      avg_rating: 99,
      duels_won_per_90: 45,
    },
    heatmap: {
      available: true,
      source: "lineup_coords",
      appearances_tracked: 12,
      minutes_tracked: 1050,
      grid_rows: 3,
      grid_cols: 5,
      zones: [2, 5, 11, 24, 16, 1, 3, 7, 12, 10, 0, 1, 2, 3, 3],
      primary_zone_row: 0,
      primary_zone_col: 3,
      avg_depth_pct: 70,
      avg_width_pct: 32,
      corridor_shares: { left_pct: 58, center_pct: 33, right_pct: 9 },
      third_shares: { defensive_pct: 7, middle_pct: 36, attacking_pct: 57 },
    },
    similar_all: [
      {
        player_id: "p2",
        name: "Roger Guedes",
        name_ar: "روجر غيديس",
        club_id: "al-duhail",
        category: "foreign",
        age: 29,
        similarity_pct: 94.2,
        level_similarity_pct: 78.6,
      },
      {
        player_id: "p3",
        name: "Yacine Brahimi",
        name_ar: "ياسين براهيمي",
        club_id: "al-duhail",
        category: "foreign",
        age: 36,
        similarity_pct: 89.5,
        level_similarity_pct: 74.1,
      },
    ],
    ...overrides,
  };
}

describe("PNG Export Studio Refonte", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(toPng).mockClear();
  });

  it("ExportPreviewModal switches export language (AR/EN/FR) independently of page locale, renders Top 3 match players + QSL avg ticks, and exports transparent TV overlay at pixelRatio >= 2", async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    render(
      <LanguageProvider>
        <ExportPreviewModal
          open
          onClose={() => {}}
          title="Studio Match"
          kind="match"
          slug={MATCH_FIXTURE.match_id}
          availablePresets={["social", "broadcast"]}
          initialPreset="social"
          previewAlt="Al-Rayyan vs Al-Duhail"
          renderCanvas={({ ref, locale, preset, backgroundMode }) => (
            <MatchStudioCanvas
              ref={ref}
              match={MATCH_FIXTURE}
              format={preset}
              locale={locale}
              backgroundMode={backgroundMode}
              leagueAverages={LEAGUE_AVERAGES_FIXTURE}
            />
          )}
        />
      </LanguageProvider>,
    );

    const modal = screen.getByTestId("export-preview-modal");
    // Initially matches French page locale with burgundy header band, Top 3 performers, and Moy. QSL ticks
    expect(within(modal).getAllByText("sqxG").length).toBeGreaterThanOrEqual(1);
    expect(within(modal).getByText("qsl-analytics-2027.pages.dev")).toBeInTheDocument();
    expect(within(modal).getByText("4-2-3-1")).toBeInTheDocument();
    expect(within(modal).getByText("4-3-3")).toBeInTheDocument();
    expect(within(modal).getByText("Top 3 joueurs du match")).toBeInTheDocument();
    const top3Box = within(modal).getByTestId("match-top3-players");
    expect(top3Box).toHaveTextContent("Roger Guedes");
    expect(top3Box).toHaveTextContent("Julien De Sart");
    expect(top3Box).toHaveTextContent("Edmilson Junior");
    expect(modal.querySelectorAll('[data-benchmark="qsl-avg"]').length).toBeGreaterThanOrEqual(6);
    expect(within(modal).getByTestId("canvas-header-band")).toHaveStyle({
      backgroundColor: "#8A1538",
    });

    // Switch export language to AR without changing document direction
    fireEvent.click(within(modal).getByRole("radio", { name: /العربية/ }));
    expect(document.documentElement.dir).toBe("ltr");
    expect(within(modal).getAllByText("الريان").length).toBeGreaterThanOrEqual(1);
    expect(within(modal).getAllByText("روجر غيديس").length).toBeGreaterThanOrEqual(1);
    expect(within(modal).getByText("أفضل 3 لاعبين في المباراة")).toBeInTheDocument();
    expect(within(modal).getAllByText("sqxG").length).toBeGreaterThanOrEqual(1);

    // Switch format to Broadcast and background to Transparent TV Overlay
    fireEvent.click(within(modal).getByRole("radio", { name: /Diffusion TV/i }));
    fireEvent.click(within(modal).getByRole("radio", { name: /Incrustation TV/i }));

    fireEvent.click(within(modal).getByRole("button", { name: "Télécharger PNG HD" }));
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(1);
    });
    const callOptions = vi.mocked(toPng).mock.calls[0][1] as Record<string, unknown>;
    expect(callOptions).toMatchObject({
      width: 1920,
      height: 1080,
      canvasWidth: 1920,
      canvasHeight: 1080,
      pixelRatio: 2,
    });
    expect(callOptions.backgroundColor).toBeUndefined();
    expect(screen.getByTestId("export-verification-banner")).toHaveTextContent(
      /-broadcast-tv-ar\.png/,
    );
  });

  it("CompareCanvas renders dual sqxG curves, Monte Carlo Title & Top 3 bars, Moy. QSL markers, real club abbreviations, and U23 youth stats", () => {
    const clubA: CompareClubVM = {
      club_id: "al-rayyan",
      name: RAYYAN.name,
      short_name: RAYYAN.short_name,
      logo_url: RAYYAN.logo_url,
      rank: 1,
      points: 28,
      played: 12,
      goal_difference: 15,
      expected_rank: 2,
      xpts: 22.4,
      points_minus_xpts: 5.6,
      form: ["W", "W", "D", "W", "W"],
      goal_events_matches_available: 12,
      intervals: [{ interval: "0-15", goals_for: 4, goals_against: 1, net: 3 }],
      qfa: {
        quota_minutes_share_pct: 61,
        quota_gi_share_pct: 70,
        foreign_min_pct: 49,
        talented_min_pct: 12,
        local_min_pct: 39,
      },
      bench: null,
      gameState: null,
      tactical: {
        cleanSheets: 5,
        bigChancesPerMatch: 3.5,
        passesFinalThirdPerMatch: 72.1,
        fieldTiltPct: 51.0,
        ppdaProxy: 9.44,
        xgForPerMatch: 2.1,
      },
      homeAway: null,
      forecast: {
        projected_points_mean: 42.4,
        title_prob_pct: 51.8,
        top3_prob_pct: 99.3,
        fdr_next_5: 1.8,
      },
      youth: {
        u23MinutesSharePct: 11.1,
        u23LocalMinutesSharePct: 1.6,
        avgSquadAge: 27.7,
      },
      matchTrend: [
        { round_number: 1, match_id: "r1", opponent_id: "al-sadd", is_home: true, goals_for: 2, goals_against: 1, xg_for: 1.89, xg_against: 0.9, points: 3 },
        { round_number: 2, match_id: "r2", opponent_id: "al-duhail", is_home: false, goals_for: 3, goals_against: 1, xg_for: 2.34, xg_against: 1.1, points: 3 },
      ],
      topPlayers: [],
    };
    const clubB: CompareClubVM = {
      ...clubA,
      club_id: "al-duhail",
      name: DUHAIL.name,
      short_name: DUHAIL.short_name,
      logo_url: DUHAIL.logo_url,
      rank: 2,
      points: 25,
      tactical: {
        ...clubA.tactical,
        fieldTiltPct: 60.4,
        ppdaProxy: 8.12,
        xgForPerMatch: 1.92,
      },
      forecast: {
        projected_points_mean: 39.2,
        title_prob_pct: 31.0,
        top3_prob_pct: 94.6,
        fdr_next_5: 2.3,
      },
      youth: {
        u23MinutesSharePct: 19.4,
        u23LocalMinutesSharePct: 7.8,
        avgSquadAge: 26.2,
      },
      matchTrend: [
        { round_number: 1, match_id: "r1b", opponent_id: "al-sadd", is_home: true, goals_for: 1, goals_against: 0, xg_for: 1.45, xg_against: 0.7, points: 3 },
        { round_number: 2, match_id: "r2b", opponent_id: "al-rayyan", is_home: false, goals_for: 1, goals_against: 3, xg_for: 1.62, xg_against: 2.3, points: 0 },
      ],
    };

    const { container, rerender } = render(
      <CompareCanvas
        clubA={clubA}
        clubB={clubB}
        roundsProcessed={12}
        preset="social"
        locale="fr"
        leagueAverages={LEAGUE_AVERAGES_FIXTURE}
      />,
    );

    expect(screen.getByText("RAY marque / DUH encaisse")).toBeInTheDocument();
    expect(screen.getByText("DUH marque / RAY encaisse")).toBeInTheDocument();
    expect(screen.queryByText("A marque / B encaisse")).not.toBeInTheDocument();
    expect(screen.getByText("42.4")).toBeInTheDocument();
    expect(screen.getAllByText("51.8%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("99.3%")).toBeInTheDocument();
    expect(screen.getByText("94.6%")).toBeInTheDocument();
    expect(screen.getByText("9.44")).toBeInTheDocument();
    expect(screen.getByText("11.1%")).toBeInTheDocument();
    expect(screen.getByText("1.6%")).toBeInTheDocument();
    expect(screen.getByText("19.4%")).toBeInTheDocument();
    expect(screen.getByText("7.8%")).toBeInTheDocument();
    expect(screen.getByTestId("compare-sqxg-chart")).toBeInTheDocument();
    expect(screen.getByTestId("compare-monte-carlo-bars")).toBeInTheDocument();
    expect(screen.getByTestId("compare-benchmark-bars")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-benchmark="qsl-avg"]').length).toBe(3);
    expect(screen.getByText("qsl-analytics-2027.pages.dev")).toBeInTheDocument();

    // Arabic RTL uses official Arabic abbreviations
    rerender(
      <CompareCanvas
        clubA={clubA}
        clubB={clubB}
        roundsProcessed={12}
        preset="broadcast"
        locale="ar"
        leagueAverages={LEAGUE_AVERAGES_FIXTURE}
      />,
    );
    expect(screen.getByText("ريان يسجل / دحيل يستقبل")).toBeInTheDocument();
    expect(screen.getByText("دحيل يسجل / ريان يستقبل")).toBeInTheDocument();
    expect(screen.getByTestId("compare-sqxg-chart")).toBeInTheDocument();
  });

  it("ComparePlayersCanvas renders SVG zone labels strictly after pitch lines and shows Age, Status, enriched stats, and Style/Level similarity", () => {
    const pA = makePlayer({ player_id: "p1", name: "Akram Afif", name_ar: "أكرم عفيف", age: 29, category: "local" });
    const pB = makePlayer({
      player_id: "p2",
      name: "Roger Guedes",
      name_ar: "روجر غيديس",
      club_id: "al-duhail",
      category: "foreign",
      age: 30,
      npg_per_90: 0.65,
      shot_conversion_pct: 22.1,
      avg_pass_accuracy: 79.8,
    });

    const { container } = render(
      <ComparePlayersCanvas
        playerA={pA}
        playerB={pB}
        clubA={RAYYAN}
        clubB={DUHAIL}
        locale="fr"
        roundsProcessed={12}
      />,
    );

    // Check SVG layer order: pitch-lines must precede zone-labels in DOM
    const pitchLayer = container.querySelector('[data-layer="pitch-lines"]');
    const labelLayer = container.querySelector('[data-layer="zone-labels"]');
    expect(pitchLayer).not.toBeNull();
    expect(labelLayer).not.toBeNull();
    expect(
      pitchLayer!.compareDocumentPosition(labelLayer!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(screen.getByText("29")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getByText("Local QAT")).toBeInTheDocument();
    expect(screen.getByText("Étranger")).toBeInTheDocument();
    expect(screen.getByText("Buts hors pen. / 90")).toBeInTheDocument();
    expect(screen.getByText("Conversion tirs %")).toBeInTheDocument();
    expect(screen.getByText("Précision passes %")).toBeInTheDocument();
    expect(screen.getByTestId("duel-similarity-strip")).toHaveTextContent("94.2%");
    expect(screen.getByTestId("duel-similarity-strip")).toHaveTextContent("78.6%");
    expect(screen.getByText("qsl-analytics-2027.pages.dev")).toBeInTheDocument();
  });

  it("PlayerCardCanvas displays 2 Hero KPIs, 15-zone tactical heatmap beside 7-axis radar, Top 2 label across FR/EN/AR, and GK 7-axis radar", () => {
    const outfield = makePlayer({});
    const { rerender } = render(
      <PlayerCardCanvas
        player={outfield}
        club={RAYYAN}
        locale="fr"
        cohortSize={79}
        similarLookup={{
          p2: { club: DUHAIL, position_group: "FWD", avg_rating: 7.7 },
          p3: { club: DUHAIL, position_group: "FWD", avg_rating: 7.5 },
        }}
      />,
    );

    expect(screen.getByTestId("player-hero-kpis")).toHaveTextContent("8.55");
    expect(screen.getByTestId("player-hero-kpis")).toHaveTextContent("17");
    expect(screen.getByTestId("player-card-heatmap")).toBeInTheDocument();
    expect(screen.getByText("Top 2 profils similaires")).toBeInTheDocument();
    expect(screen.queryByText("Top 3 profils similaires")).not.toBeInTheDocument();
    expect(screen.getByText("Buts hors pen. / 90")).toBeInTheDocument();
    expect(screen.getByText("Conversion tirs %")).toBeInTheDocument();
    expect(screen.getByText("94.2%")).toBeInTheDocument();
    expect(screen.getByText("78.6%")).toBeInTheDocument();
    expect(screen.getByText("89.5%")).toBeInTheDocument();
    expect(screen.getByText("74.1%")).toBeInTheDocument();
    expect(screen.getByText("qsl-analytics-2027.pages.dev")).toBeInTheDocument();

    // English locale uses Top 2 similar profiles
    rerender(
      <PlayerCardCanvas
        player={outfield}
        club={RAYYAN}
        locale="en"
        cohortSize={79}
        similarLookup={{}}
      />,
    );
    expect(screen.getByText("Top 2 similar profiles")).toBeInTheDocument();

    // Goalkeeper card automatically displays 7-axis GK radar and Arabic Top 2 label
    const gk = makePlayer({
      player_id: "gk1",
      name: "Meshaal Barsham",
      name_ar: "مشعل برشم",
      position_group: "GK",
      saves: 34,
      saves_per_90: 3.1,
      save_pct: 76.2,
      goals_conceded_per_90: 0.9,
      clean_sheet_pct: 40.0,
      passes_completed_per_90: 23.4,
      gk_percentiles: {
        saves_per_90: 82,
        save_pct: 88,
        goals_conceded_per_90: 91,
        clean_sheet_pct: 85,
        avg_pass_accuracy: 79,
        passes_completed_per_90: 76,
        avg_rating: 86,
      },
    });
    rerender(
      <PlayerCardCanvas
        player={gk}
        club={RAYYAN}
        locale="ar"
        cohortSize={16}
        similarLookup={{}}
      />,
    );
    expect(screen.getAllByText("مشعل برشم").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("أقرب ملفين مشابهين")).toBeInTheDocument();
    expect(screen.getByText(/المستوى مقارنة مع حراس الدوري/)).toBeInTheDocument();
    const arCardCols = screen.getByTestId("player-card-heatmap-cols");
    expect(arCardCols).toHaveAttribute("dir", "ltr");
    expect(arCardCols).toHaveStyle({ direction: "ltr" });
    expect(arCardCols.textContent).toContain("منطقة الجزاء");
    expect(arCardCols.textContent).toContain("منطقة الخصم");
  });

  it("renders all colored 4% zones on Roberto Firmino in ComparePlayersCanvas PNG export", () => {
    const firmino = makePlayer({
      player_id: "120007",
      name: "Roberto Firmino",
      name_ar: "روبرتو فيرمينو",
      heatmap: {
        available: true,
        source: "lineup_coords",
        appearances_tracked: 11,
        minutes_tracked: 898,
        grid_rows: 3,
        grid_cols: 5,
        zones: [0.1, 0.2, 1.4, 3.5, 4.0, 0.9, 1.4, 13.9, 33.8, 31.7, 0.1, 0.2, 1.4, 3.5, 3.9],
        primary_zone_row: 1,
        primary_zone_col: 3,
        avg_depth_pct: 73.2,
        avg_width_pct: 50.0,
        corridor_shares: { left_pct: 9.1, center_pct: 81.8, right_pct: 9.1 },
        third_shares: { defensive_pct: 2.4, middle_pct: 30.8, attacking_pct: 66.8 },
      },
    });
    const other = makePlayer({ player_id: "p2", name: "Akram Afif", name_ar: "أكرم عفيف" });

    const { container } = render(
      <ComparePlayersCanvas
        playerA={firmino}
        playerB={other}
        clubA={RAYYAN}
        clubB={DUHAIL}
        locale="fr"
        roundsProcessed={12}
      />,
    );

    const firstHeatmapLabels = container.querySelectorAll('[data-layer="zone-labels"]')[0];
    const texts = Array.from(firstHeatmapLabels.querySelectorAll("text")).map(
      (node) => node.textContent,
    );
    // All 7 colored zones (>= 1.5%): four 4% zones (3.5, 4.0, 3.5, 3.9) plus 14%, 34%, 32%
    expect(texts.filter((t) => t === "4%")).toHaveLength(4);
    expect(texts).toContain("14%");
    expect(texts).toContain("34%");
    expect(texts).toContain("32%");
  });

  it("keeps PlayerHeatmap 5-column labels strictly dir=ltr in Arabic RTL mode", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    const firmino = makePlayer({});
    render(
      <LanguageProvider>
        <PlayerHeatmap heatmap={firmino.heatmap} />
      </LanguageProvider>,
    );

    const cols = screen.getByTestId("player-heatmap-cols");
    expect(cols).toHaveAttribute("dir", "ltr");
    expect(cols).toHaveStyle({ direction: "ltr" });
    const labels = Array.from(cols.querySelectorAll("bdi")).map((n) => n.textContent);
    expect(labels).toEqual([
      "منطقة الجزاء",
      "بناء اللعب",
      "وسط الملعب",
      "الثلث الأخير",
      "منطقة الخصم",
    ]);
  });

  it("opens ExportPreviewModal on YouthObservatorySection and TeamOfSeasonSection", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const youthSummary: LeagueYouthSummary = {
      u23_cutoff_birth_year: 2003,
      players_with_birth_year: 250,
      total_u23_players: 52,
      total_u23_local_players: 30,
      u23_minutes_share_pct: 14.5,
      u23_local_minutes_share_pct: 8.2,
      u23_goal_involvements: 24,
    };
    const clubProfiles: ClubProfile[] = [
      {
        club_id: "al-rayyan",
        name: RAYYAN.name,
        short_name: RAYYAN.short_name,
        summary: {
          rank: 1,
          expected_rank: 1,
          played: 12,
          points: 28,
          xpts: 24,
          goals_for: 22,
          goals_against: 9,
          xg_for: 20,
          xg_against: 10,
          attack_goals_minus_xg: 2,
          defense_goals_minus_xg: 1,
        },
        goal_events_matches_available: 12,
        goal_intervals: [],
        qfa_quota: {
          matches_with_lineups: 12,
          total_minutes: 1000,
          total_goal_involvements: 20,
          by_category: {
            foreign: { unique_players: 5, appearances: 50, minutes_played: 500, minutes_share_pct: 50, goals: 10, assists: 5, goal_involvements: 15, goal_involvements_share_pct: 75 },
            talented: { unique_players: 2, appearances: 10, minutes_played: 100, minutes_share_pct: 10, goals: 1, assists: 1, goal_involvements: 2, goal_involvements_share_pct: 10 },
            local: { unique_players: 5, appearances: 40, minutes_played: 400, minutes_share_pct: 40, goals: 2, assists: 1, goal_involvements: 3, goal_involvements_share_pct: 15 },
          },
          quota_group_vs_local: {
            foreign_plus_talented: { unique_players: 7, appearances: 60, minutes_played: 600, minutes_share_pct: 60, goals: 11, assists: 6, goal_involvements: 17, goal_involvements_share_pct: 85 },
            local: { unique_players: 5, appearances: 40, minutes_played: 400, minutes_share_pct: 40, goals: 2, assists: 1, goal_involvements: 3, goal_involvements_share_pct: 15 },
          },
          quota_usage: { max_foreign_in_match: 5, max_talented_in_match: 2, foreign_cap: 5, talented_cap: 2 },
        },
        youth_development: {
          u23_unique_players: 5,
          u23_local_players: 3,
          u23_minutes: 1800,
          u23_local_minutes: 1100,
          u23_minutes_share_pct: 18.2,
          u23_local_minutes_share_pct: 11.4,
          u23_goals: 2,
          u23_assists: 2,
          u23_goal_involvements: 4,
          avg_squad_age: 25.1,
        },
      },
    ];

    const pool: PlayerStat[] = [
      makePlayer({ player_id: "gk1", name: "Keeper One", name_ar: "حارس واحد", position_group: "GK", avg_rating: 7.7 }),
      ...Array.from({ length: 4 }, (_, i) =>
        makePlayer({ player_id: `d${i}`, name: `Defender ${i}`, position_group: "DEF", avg_rating: 7.6 - i * 0.1 }),
      ),
      ...Array.from({ length: 3 }, (_, i) =>
        makePlayer({ player_id: `m${i}`, name: `Midfielder ${i}`, position_group: "MID", avg_rating: 8.0 - i * 0.1 }),
      ),
      ...Array.from({ length: 3 }, (_, i) =>
        makePlayer({ player_id: `f${i}`, name: `Forward ${i}`, position_group: "FWD", avg_rating: 8.7 - i * 0.2 }),
      ),
    ];

    render(
      <LanguageProvider>
        <YouthObservatorySection
          clubs={clubProfiles}
          summary={youthSummary}
          roundsCompleted={12}
        />
        <TeamOfSeasonSection
          players={pool}
          clubs={[RAYYAN, DUHAIL]}
          roundsCompleted={12}
        />
      </LanguageProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Exporter PNG" }));
    const modals = screen.getAllByTestId("export-preview-modal");
    expect(within(modals[0]).getByText("Observatoire U23 & Locaux QAT")).toBeInTheDocument();
    expect(within(modals[0]).getByText("qsl-analytics-2027.pages.dev")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exporter XI de la saison PNG" }));
    expect(screen.getByTestId("team-of-season-section")).toBeInTheDocument();
    expect(within(modals[1]).getByText("XI de la saison QSL")).toBeInTheDocument();
    expect(within(modals[1]).getByText("4-3-3")).toBeInTheDocument();
  });
});
