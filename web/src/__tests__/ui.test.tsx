import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toPng } from "html-to-image";
import { ClubProfileClient } from "@/components/ClubProfileClient";
import { ClubsGridClient } from "@/components/ClubsGridClient";
import { DashboardClient } from "@/components/DashboardClient";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { MatchStudioClient } from "@/components/MatchStudioClient";
import { MatchesClient } from "@/components/MatchesClient";
import { MethodologyClient } from "@/components/MethodologyClient";
import { SiteFooter } from "@/components/SiteFooter";
import { TacticalPitch } from "@/components/TacticalPitch";
import { SiteHeader } from "@/components/SiteHeader";
import { CompareClient } from "@/components/CompareClient";
import { PlayersClient } from "@/components/PlayersClient";
import { buildCompareDataset } from "@/lib/compare";
import type {
  ClubProfile,
  ClubsOutput,
  MatchCard,
  MatchesOutput,
  PlayersOutput,
  QfaQuotaRule,
  StandingsOutput,
} from "@/lib/types";

const mockReplace = vi.fn();
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  ),
  getFontEmbedCSS: vi.fn().mockResolvedValue("/* mock-css */"),
}));

const RULE_5_2: QfaQuotaRule = {
  season: "2026-2027",
  max_foreign: 5,
  max_talented: 2,
  label: "5 foreign + 2 talented",
};

const EMPTY_STANDINGS: StandingsOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  rounds_processed: 0,
  clubs_count: 0,
  matches_finished: 0,
  matches_with_xg: 0,
  standings: [],
};

const EMPTY_MATCHES: MatchesOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  matches_count: 0,
  matches: [],
};

// Isolated synthetic fixtures solely for automated edge-case unit tests.
const PARTIAL_XG_STANDINGS: StandingsOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  rounds_processed: 2,
  clubs_count: 2,
  matches_finished: 2,
  matches_with_xg: 1,
  standings: [
    {
      rank: 1,
      expected_rank: 1,
      rank_diff: 0,
      club_id: "test_alpha",
      name: { ar: "اختبار ألفا", en: "Test Alpha", fr: "Test Alpha" },
      short_name: null,
      played: 2,
      won: 2,
      drawn: 0,
      lost: 0,
      goals_for: 5,
      goals_against: 1,
      goal_difference: 4,
      points: 6,
      xg_matches_played: 1,
      xg_coverage_complete: false,
      xg_for: 1.5,
      xg_against: 0.8,
      xg_diff: 0.7,
      xpts: 1.88,
      points_minus_xpts: 1.12,
      attack_goals_minus_xg: 0.5,
      defense_goals_minus_xg: 0.2,
      form: ["W", "W"],
    },
    {
      rank: 2,
      expected_rank: null,
      rank_diff: null,
      club_id: "test_beta",
      name: { ar: "اختبار بيتا", en: "Test Beta", fr: "Test Beta" },
      short_name: null,
      played: 1,
      won: 0,
      drawn: 0,
      lost: 1,
      goals_for: 0,
      goals_against: 3,
      goal_difference: -3,
      points: 0,
      xg_matches_played: 0,
      xg_coverage_complete: false,
      xg_for: null,
      xg_against: null,
      xg_diff: null,
      xpts: null,
      points_minus_xpts: null,
      attack_goals_minus_xg: null,
      defense_goals_minus_xg: null,
      form: ["L"],
    },
  ],
};

const PARTIAL_ROUND_MATCHES: MatchesOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  matches_count: 3,
  matches: [
    {
      match_id: "tm_1",
      round_number: 1,
      kickoff_utc: "2026-09-10T17:00:00Z",
      status: "finished",
      stadium: { ar: "ملعب اختبار", en: "Test Stadium", fr: "Stade Test" },
      home_team: {
        id: "test_alpha",
        name: { ar: "اختبار ألفا", en: "Test Alpha", fr: "Test Alpha" },
        short_name: null,
      },
      away_team: {
        id: "test_beta",
        name: { ar: "اختبار بيتا", en: "Test Beta", fr: "Test Beta" },
        short_name: null,
      },
      score: { home: 2, away: 1, winner: "home" },
      xg: {
        available: true,
        home: 1.5,
        away: 0.8,
        diff_home: 0.7,
        goals_minus_xg_home: 0.5,
        goals_minus_xg_away: 0.2,
      },
      expected_outcome: {
        win_prob_home: 0.55,
        draw_prob: 0.23,
        win_prob_away: 0.22,
        xpts_home: 1.88,
        xpts_away: 0.89,
      },
      goals: [
        {
          minute: 45,
          extra_minute: 2,
          display_minute: "45+2'",
          interval: "31-45+",
          half: 1,
          team_id: "test_alpha",
          scorer_id: "p1",
          scorer_name: "Player A",
          assist_id: null,
          assist_name: null,
          is_own_goal: false,
          is_penalty: false,
        },
      ],
      qfa_quota_match: { available: false, home: null, away: null },
    },
    {
      match_id: "tm_2",
      round_number: 2,
      kickoff_utc: "2026-09-17T17:00:00Z",
      status: "finished",
      stadium: null,
      home_team: {
        id: "test_alpha",
        name: { ar: "اختبار ألفا", en: "Test Alpha", fr: "Test Alpha" },
        short_name: null,
      },
      away_team: {
        id: "test_beta",
        name: { ar: "اختبار بيتا", en: "Test Beta", fr: "Test Beta" },
        short_name: null,
      },
      score: { home: 3, away: 0, winner: "home" },
      xg: {
        available: false,
        home: null,
        away: null,
        diff_home: null,
        goals_minus_xg_home: null,
        goals_minus_xg_away: null,
      },
      expected_outcome: null,
      goals: [],
      qfa_quota_match: { available: false, home: null, away: null },
    },
    {
      match_id: "tm_3",
      round_number: 2,
      kickoff_utc: "2026-09-18T17:00:00Z",
      status: "scheduled",
      stadium: null,
      home_team: {
        id: "test_beta",
        name: { ar: "اختبار بيتا", en: "Test Beta", fr: "Test Beta" },
        short_name: null,
      },
      away_team: {
        id: "test_alpha",
        name: { ar: "اختبار ألفا", en: "Test Alpha", fr: "Test Alpha" },
        short_name: null,
      },
      score: { home: null, away: null, winner: null },
      xg: {
        available: false,
        home: null,
        away: null,
        diff_home: null,
        goals_minus_xg_home: null,
        goals_minus_xg_away: null,
      },
      expected_outcome: null,
      goals: [],
      qfa_quota_match: { available: false, home: null, away: null },
    },
  ],
};

const TEST_CLUB_PROFILE: ClubProfile = {
  club_id: "test_alpha",
  name: { ar: "اختبار ألفا", en: "Test Alpha", fr: "Test Alpha" },
  short_name: null,
  summary: {
    rank: 1,
    expected_rank: 1,
    played: 2,
    points: 6,
    xpts: 1.88,
    goals_for: 5,
    goals_against: 1,
    xg_for: 1.5,
    xg_against: 0.8,
    attack_goals_minus_xg: 0.5,
    defense_goals_minus_xg: 0.2,
  },
  goal_events_matches_available: 1,
  goal_intervals: [
    { interval: "0-15", goals_for: 1, goals_against: 0, net: 1 },
    { interval: "16-30", goals_for: 0, goals_against: 1, net: -1 },
    { interval: "31-45+", goals_for: 1, goals_against: 0, net: 1 },
    { interval: "46-60", goals_for: 0, goals_against: 0, net: 0 },
    { interval: "61-75", goals_for: 0, goals_against: 0, net: 0 },
    { interval: "76-90+", goals_for: 0, goals_against: 0, net: 0 },
  ],
  qfa_quota: {
    matches_with_lineups: 1,
    total_minutes: 300,
    total_goal_involvements: 4,
    by_category: {
      foreign: {
        unique_players: 2,
        appearances: 2,
        minutes_played: 150,
        minutes_share_pct: 50,
        goals: 2,
        assists: 0,
        goal_involvements: 2,
        goal_involvements_share_pct: 50,
      },
      talented: {
        unique_players: 1,
        appearances: 1,
        minutes_played: 60,
        minutes_share_pct: 20,
        goals: 0,
        assists: 1,
        goal_involvements: 1,
        goal_involvements_share_pct: 25,
      },
      local: {
        unique_players: 1,
        appearances: 1,
        minutes_played: 90,
        minutes_share_pct: 30,
        goals: 1,
        assists: 0,
        goal_involvements: 1,
        goal_involvements_share_pct: 25,
      },
    },
    quota_group_vs_local: {
      foreign_plus_talented: {
        unique_players: 3,
        appearances: 3,
        minutes_played: 210,
        minutes_share_pct: 70,
        goals: 2,
        assists: 1,
        goal_involvements: 3,
        goal_involvements_share_pct: 75,
      },
      local: {
        unique_players: 1,
        appearances: 1,
        minutes_played: 90,
        minutes_share_pct: 30,
        goals: 1,
        assists: 0,
        goal_involvements: 1,
        goal_involvements_share_pct: 25,
      },
    },
    quota_usage: {
      max_foreign_in_match: 2,
      max_talented_in_match: 1,
      foreign_cap: 5,
      talented_cap: 2,
    },
  },
};

function renderWithLang(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

beforeEach(() => {
  cleanup();
  window.localStorage.clear();
  mockReplace.mockClear();
  mockPush.mockClear();
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
  window.history.replaceState({}, "", "/");
});

describe("Dashboard edge cases", () => {
  it("renders honest empty state with N/A coverage when no round JSON exists", () => {
    renderWithLang(
      <DashboardClient
        standingsData={EMPTY_STANDINGS}
        matchesData={EMPTY_MATCHES}
      />,
    );

    expect(screen.getByText("No rounds published yet")).toBeInTheDocument();
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("handles null-xG match, partial xG coverage, and scheduled match in a partial round", () => {
    renderWithLang(
      <DashboardClient
        standingsData={PARTIAL_XG_STANDINGS}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );

    // Partial xG indicator for Test Alpha (1/2 matches covered).
    expect(screen.getByText("xG 1/2")).toBeInTheDocument();

    // Test Beta has 0 xG matches -> row must display N/A instead of 0.00.
    const table = screen.getByRole("table");
    const betaRow = within(table).getByText("Test Beta").closest("tr");
    expect(betaRow).not.toBeNull();
    expect(within(betaRow!).getAllByText("N/A").length).toBeGreaterThanOrEqual(4);

    // Sidebar defaults to the latest round (Round 2: 1 Finished + 1 Scheduled).
    expect(screen.getAllByText("Finished").length).toBe(1);
    expect(screen.getByText("Scheduled")).toBeInTheDocument();

    // Switching round filter to "all" shows all 3 matches (2 Finished + 1 Scheduled).
    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "all" } });
    expect(screen.getAllByText("Finished").length).toBe(2);
    expect(screen.getByText("Scheduled")).toBeInTheDocument();

    // Switching to Round 1 shows only the finished match.
    fireEvent.change(select, { target: { value: "1" } });
    expect(screen.getAllByText("Finished").length).toBe(1);
    expect(screen.queryByText("Scheduled")).not.toBeInTheDocument();
  });

  it("renders strictly 7 editorial nav links including Teams, Cups, and AR · EN · FR switcher in header", () => {
    renderWithLang(<SiteHeader clubs={[]} />);

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(7);
    expect(links[0]).toHaveTextContent("Standings");
    expect(links[1]).toHaveTextContent("Teams");
    expect(links[2]).toHaveTextContent("Matches");
    expect(links[3]).toHaveTextContent("Cups");
    expect(links[4]).toHaveTextContent("Players");
    expect(links[5]).toHaveTextContent("Compare");
    expect(links[6]).toHaveTextContent("Methodology");

    const langGroup = screen.getByRole("group", { name: "Select language" });
    expect(within(langGroup).getByRole("button", { name: "العربية" })).toHaveTextContent("AR");
    expect(within(langGroup).getByRole("button", { name: "English" })).toHaveTextContent("EN");
    expect(within(langGroup).getByRole("button", { name: "Français" })).toHaveTextContent("FR");
  });

  it("sorts standings table by xPTS and pushes N/A values to the bottom", () => {
    renderWithLang(
      <DashboardClient
        standingsData={PARTIAL_XG_STANDINGS}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );

    const xptsBtn = screen.getByRole("button", { name: "xPTS", pressed: false });
    fireEvent.click(xptsBtn);

    const rows = screen.getAllByRole("row").slice(1); // skip header row
    expect(within(rows[0]).getByText("Test Alpha")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Test Beta")).toBeInTheDocument();
  });
});

describe("ClubProfileClient edge cases", () => {
  it("renders all 6 intervals and QFA 5+2 breakdown", () => {
    renderWithLang(
      <ClubProfileClient
        club={TEST_CLUB_PROFILE}
        allClubs={[{ club_id: "test_alpha", name: TEST_CLUB_PROFILE.name }]}
        qfaRule={RULE_5_2}
        clubMatches={PARTIAL_ROUND_MATCHES.matches as MatchCard[]}
      />,
    );

    for (const interval of [
      "0-15",
      "16-30",
      "31-45+",
      "46-60",
      "61-75",
      "76-90+",
    ]) {
      expect(screen.getAllByText(interval).length).toBeGreaterThanOrEqual(1);
    }

    expect(screen.getByText("QFA 5+2 Quota")).toBeInTheDocument();
    expect(screen.getByText("Quota 5+2")).toBeInTheDocument();
    expect(screen.getAllByText("70.0%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("75.0%").length).toBeGreaterThanOrEqual(1);
    // Foreign row shows raw count without "/ 5" and includes nationality note.
    expect(screen.queryByText("2 / 5")).not.toBeInTheDocument();
    expect(screen.getAllByText("2").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByText(/sporting nationality/i)).toBeInTheDocument();
  });

  it("renders honest unavailable view when club slug is missing", () => {
    renderWithLang(
      <ClubProfileClient
        club={null}
        allClubs={[]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
      />,
    );

    expect(screen.getByText("Club unavailable")).toBeInTheDocument();
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(4);
  });

  it("renders N/A empty states when a club lacks goal events and lineups", () => {
    const bareClub: ClubProfile = {
      ...TEST_CLUB_PROFILE,
      goal_events_matches_available: 0,
      goal_intervals: TEST_CLUB_PROFILE.goal_intervals.map((b) => ({
        ...b,
        goals_for: 0,
        goals_against: 0,
        net: 0,
      })),
      qfa_quota: {
        ...TEST_CLUB_PROFILE.qfa_quota,
        matches_with_lineups: 0,
        total_minutes: 0,
        total_goal_involvements: 0,
      },
    };

    renderWithLang(
      <ClubProfileClient
        club={bareClub}
        allClubs={[{ club_id: "test_alpha", name: bareClub.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
      />,
    );

    expect(
      screen.getByText(/No goal timings available for this club/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No lineup data available for this club/i),
    ).toBeInTheDocument();
  });
});

describe("Trilingual switching & persistence", () => {
  it("switches to Arabic RTL and French LTR and persists choice to localStorage", () => {
    renderWithLang(
      <>
        <SiteHeader clubs={[]} />
        <MethodologyClient
          season="2026-2027"
          league="Qatar Stars League"
          qfaRule={RULE_5_2}
          matchesFinished={0}
          matchesWithXg={0}
        />
      </>,
    );

    // Default EN LTR
    expect(document.documentElement.dir).toBe("ltr");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Methodology",
    );

    // Switch to Arabic RTL
    fireEvent.click(screen.getByRole("button", { name: "العربية" }));
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ar");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "المنهجية",
    );

    // Switch to French LTR
    fireEvent.click(screen.getByRole("button", { name: "Français" }));
    expect(document.documentElement.lang).toBe("fr");
    expect(document.documentElement.dir).toBe("ltr");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("fr");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Méthodologie",
    );
  });
});

const STUDIO_FULL_MATCH: MatchCard = {
  match_id: "tm_studio_1",
  round_number: 1,
  kickoff_utc: "2026-09-10T17:00:00Z",
  status: "finished",
  stadium: {
    ar: "ملعب جاسم بن حمد",
    en: "Jassim Bin Hamad Stadium",
    fr: "Stade Jassim Bin Hamad",
  },
  home_team: {
    id: "al_sadd",
    name: { ar: "السد", en: "Al Sadd", fr: "Al-Sadd" },
    short_name: null,
  },
  away_team: {
    id: "al_duhail",
    name: { ar: "الدحيل", en: "Al Duhail", fr: "Al-Duhail" },
    short_name: null,
  },
  score: { home: 2, away: 1, winner: "home" },
  xg: {
    available: true,
    home: 1.85,
    away: 1.12,
    diff_home: 0.73,
    goals_minus_xg_home: 0.15,
    goals_minus_xg_away: -0.12,
  },
  expected_outcome: {
    win_prob_home: 0.56,
    draw_prob: 0.22,
    win_prob_away: 0.22,
    xpts_home: 1.9,
    xpts_away: 0.88,
  },
  stats: {
    shots_home: 14,
    shots_away: 9,
    shots_on_target_home: 6,
    shots_on_target_away: 3,
    possession_home: 57.4,
    possession_away: 42.6,
  },
  goals: [
    {
      minute: 23,
      extra_minute: null,
      display_minute: "23'",
      interval: "16-30",
      half: 1,
      team_id: "al_sadd",
      scorer_id: "p1",
      scorer_name: "Akram Afif",
      assist_id: null,
      assist_name: null,
      is_own_goal: false,
      is_penalty: false,
    },
    {
      minute: 45,
      extra_minute: 2,
      display_minute: "45+2'",
      interval: "31-45+",
      half: 1,
      team_id: "al_duhail",
      scorer_id: "p2",
      scorer_name: "Almoez Ali",
      assist_id: null,
      assist_name: null,
      is_own_goal: false,
      is_penalty: true,
    },
    {
      minute: 78,
      extra_minute: null,
      display_minute: "78'",
      interval: "76-90+",
      half: 2,
      team_id: "al_sadd",
      scorer_id: "p3",
      scorer_name: "Rafa Mujica",
      assist_id: null,
      assist_name: null,
      is_own_goal: false,
      is_penalty: false,
    },
  ],
  qfa_quota_match: { available: false, home: null, away: null },
};

describe("MatchStudioClient", () => {
  beforeEach(() => {
    vi.mocked(toPng).mockClear();
  });

  it("renders scores, xG, shots, possession, goal timeline, Poisson probabilities, and clickable club links in default web view", () => {
    renderWithLang(
      <MatchStudioClient match={STUDIO_FULL_MATCH} allMatches={[]} />,
    );

    const heading = screen.getByRole("heading", { level: 1 });
    expect(
      within(heading).getByRole("link", { name: "Al Sadd" }).getAttribute("href")?.replace(/\/$/, ""),
    ).toBe("/club/al_sadd");
    expect(
      within(heading).getByRole("link", { name: "Al Duhail" }).getAttribute("href")?.replace(/\/$/, ""),
    ).toBe("/club/al_duhail");
    expect(screen.getAllByText("Al Sadd").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Al Duhail").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("1.85").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("1.12").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("57.4%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("42.6%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("56.0%")).toBeInTheDocument();
    expect(screen.getByText("Akram Afif")).toBeInTheDocument();
    expect(screen.getByText("Almoez Ali")).toBeInTheDocument();
    expect(screen.getByText("Rafa Mujica")).toBeInTheDocument();
    expect(screen.getByText("45+2'")).toBeInTheDocument();
    // Tactical pitch is directly visible in read view without needing to click Export PNG
    expect(screen.getByText("Lineups")).toBeInTheDocument();
    // Export PNG tab exists but giant 1080x1350 studio canvas is hidden by default
    expect(screen.queryByRole("button", { name: "Download PNG" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Export PNG" })).toBeInTheDocument();
  });

  it("opens PNG Export studio, switches between Social (1080x1350) and Broadcast TV (1920x1080), and exports PNG in EN, AR, and FR", async () => {
    renderWithLang(
      <>
        <SiteHeader clubs={[]} firstMatchId={STUDIO_FULL_MATCH.match_id} />
        <MatchStudioClient match={STUDIO_FULL_MATCH} allMatches={[]} />
      </>,
    );

    // Open PNG Export studio
    fireEvent.click(screen.getByRole("tab", { name: "Export PNG" }));
    expect(screen.getAllByText("1080×1350").length).toBeGreaterThanOrEqual(1);

    // Export Social in EN
    fireEvent.click(screen.getByRole("button", { name: "Download PNG" }));
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(toPng).mock.calls[0][1]).toMatchObject({
      width: 1080,
      height: 1350,
      canvasWidth: 1080,
      canvasHeight: 1350,
    });
    expect(screen.getByTestId("export-verification-banner")).toBeInTheDocument();

    // Switch to Broadcast TV and export in AR (RTL)
    fireEvent.click(screen.getByRole("radio", { name: /Broadcast TV/i }));
    fireEvent.click(screen.getByRole("button", { name: "العربية" }));
    expect(document.documentElement.dir).toBe("rtl");

    fireEvent.click(screen.getByRole("button", { name: "تحميل PNG" }));
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(2);
    });
    expect(vi.mocked(toPng).mock.calls[1][1]).toMatchObject({
      width: 1920,
      height: 1080,
      canvasWidth: 1920,
      canvasHeight: 1080,
    });

    // Switch to FR (LTR) and export
    fireEvent.click(screen.getByRole("button", { name: "Français" }));
    expect(document.documentElement.dir).toBe("ltr");
    fireEvent.click(screen.getByRole("button", { name: "Télécharger PNG" }));
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(3);
    });
  });

  it("displays N/A cleanly when xG, shots, and possession are missing", () => {
    const noXgMatch = PARTIAL_ROUND_MATCHES.matches[1];
    renderWithLang(
      <MatchStudioClient match={noXgMatch} allMatches={[]} />,
    );

    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(6);
  });

  it("renders honest unavailable slate when match is null", () => {
    renderWithLang(<MatchStudioClient match={null} allMatches={[]} />);

    expect(screen.getAllByText("Match unavailable").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(1);
  });
});

describe("SiteHeader (7 single-line links) & Dashboard match links", () => {
  it("renders strictly 7 navigation links with no menu burger button", () => {
    renderWithLang(<SiteHeader clubs={[]} />);
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const links = within(nav).getAllByRole("link");
    const normalize = (href: string | null) =>
      href && href.length > 1 && href.endsWith("/") ? href.slice(0, -1) : href;
    expect(links.map((l) => normalize(l.getAttribute("href")))).toEqual([
      "/",
      "/clubs",
      "/matches",
      "/cups",
      "/players",
      "/compare",
      "/methodology",
    ]);
    expect(screen.queryByRole("button", { name: /menu/i })).not.toBeInTheDocument();
  });

  it("renders compact top-of-page latest round banner linking to /matches/", () => {
    renderWithLang(
      <DashboardClient
        standingsData={PARTIAL_XG_STANDINGS}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );
    const viewAll = screen.getByRole("link", { name: /View all matches/i });
    expect(viewAll.getAttribute("href")?.replace(/\/$/, "")).toBe("/matches");
    expect(viewAll).toHaveTextContent("Latest round (R2)");
  });

  it("keeps every dashboard sidebar match linking to /match/<id>/", () => {
    renderWithLang(
      <DashboardClient
        standingsData={PARTIAL_XG_STANDINGS}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );
    const asides = screen.getAllByRole("complementary");
    const aside = asides[asides.length - 1];
    const items = within(aside).getAllByRole("listitem");
    expect(items.length).toBeGreaterThanOrEqual(1);
    const matchIds = new Set(PARTIAL_ROUND_MATCHES.matches.map((m) => m.match_id));
    items.forEach((item) => {
      const links = within(item).getAllByRole("link");
      expect(
        links.some((l) => {
          const href = (l.getAttribute("href") ?? "").replace(/\/$/, "");
          const id = href.replace(/^\/match\//, "");
          return href.startsWith("/match/") && matchIds.has(id);
        }),
      ).toBe(true);
    });
  });
});

describe("PlayersClient & CompareClient", () => {
  const samplePlayers: PlayersOutput = {
    season: "2026-2027",
    league: "Qatar Stars League",
    generated_at: "2026-12-22T12:00:00Z",
    players_count: 2,
    players: [
      {
        player_id: "pl1",
        name: "Khalid Test",
        club_id: "test_alpha",
        club_name: { ar: "ألفا", en: "Test Alpha", fr: "Test Alpha" },
        category: "local",
        matches_played: 5,
        starts: 5,
        sub_appearances: 0,
        minutes_played: 450,
        goals: 3,
        assists: 2,
        goal_involvements: 5,
        goals_per_90: 0.6,
        assists_per_90: 0.4,
        gi_per_90: 1.0,
        sub_goals: 0,
        sub_assists: 0,
        sub_goal_involvements: 0,
      },
      {
        player_id: "pl2",
        name: "Young Sub",
        club_id: "test_beta",
        club_name: { ar: "بيتا", en: "Test Beta", fr: "Test Beta" },
        category: "talented",
        matches_played: 4,
        starts: 1,
        sub_appearances: 3,
        minutes_played: 200,
        goals: 2,
        assists: 1,
        goal_involvements: 3,
        goals_per_90: 0.9,
        assists_per_90: 0.45,
        gi_per_90: 1.35,
        sub_goals: 2,
        sub_assists: 1,
        sub_goal_involvements: 3,
      },
    ],
  };

  it("renders QAT and U21 badges and filters categories on PlayersClient", () => {
    renderWithLang(
      <PlayersClient
        players={samplePlayers.players}
        clubs={[
          { club_id: "test_alpha", name: { ar: "ألفا", en: "Test Alpha", fr: "Test Alpha" } },
          { club_id: "test_beta", name: { ar: "بيتا", en: "Test Beta", fr: "Test Beta" } },
        ]}
      />,
    );

    expect(screen.getAllByText("QAT").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("U21").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Top Super-Subs")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Talented U21" }));
    expect(screen.getByRole("status")).toHaveTextContent(/^1\s+player$/);
  });

  it("renders CompareClient with partial-round notice, N/A for missing xPTS, and exports PNG", async () => {
    vi.mocked(toPng).mockClear();
    const clubsOutput: ClubsOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-22T12:00:00Z",
      qfa_quota_rule: RULE_5_2,
      clubs_count: 2,
      clubs: [
        {
          club_id: "test_alpha",
          name: { ar: "ألفا", en: "Test Alpha", fr: "Test Alpha" },
          short_name: null,
          summary: {
            rank: 1,
            expected_rank: null,
            played: 2,
            points: 6,
            xpts: null,
            goals_for: 5,
            goals_against: 1,
            xg_for: null,
            xg_against: null,
            attack_goals_minus_xg: null,
            defense_goals_minus_xg: null,
          },
          goal_events_matches_available: 0,
          goal_intervals: [],
          qfa_quota: {
            matches_with_lineups: 0,
            total_minutes: 0,
            total_goal_involvements: 0,
            by_category: {
              foreign: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
              talented: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
              local: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
            },
            quota_group_vs_local: {
              foreign_plus_talented: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
              local: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
            },
            quota_usage: { max_foreign_in_match: null, max_talented_in_match: null, foreign_cap: 5, talented_cap: 2 },
          },
        },
        {
          club_id: "test_beta",
          name: { ar: "بيتا", en: "Test Beta", fr: "Test Beta" },
          short_name: null,
          summary: {
            rank: 2,
            expected_rank: null,
            played: 1,
            points: 3,
            xpts: null,
            goals_for: 2,
            goals_against: 1,
            xg_for: null,
            xg_against: null,
            attack_goals_minus_xg: null,
            defense_goals_minus_xg: null,
          },
          goal_events_matches_available: 0,
          goal_intervals: [],
          qfa_quota: {
            matches_with_lineups: 0,
            total_minutes: 0,
            total_goal_involvements: 0,
            by_category: {
              foreign: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
              talented: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
              local: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
            },
            quota_group_vs_local: {
              foreign_plus_talented: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
              local: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
            },
            quota_usage: { max_foreign_in_match: null, max_talented_in_match: null, foreign_cap: 5, talented_cap: 2 },
          },
        },
      ],
    };
    const partialStandings: StandingsOutput = {
      ...PARTIAL_XG_STANDINGS,
      standings: PARTIAL_XG_STANDINGS.standings.map((row, idx) => ({
        ...row,
        played: idx === 0 ? 2 : 1,
        xpts: null,
        expected_rank: null,
        points_minus_xpts: null,
      })),
    };
    const dataset = buildCompareDataset(partialStandings, clubsOutput, samplePlayers);

    renderWithLang(<CompareClient dataset={dataset} />);
    expect(screen.getByRole("note")).toHaveTextContent(/Matches played/i);
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(4);

    fireEvent.click(
      screen.getByRole("button", { name: "Download comparison PNG" }),
    );
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(toPng).mock.calls[0][1]).toMatchObject({
      width: 1080,
      height: 1350,
    });
  });
});

describe("Audit fixes verification", () => {
  it("hides all 5 xG columns when matches_with_xg === 0 and shows pending notice", () => {
    const noXgStandings: StandingsOutput = {
      ...PARTIAL_XG_STANDINGS,
      matches_with_xg: 0,
      standings: PARTIAL_XG_STANDINGS.standings.map((r) => ({
        ...r,
        expected_rank: null,
        rank_diff: null,
        xg_matches_played: 0,
        xg_coverage_complete: false,
        xg_for: null,
        xg_against: null,
        xg_diff: null,
        xpts: null,
        points_minus_xpts: null,
        attack_goals_minus_xg: null,
        defense_goals_minus_xg: null,
      })),
    };

    renderWithLang(
      <DashboardClient
        standingsData={noXgStandings}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );

    expect(screen.getByRole("note")).toHaveTextContent(
      /xG columns appear once match data arrives/i,
    );
    const table = screen.getByRole("table");
    expect(within(table).queryByText("xRk")).not.toBeInTheDocument();
    expect(within(table).queryByText("xPTS")).not.toBeInTheDocument();
    expect(within(table).queryByText("Pts − xPTS")).not.toBeInTheDocument();
    expect(within(table).queryByText("G − xG")).not.toBeInTheDocument();
    expect(within(table).queryByText("GA − xGA")).not.toBeInTheDocument();
    expect(within(table).getByText("Form")).toBeInTheDocument();
  });

  it("localizes form pips and scores without wrapping home–away in dir=ltr", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    renderWithLang(
      <DashboardClient
        standingsData={PARTIAL_XG_STANDINGS}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );

    // Arabic form pips for W/W and L -> ف and خ
    const table = screen.getByRole("table");
    expect(within(table).getAllByText("ف").length).toBeGreaterThanOrEqual(2);
    expect(within(table).getByText("خ")).toBeInTheDocument();

    // Arabic pending/missing value uses غير متاح
    expect(screen.getAllByText("غير متاح").length).toBeGreaterThanOrEqual(1);

    // Score pair separator in sidebar follows RTL flex without dir=ltr wrapper
    const aside = screen.getAllByRole("complementary").at(-1)!;
    const scoreSep = within(aside).getAllByText("–")[0];
    expect(scoreSep.parentElement?.getAttribute("dir")).toBeNull();
  });

  it("renders French translations cleanly without anglicisms and uses singular entry", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const singleAppPlayers: PlayersOutput["players"] = [
      {
        player_id: "pl_sub_1",
        name: "Sub One",
        club_id: "test_alpha",
        club_name: { ar: "ألفا", en: "Test Alpha", fr: "Test Alpha" },
        category: "local",
        matches_played: 3,
        starts: 2,
        sub_appearances: 1,
        minutes_played: 210,
        goals: 1,
        assists: 0,
        goal_involvements: 1,
        goals_per_90: 0.43,
        assists_per_90: 0,
        gi_per_90: 0.43,
        sub_goals: 1,
        sub_assists: 0,
        sub_goal_involvements: 1,
      },
    ];

    renderWithLang(
      <>
        <SiteHeader clubs={[]} />
        <PlayersClient
          players={singleAppPlayers}
          clubs={[
            {
              club_id: "test_alpha",
              name: { ar: "ألفا", en: "Test Alpha", fr: "Test Alpha" },
            },
          ]}
        />
      </>,
    );

    expect(screen.getByText("Meilleurs remplaçants")).toBeInTheDocument();
    expect(screen.getByText("Classement global de la ligue")).toBeInTheDocument();
    const superSubAside = screen.getByRole("complementary");
    expect(superSubAside.textContent).toMatch(/1\s+entrée(?!s)/);
    expect(screen.queryByText("Top Super-Subs")).not.toBeInTheDocument();
    expect(screen.queryByText("Match Card")).not.toBeInTheDocument();
  });

  it("renders Bench Impact, Game State, QFA cap notes, and non-truncated scorer name on ClubProfileClient", () => {
    const richClub: ClubProfile = {
      ...TEST_CLUB_PROFILE,
      bench_impact: {
        bench_appearances: 1,
        bench_goals: 1,
        bench_assists: 0,
        bench_goal_involvements: 1,
      },
      game_state: {
        matches_scored_first: 2,
        points_after_scoring_first: 6,
        matches_conceded_first: 0,
        points_after_conceding_first: 0,
      },
    };
    const longScorerMatch: MatchCard = {
      ...PARTIAL_ROUND_MATCHES.matches[0],
      goals: [
        {
          ...PARTIAL_ROUND_MATCHES.matches[0].goals[0],
          scorer_name: "Boubakary Soumaré",
        },
      ],
    };

    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <ClubProfileClient
        club={richClub}
        allClubs={[{ club_id: "test_alpha", name: richClub.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[longScorerMatch]}
      />,
    );

    expect(screen.getByText("Impact du banc")).toBeInTheDocument();
    expect(screen.getByText("Gestion de match")).toBeInTheDocument();
    expect(
      screen.getByText("Plafond QFA : 5 simultanément sur le terrain"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Matchs").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("B+P").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Boubakary Soumaré")).toBeInTheDocument();
    // 0 matches conceded first -> N/A for pts/match instead of 0.00
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Fiche match")).toBeInTheDocument();
  });

  it("avoids URL race condition on rapid consecutive Club A and Club B updates in CompareClient", () => {
    const mkClub = (id: string, rank: number): ClubProfile => ({
      ...TEST_CLUB_PROFILE,
      club_id: id,
      name: { ar: id, en: id, fr: id },
      summary: { ...TEST_CLUB_PROFILE.summary, rank },
    });
    const clubsOutput: ClubsOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-22T12:00:00Z",
      qfa_quota_rule: RULE_5_2,
      clubs_count: 3,
      clubs: [mkClub("club-a", 1), mkClub("club-b", 2), mkClub("club-c", 3)],
    };
    const standings: StandingsOutput = {
      ...PARTIAL_XG_STANDINGS,
      clubs_count: 3,
      standings: [
        { ...PARTIAL_XG_STANDINGS.standings[0], club_id: "club-a", rank: 1, name: { ar: "club-a", en: "club-a", fr: "club-a" } },
        { ...PARTIAL_XG_STANDINGS.standings[1], club_id: "club-b", rank: 2, name: { ar: "club-b", en: "club-b", fr: "club-b" } },
        { ...PARTIAL_XG_STANDINGS.standings[1], club_id: "club-c", rank: 3, name: { ar: "club-c", en: "club-c", fr: "club-c" } },
      ],
    };
    const players: PlayersOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-22T12:00:00Z",
      players_count: 0,
      players: [],
    };
    const dataset = buildCompareDataset(standings, clubsOutput, players);

    renderWithLang(<CompareClient dataset={dataset} />);
    const selectA = screen.getByRole("combobox", { name: "Club A" });
    const selectB = screen.getByRole("combobox", { name: "Club B" });

    // Rapidly change Club A to club-c, then Club B to club-a before searchParams updates.
    fireEvent.change(selectA, { target: { value: "club-c" } });
    fireEvent.change(selectB, { target: { value: "club-a" } });

    expect(mockReplace).toHaveBeenCalledTimes(2);
    expect(mockReplace.mock.calls[1][0]).toContain("a=club-c");
    expect(mockReplace.mock.calls[1][0]).toContain("b=club-a");
  });

  it("places the expected points conversion note directly above xPTS_home inside the formula box", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <MethodologyClient
        season="2026-2027"
        league="Qatar Stars League"
        qfaRule={RULE_5_2}
        matchesFinished={10}
        matchesWithXg={0}
      />,
    );

    const note = screen.getByText(
      "Conversion en points attendus : 3 pour une victoire, 1 pour un nul.",
    );
    const xptsLine = screen.getByText(/xPTS_home = 3/);
    expect(note.compareDocumentPosition(xptsLine)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(note.parentElement).toContainElement(xptsLine);
  });

  it("renders TacticalPitch with 22 players, top-rated highlight, 10-starter edge case, and unavailable state", () => {
    const mkStarter = (id: string, line: number, side: number, rating: number, cat: "local" | "talented" | "foreign") => ({
      player_id: id,
      name: `Player ${id}`,
      category: cat,
      jersey_number: Number(id.replace(/\D/g, "")) || 0,
      position_line: line,
      field_side: side,
      rating,
      goals: 0,
      assists: 0,
      minutes_played: 90,
    });
    const homeStarters = [
      mkStarter("h1", 1, 50, 6.5, "local"),
      mkStarter("h2", 2, 0, 6.8, "local"),
      mkStarter("h3", 2, 33, 6.7, "foreign"),
      mkStarter("h4", 2, 66, 6.9, "talented"),
      mkStarter("h5", 2, 100, 6.6, "local"),
      mkStarter("h6", 3, 25, 7.1, "foreign"),
      mkStarter("h7", 3, 75, 7.0, "local"),
      mkStarter("h8", 4, 0, 7.2, "foreign"),
      mkStarter("h9", 4, 50, 8.5, "foreign"),
      mkStarter("h10", 4, 100, 7.3, "talented"),
      mkStarter("h11", 5, 50, 7.4, "foreign"),
    ];
    const awayStarters = homeStarters.slice(0, 10).map((p, i) => ({
      ...p,
      player_id: `a${i + 1}`,
      rating: 6.4,
    }));

    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const { rerender } = renderWithLang(
      <TacticalPitch
        homeTeam={STUDIO_FULL_MATCH.home_team}
        awayTeam={STUDIO_FULL_MATCH.away_team}
        locale="fr"
        lineups={{
          available: true,
          home: { formation: "4-2-3-1", starters: homeStarters },
          away: { formation: "4-5-1", starters: awayStarters },
          best_rating_player_ids: ["h9"],
        }}
      />,
    );

    expect(screen.getByTestId("pitch-player-h9").innerHTML).toContain("#8A1538");
    expect(screen.getByText("Local QAT")).toBeInTheDocument();
    expect(screen.getByText("Espoirs U21")).toBeInTheDocument();
    expect(screen.getByText("Étranger")).toBeInTheDocument();
    expect(screen.getByText("Meilleure note")).toBeInTheDocument();
    expect(
      screen.getByText(/10 titulaires renseignés pour/i),
    ).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <TacticalPitch
          homeTeam={STUDIO_FULL_MATCH.home_team}
          awayTeam={STUDIO_FULL_MATCH.away_team}
          locale="fr"
          lineups={{
            available: false,
            home: null,
            away: null,
            best_rating_player_ids: [],
          }}
        />
      </LanguageProvider>,
    );
    expect(screen.getByText("Compositions indisponibles.")).toBeInTheDocument();
  });

  it("renders single-line editorial footer in EN, FR, and AR", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(<SiteFooter />);
    expect(
      screen.getByText("QSL Analytics · Saison 2026-2027 · Doha Bank Stars League"),
    ).toBeInTheDocument();
  });

  it("supports exporting Lineup preset (1080x1350) and shows enriched match stats", async () => {
    const richMatch: MatchCard = {
      ...STUDIO_FULL_MATCH,
      stats: {
        ...STUDIO_FULL_MATCH.stats!,
        big_chances_home: 4,
        big_chances_away: 1,
        shots_inside_box_home: 10,
        shots_inside_box_away: 5,
        passes_final_third_home: 62,
        passes_final_third_away: 31,
      },
      lineups: {
        available: true,
        home: { formation: "4-2-3-1", starters: [] },
        away: { formation: "4-4-2", starters: [] },
        best_rating_player_ids: [],
      },
    };
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(<MatchStudioClient match={richMatch} allMatches={[]} />);

    expect(screen.getAllByText("Grosses occasions").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Tirs dans la surface").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Passes dernier tiers").length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("tab", { name: "Exporter PNG" }));
    fireEvent.click(screen.getByRole("radio", { name: /Compo/i }));
    fireEvent.click(screen.getByRole("button", { name: "Télécharger PNG" }));
    await waitFor(() => {
      expect(vi.mocked(toPng)).toHaveBeenCalled();
    });
  });

  it("renders MatchesClient with round selector, club filter, and full clickable match cards", () => {
    renderWithLang(
      <MatchesClient
        matches={PARTIAL_ROUND_MATCHES.matches}
        clubs={[
          { club_id: "test_alpha", name: { ar: "اختبار ألفا", en: "Test Alpha", fr: "Test Alpha" } },
          { club_id: "test_beta", name: { ar: "اختبار بيتا", en: "Test Beta", fr: "Test Beta" } },
        ]}
      />,
    );

    // Defaults to latest round (Round 2 -> 2 matches)
    expect(screen.getByRole("status")).toHaveTextContent(/^2\s+matches$/);
    const cardLinks = screen.getAllByRole("link");
    expect(cardLinks.every((l) => l.getAttribute("href")?.startsWith("/match/"))).toBe(true);

    // Switch to Round 1 -> 1 match
    fireEvent.change(screen.getByLabelText("Round"), { target: { value: "1" } });
    expect(screen.getByRole("status")).toHaveTextContent(/^1\s+match$/);
  });

  it("filters players by search input and shows Espoirs U21 in French", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <PlayersClient
        players={[
          {
            player_id: "p_a",
            name: "Álex Collado",
            club_id: "test_alpha",
            club_name: { ar: "أ", en: "Test Alpha", fr: "Test Alpha" },
            category: "talented",
            matches_played: 5,
            starts: 5,
            sub_appearances: 0,
            minutes_played: 450,
            goals: 2,
            assists: 1,
            goal_involvements: 3,
            goals_per_90: 0.4,
            assists_per_90: 0.2,
            gi_per_90: 0.6,
            sub_goals: 0,
            sub_assists: 0,
            sub_goal_involvements: 0,
          },
          {
            player_id: "p_b",
            name: "Karim Test",
            club_id: "test_alpha",
            club_name: { ar: "أ", en: "Test Alpha", fr: "Test Alpha" },
            category: "local",
            matches_played: 5,
            starts: 5,
            sub_appearances: 0,
            minutes_played: 450,
            goals: 1,
            assists: 0,
            goal_involvements: 1,
            goals_per_90: 0.2,
            assists_per_90: 0,
            gi_per_90: 0.2,
            sub_goals: 0,
            sub_assists: 0,
            sub_goal_involvements: 0,
          },
        ]}
        clubs={[{ club_id: "test_alpha", name: { ar: "أ", en: "Test Alpha", fr: "Test Alpha" } }]}
      />,
    );

    expect(screen.getByRole("radio", { name: "Espoirs U21" })).toBeInTheDocument();
    const searchInput = screen.getByRole("searchbox");
    fireEvent.change(searchInput, { target: { value: "alex" } });
    expect(screen.getByRole("status")).toHaveTextContent(/^1\s+joueur$/);
    expect(screen.getByText("Álex Collado")).toBeInTheDocument();
    expect(screen.queryByText("Karim Test")).not.toBeInTheDocument();
  });

  it("distinguishes peak foreign starters (<= 5 / 5) from total used without / 5 on ClubProfileClient", () => {
    const clubWithStarters: ClubProfile = {
      ...TEST_CLUB_PROFILE,
      qfa_quota: {
        ...TEST_CLUB_PROFILE.qfa_quota,
        quota_usage: {
          max_foreign_in_match: 9,
          max_talented_in_match: 2,
          max_foreign_starters_in_match: 5,
          max_talented_starters_in_match: 1,
          foreign_cap: 5,
          talented_cap: 2,
        },
      },
    };
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <ClubProfileClient
        club={clubWithStarters}
        allClubs={[{ club_id: "test_alpha", name: clubWithStarters.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
      />,
    );

    expect(screen.getByText("Pic de titulaires étrangers")).toBeInTheDocument();
    expect(screen.queryByText("5 / 5")).not.toBeInTheDocument();
    expect(screen.getAllByText("5").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(
      screen.getByText(/nationalité sportive : les résidents QFA/),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Total utilisés sur un match (entrants inclus)").length,
    ).toBe(2);
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.queryByText("9 / 5")).not.toBeInTheDocument();
  });

  it("renders French BC − xGA, Données au without colon, and 4 xG model weights on MethodologyClient", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <MethodologyClient
        season="2026-2027"
        league="Qatar Stars League"
        qfaRule={RULE_5_2}
        matchesFinished={72}
        matchesWithXg={72}
        generatedAt="2026-12-22T20:00:00Z"
      />,
    );

    expect(screen.getByText(/BC − xGA/)).toBeInTheDocument();
    expect(screen.queryByText(/GA − xGA/)).not.toBeInTheDocument();
    expect(screen.getByText("Données au")).toBeInTheDocument();
    expect(screen.queryByText("Données au :")).not.toBeInTheDocument();
    expect(
      screen.getByText(/0\.76.*0\.36.*0\.09.*0\.03/),
    ).toBeInTheDocument();
  });

  it("renders club Squad section with rating, key passes, and tackles", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <ClubProfileClient
        club={TEST_CLUB_PROFILE}
        allClubs={[{ club_id: "test_alpha", name: TEST_CLUB_PROFILE.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
        clubPlayers={[
          {
            player_id: "sq1",
            name: "Midfielder QAT",
            club_id: "test_alpha",
            club_name: TEST_CLUB_PROFILE.name,
            category: "local",
            matches_played: 6,
            starts: 6,
            sub_appearances: 0,
            minutes_played: 540,
            goals: 1,
            assists: 2,
            goal_involvements: 3,
            goals_per_90: 0.17,
            assists_per_90: 0.33,
            gi_per_90: 0.5,
            sub_goals: 0,
            sub_assists: 0,
            sub_goal_involvements: 0,
            avg_rating: 7.45,
            key_passes_per_90: 2.1,
            tackles_per_90: 1.8,
          },
        ]}
      />,
    );

    expect(screen.getByText("Effectif")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Midfielder QAT" }).getAttribute("href")).toMatch(
      /^\/player\/sq1\/?$/,
    );
    expect(screen.getByText("7.45")).toBeInTheDocument();
    expect(screen.getByText("2.10")).toBeInTheDocument();
    expect(screen.getByText("1.80")).toBeInTheDocument();
  });

  it("removes / 5 on foreign quota row, adds nationality note, and shows CSC note only when own_goals_for > 0", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const { rerender } = renderWithLang(
      <ClubProfileClient
        club={{ ...TEST_CLUB_PROFILE, own_goals_for: 2 }}
        allClubs={[{ club_id: "test_alpha", name: TEST_CLUB_PROFILE.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
      />,
    );

    expect(screen.getByText(/Dont 2 CSC adverses/)).toBeInTheDocument();
    expect(
      screen.getByText(/nationalité sportive : les résidents QFA/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\/ 5/)).not.toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <ClubProfileClient
          club={{ ...TEST_CLUB_PROFILE, own_goals_for: 0 }}
          allClubs={[{ club_id: "test_alpha", name: TEST_CLUB_PROFILE.name }]}
          qfaRule={RULE_5_2}
          clubMatches={[]}
        />
      </LanguageProvider>,
    );
    expect(screen.queryByText(/CSC adverse/)).not.toBeInTheDocument();
  });

  it("uses singular '1 joueur' on /players and renders clickable player links", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <PlayersClient
        clubs={[{ club_id: "al-sadd", name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" } }]}
        players={[
          {
            player_id: "p10",
            name: "Single Player",
            club_id: "al-sadd",
            club_name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
            category: "local",
            matches_played: 5,
            starts: 5,
            sub_appearances: 0,
            minutes_played: 450,
            goals: 3,
            assists: 1,
            goal_involvements: 4,
            goals_per_90: 0.6,
            assists_per_90: 0.2,
            gi_per_90: 0.8,
            sub_goals: 0,
            sub_assists: 0,
            sub_goal_involvements: 0,
          },
        ]}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("1 joueur");
    expect(screen.getByRole("link", { name: "Single Player" }).getAttribute("href")).toMatch(
      /^\/player\/p10\/?$/,
    );
  });

  it("renders local /logos/<club_id>.png crests across Dashboard, TacticalPitch, PlayersTable, and ClubProfileClient enrichments", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const { container } = renderWithLang(
      <DashboardClient
        standingsData={PARTIAL_XG_STANDINGS}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs.some((img) => img.getAttribute("src") === "/logos/test_alpha.png")).toBe(true);
    expect(imgs.some((img) => img.getAttribute("src") === "/logos/test_beta.png")).toBe(true);

    cleanup();
    const enrichedClub: ClubProfile = {
      ...TEST_CLUB_PROFILE,
      match_trend: [
        {
          round_number: 1,
          match_id: "tm_1",
          opponent_id: "test_beta",
          opponent_short_name: { ar: "بيتا", en: "BET", fr: "BET" },
          is_home: true,
          goals_for: 2,
          goals_against: 1,
          xg_for: 1.85,
          xg_against: 0.72,
          points: 3,
        },
        {
          round_number: 2,
          match_id: "tm_2",
          opponent_id: "test_beta",
          opponent_short_name: { ar: "بيتا", en: "BET", fr: "BET" },
          is_home: false,
          goals_for: 1,
          goals_against: 0,
          xg_for: 1.4,
          xg_against: 0.9,
          points: 3,
        },
      ],
      home_away_split: {
        home: {
          played: 1,
          won: 1,
          drawn: 0,
          lost: 0,
          points: 3,
          ppg: 3.0,
          goals_for: 2,
          goals_against: 1,
          xg_for: 1.85,
          xg_against: 0.72,
          clean_sheets: 0,
        },
        away: {
          played: 1,
          won: 1,
          drawn: 0,
          lost: 0,
          points: 3,
          ppg: 3.0,
          goals_for: 1,
          goals_against: 0,
          xg_for: 1.4,
          xg_against: 0.9,
          clean_sheets: 1,
        },
      },
      tactical_summary: {
        clean_sheets: 1,
        big_chances_per_match: 3.5,
        passes_final_third_per_match: 68.4,
      },
    };
    renderWithLang(
      <ClubProfileClient
        club={enrichedClub}
        allClubs={[{ club_id: "test_alpha", name: enrichedClub.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
      />,
    );
    expect(screen.getByText("Évolution xG vs xGA par journée")).toBeInTheDocument();
    expect(screen.getByText("Domicile vs Extérieur")).toBeInTheDocument();
    expect(screen.getAllByText("Clean Sheets").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("3.50")).toBeInTheDocument();
    expect(screen.getByText("68.4")).toBeInTheDocument();
  });

  it("renders ClubsGridClient with clickable club cards, sorting by xPTS and G - xG, and Arabic abbreviations", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    const standings = [
      {
        ...PARTIAL_XG_STANDINGS.standings[0],
        club_id: "al-gharafa",
        rank: 1,
        expected_rank: 2,
        xpts: 14.5,
        attack_goals_minus_xg: -0.4,
        name: { ar: "الغرافة", en: "Al-Gharafa", fr: "Al-Gharafa" },
        short_name: { ar: "غرافة", en: "GHA", fr: "GHA" },
      },
      {
        ...PARTIAL_XG_STANDINGS.standings[1],
        club_id: "al-shahaniya",
        rank: 2,
        expected_rank: 1,
        xpts: 18.2,
        attack_goals_minus_xg: 2.1,
        name: { ar: "الشحانية", en: "Al-Shahaniya", fr: "Al-Shahaniya" },
        short_name: { ar: "شحانية", en: "SHH", fr: "SHH" },
      },
    ];
    const profiles: ClubProfile[] = [
      {
        ...TEST_CLUB_PROFILE,
        club_id: "al-gharafa",
        name: standings[0].name,
        short_name: standings[0].short_name,
        tactical_summary: {
          clean_sheets: 4,
          big_chances_per_match: 2.75,
          passes_final_third_per_match: 72.3,
        },
      },
      {
        ...TEST_CLUB_PROFILE,
        club_id: "al-shahaniya",
        name: standings[1].name,
        short_name: standings[1].short_name,
        tactical_summary: {
          clean_sheets: 2,
          big_chances_per_match: 1.9,
          passes_final_third_per_match: 54.1,
        },
      },
    ];

    renderWithLang(<ClubsGridClient standings={standings} clubs={profiles} />);

    // Default rank order: Al-Gharafa first, Arabic abbr غرافة & شحانية visible
    expect(screen.getByText("غرافة")).toBeInTheDocument();
    expect(screen.getByText("شحانية")).toBeInTheDocument();
    expect(screen.queryByText("غرفة")).not.toBeInTheDocument();
    const linksBefore = screen.getAllByRole("link");
    expect(linksBefore[0].getAttribute("href")?.replace(/\/$/, "")).toBe(
      "/club/al-gharafa",
    );

    // Sort by xPTS -> Al-Shahaniya moves first
    fireEvent.click(screen.getByRole("radio", { name: "xPTS" }));
    const linksAfter = screen.getAllByRole("link");
    expect(linksAfter[0].getAttribute("href")?.replace(/\/$/, "")).toBe(
      "/club/al-shahaniya",
    );
  });

  it("switches PlayersClient between Overview and Advanced views and exposes 5 new sort metrics", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    renderWithLang(
      <PlayersClient
        clubs={[
          { club_id: "al-sadd", name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" } },
        ]}
        players={[
          {
            player_id: "adv1",
            name: "Advanced Star",
            club_id: "al-sadd",
            club_name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
            category: "local",
            matches_played: 10,
            starts: 10,
            sub_appearances: 0,
            minutes_played: 900,
            goals: 8,
            assists: 4,
            goal_involvements: 12,
            goals_per_90: 0.8,
            npg_per_90: 0.7,
            assists_per_90: 0.4,
            gi_per_90: 1.2,
            shot_conversion_pct: 28.6,
            dribbles_won_per_90: 1.85,
            interceptions_per_90: 0.9,
            avg_pass_accuracy: 86.4,
            sub_goals: 0,
            sub_assists: 0,
            sub_goal_involvements: 0,
          },
        ]}
      />,
    );

    // Default Synthèse view hides advanced columns
    expect(screen.getByRole("radio", { name: "Synthèse" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.queryByText("28.6%")).not.toBeInTheDocument();

    // Switch to Avancé view
    fireEvent.click(screen.getByRole("radio", { name: "Avancé" }));
    expect(screen.getByText("0.70")).toBeInTheDocument();
    expect(screen.getByText("28.6%")).toBeInTheDocument();
    expect(screen.getByText("1.85")).toBeInTheDocument();
    expect(screen.getByText("0.90")).toBeInTheDocument();
    expect(screen.getByText("86.4%")).toBeInTheDocument();

    // All 5 new sort options exist in the sort dropdown
    const sortSelect = screen.getByLabelText("Trier");
    expect(
      within(sortSelect).getByRole("option", { name: "Buts hors pen. / 90" }),
    ).toBeInTheDocument();
    expect(
      within(sortSelect).getByRole("option", { name: "Conversion tirs %" }),
    ).toBeInTheDocument();
    expect(
      within(sortSelect).getByRole("option", { name: "Dribbles / 90" }),
    ).toBeInTheDocument();
    expect(
      within(sortSelect).getByRole("option", { name: "Interceptions / 90" }),
    ).toBeInTheDocument();
    expect(
      within(sortSelect).getByRole("option", { name: "Précision passes %" }),
    ).toBeInTheDocument();
  });

  it("renders logos, club tactical rows, and Player comparison mode on CompareClient with zero NaN/undefined", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const clubsOutput: ClubsOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-22T12:00:00Z",
      qfa_quota_rule: RULE_5_2,
      clubs_count: 2,
      clubs: [
        {
          ...TEST_CLUB_PROFILE,
          club_id: "test_alpha",
          short_name: { ar: "ألفا", en: "ALP", fr: "ALP" },
          tactical_summary: {
            clean_sheets: 5,
            big_chances_per_match: 3.25,
            passes_final_third_per_match: 74.5,
          },
          home_away_split: {
            home: { played: 6, won: 4, drawn: 1, lost: 1, points: 13, ppg: 2.17, goals_for: 12, goals_against: 5, xg_for: 11.2, xg_against: 6.1, clean_sheets: 3 },
            away: { played: 6, won: 3, drawn: 2, lost: 1, points: 11, ppg: 1.83, goals_for: 9, goals_against: 6, xg_for: 8.5, xg_against: 7.0, clean_sheets: 2 },
          },
        },
        {
          ...TEST_CLUB_PROFILE,
          club_id: "test_beta",
          name: { ar: "اختبار بيتا", en: "Test Beta", fr: "Test Beta" },
          short_name: { ar: "بيتا", en: "BET", fr: "BET" },
          tactical_summary: {
            clean_sheets: 2,
            big_chances_per_match: 1.8,
            passes_final_third_per_match: 52.0,
          },
          home_away_split: null,
        },
      ],
    };
    const playersOutput: PlayersOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-22T12:00:00Z",
      players_count: 2,
      players: [
        {
          player_id: "cp1",
          name: "Alpha Forward",
          club_id: "test_alpha",
          club_name: clubsOutput.clubs[0].name,
          category: "local",
          position_group: "FWD",
          matches_played: 10,
          starts: 10,
          sub_appearances: 0,
          minutes_played: 900,
          goals: 8,
          assists: 4,
          goal_involvements: 12,
          goals_per_90: 0.8,
          npg_per_90: 0.7,
          assists_per_90: 0.4,
          gi_per_90: 1.2,
          shot_conversion_pct: 25.0,
          dribbles_won_per_90: 1.5,
          interceptions_per_90: 0.4,
          avg_pass_accuracy: 81.5,
          avg_rating: 8.1,
          sub_goals: 0,
          sub_assists: 0,
          sub_goal_involvements: 0,
        },
        {
          player_id: "cp2",
          name: "Beta Midfielder",
          club_id: "test_beta",
          club_name: clubsOutput.clubs[1].name,
          category: "foreign",
          position_group: "MID",
          matches_played: 8,
          starts: 8,
          sub_appearances: 0,
          minutes_played: 720,
          goals: 2,
          assists: 5,
          goal_involvements: 7,
          goals_per_90: 0.25,
          npg_per_90: null,
          assists_per_90: 0.63,
          gi_per_90: 0.88,
          shot_conversion_pct: null,
          dribbles_won_per_90: 2.1,
          interceptions_per_90: 1.6,
          avg_pass_accuracy: 89.2,
          avg_rating: 7.6,
          sub_goals: 0,
          sub_assists: 0,
          sub_goal_involvements: 0,
        },
      ],
    };

    const dataset = buildCompareDataset(
      PARTIAL_XG_STANDINGS,
      clubsOutput,
      playersOutput,
    );
    const { container } = renderWithLang(<CompareClient dataset={dataset} />);

    // Club mode shows club crests, new tactical rows, and Home vs Away Pts/m
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs.some((img) => img.getAttribute("src") === "/logos/test_alpha.png")).toBe(true);
    expect(imgs.some((img) => img.getAttribute("src") === "/logos/test_beta.png")).toBe(true);
    expect(screen.getByText("Clean Sheets")).toBeInTheDocument();
    expect(screen.getByText("Grosses occasions / match")).toBeInTheDocument();
    expect(screen.getByText("Passes dernier tiers / match")).toBeInTheDocument();
    expect(screen.getByText("Domicile vs Extérieur (Pts/m)")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/NaN|undefined/);

    // Switch to Players comparison mode
    fireEvent.click(screen.getByRole("tab", { name: "Joueurs" }));
    expect(screen.getByText("Comparaison statistique des joueurs")).toBeInTheDocument();
    expect(screen.getAllByText("Buts hors pen. / 90").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Conversion tirs %").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Dribbles réussis / 90").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Interceptions / 90").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Précision passes %").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("25.0%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("89.2%").length).toBeGreaterThanOrEqual(1);
    expect(container.textContent).not.toMatch(/NaN|undefined/);
  });

  it("renders YouthObservatorySection on DashboardClient and invokes window.print on ClubProfileClient A4 brief", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const clubsWithYouth: ClubsOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-22T12:00:00Z",
      qfa_quota_rule: RULE_5_2,
      clubs_count: 1,
      xg_source: "model",
      youth_summary: {
        u23_cutoff_birth_year: 2003,
        players_with_birth_year: 24,
        total_u23_players: 8,
        total_u23_local_players: 5,
        u23_minutes_share_pct: 24.5,
        u23_local_minutes_share_pct: 14.2,
        u23_goal_involvements: 9,
      },
      clubs: [
        {
          ...TEST_CLUB_PROFILE,
          youth_development: {
            u23_unique_players: 8,
            u23_local_players: 5,
            u23_minutes: 980,
            u23_local_minutes: 568,
            u23_minutes_share_pct: 24.5,
            u23_local_minutes_share_pct: 14.2,
            u23_goals: 5,
            u23_assists: 4,
            u23_goal_involvements: 9,
            avg_squad_age: 27.4,
          },
        },
      ],
    };

    renderWithLang(
      <DashboardClient
        standingsData={{ ...PARTIAL_XG_STANDINGS, xg_source: "model" }}
        matchesData={PARTIAL_ROUND_MATCHES}
        clubsData={clubsWithYouth}
      />,
    );
    expect(
      screen.getByText("Observatoire des minutes U23 et joueurs locaux"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("14.2%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Modèle qualité de tir sqxG")).toBeInTheDocument();

    cleanup();
    const printSpy = vi.fn();
    Object.defineProperty(window, "print", {
      value: printSpy,
      configurable: true,
      writable: true,
    });

    renderWithLang(
      <ClubProfileClient
        club={clubsWithYouth.clubs[0]}
        allClubs={[{ club_id: "test_alpha", name: TEST_CLUB_PROFILE.name }]}
        qfaRule={RULE_5_2}
        clubMatches={[]}
      />,
    );
    expect(screen.getByText("Âge moyen pondéré")).toBeInTheDocument();
    expect(screen.getByText("27.4")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Imprimer dossier tactique A4" }),
    );
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it("renders SeasonForecastSection, scheduled pre-match projection banner, Brier validation section, and GK-vs-GK / Dual Radar player comparison with PNG export", async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");

    const standingsWithForecast: StandingsOutput = {
      ...PARTIAL_XG_STANDINGS,
      rounds_processed: 20,
      rounds_completed: 12,
      matches_scheduled: 48,
      forecast: {
        simulations: 10000,
        remaining_matches: 48,
        next_round_number: 13,
        clubs: [
          {
            club_id: "test_alpha",
            current_rank: 1,
            current_points: 28,
            remaining_matches: 8,
            projected_points_mean: 42.4,
            projected_points_p10: 37,
            projected_points_median: 42,
            projected_points_p90: 48,
            title_prob_pct: 51.8,
            top3_prob_pct: 99.3,
            bottom2_prob_pct: 0.0,
            fdr_next_5: 1.8,
            upcoming: [
              {
                match_id: "qsl-r13-1",
                round_number: 13,
                opponent_id: "test_beta",
                opponent_name: { ar: "بيتا", en: "Beta Club", fr: "Beta Club" },
                opponent_short_name: { ar: "بيت", en: "BET", fr: "BET" },
                is_home: true,
                win_prob_pct: 58.4,
                difficulty_tier: 2,
              },
            ],
          },
        ],
      },
      model_validation: {
        matches_evaluated: 72,
        total_actual_goals: 256,
        total_expected_goals: 261.9,
        goals_minus_xg_total: -5.9,
        xg_per_goal_ratio: 1.023,
        brier_score_1x2: 0.5531,
        brier_baseline_climatology: 0.662,
        brier_skill_score_pct: 16.46,
        log_loss_1x2: 0.9297,
        calibration_bins: [
          {
            label: "underdog_lt30",
            predictions_count: 117,
            mean_predicted_pct: 17.6,
            actual_hit_rate_pct: 18.8,
          },
          {
            label: "balanced_30_55",
            predictions_count: 59,
            mean_predicted_pct: 39.8,
            actual_hit_rate_pct: 37.3,
          },
          {
            label: "favorite_gt55",
            predictions_count: 40,
            mean_predicted_pct: 69.6,
            actual_hit_rate_pct: 70.0,
          },
        ],
      },
    };

    renderWithLang(
      <DashboardClient
        standingsData={standingsWithForecast}
        matchesData={PARTIAL_ROUND_MATCHES}
      />,
    );
    expect(screen.getByTestId("season-forecast-section")).toBeInTheDocument();
    expect(screen.getByText("42.4")).toBeInTheDocument();
    expect(screen.getByText("51.8%")).toBeInTheDocument();
    expect(screen.getByText("BET")).toBeInTheDocument();

    cleanup();

    // Scheduled MatchStudioClient with pre_match_prediction and xg.available = false
    const scheduledMatch: MatchCard = {
      match_id: "qsl-r13-1",
      round_number: 13,
      kickoff_utc: "2027-01-15T16:30:00Z",
      status: "scheduled",
      stadium: { ar: "استاد البيت", en: "Al Bayt Stadium", fr: "Al Bayt Stadium" },
      home_team: {
        id: "test_alpha",
        name: { ar: "ألفا", en: "Alpha Club", fr: "Alpha Club" },
        short_name: null,
        logo_url: "/logos/test_alpha.png",
      },
      away_team: {
        id: "test_beta",
        name: { ar: "بيتا", en: "Beta Club", fr: "Beta Club" },
        short_name: null,
        logo_url: "/logos/test_beta.png",
      },
      score: { home: null, away: null, winner: null },
      xg: {
        home: null,
        away: null,
        available: false,
        diff_home: null,
        goals_minus_xg_home: null,
        goals_minus_xg_away: null,
      },
      expected_outcome: null,
      goals: [],
      qfa_quota_match: { available: false, home: null, away: null },
      pre_match_prediction: {
        projected_xg_home: 1.84,
        projected_xg_away: 1.12,
        win_prob_home: 0.542,
        draw_prob: 0.231,
        win_prob_away: 0.227,
      },
    };
    renderWithLang(<MatchStudioClient match={scheduledMatch} allMatches={[]} />);
    expect(screen.getByTestId("pre-match-projection-banner")).toBeInTheDocument();
    expect(screen.getByText(/1\.84 – 1\.12/)).toBeInTheDocument();
    expect(screen.getByText("54.2%")).toBeInTheDocument();

    cleanup();

    // MethodologyClient Section 4 Empirical Validation
    renderWithLang(
      <MethodologyClient
        season="2026-2027"
        league="Qatar Stars League"
        generatedAt="2026-12-27T12:00:00Z"
        qfaRule={RULE_5_2}
        matchesFinished={72}
        matchesWithXg={72}
        modelValidation={standingsWithForecast.model_validation ?? null}
      />,
    );
    expect(screen.getByTestId("methodology-validation-section")).toBeInTheDocument();
    expect(screen.getByText("0.5531")).toBeInTheDocument();
    expect(screen.getByText("+16.5%")).toBeInTheDocument();
    expect(screen.getByText("70.0%")).toBeInTheDocument();

    cleanup();

    // GK-vs-GK comparison with overlaid dual radar and 1080x1350 Duel PNG export
    const gkClubs: ClubsOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-27T12:00:00Z",
      qfa_quota_rule: RULE_5_2,
      clubs_count: 2,
      clubs: [
        { ...TEST_CLUB_PROFILE, club_id: "test_alpha" },
        { ...TEST_CLUB_PROFILE, club_id: "test_beta" },
      ],
    };
    const gkPlayers: PlayersOutput = {
      season: "2026-2027",
      league: "Qatar Stars League",
      generated_at: "2026-12-27T12:00:00Z",
      players_count: 2,
      players: [
        {
          player_id: "gk1",
          name: "Keeper One",
          club_id: "test_alpha",
          club_name: gkClubs.clubs[0].name,
          category: "local",
          position_group: "GK",
          matches_played: 10,
          starts: 10,
          sub_appearances: 0,
          minutes_played: 900,
          goals: 0,
          assists: 0,
          goal_involvements: 0,
          goals_per_90: 0,
          assists_per_90: 0,
          gi_per_90: 0,
          saves_per_90: 3.4,
          save_pct: 77.5,
          goals_conceded_per_90: 0.9,
          clean_sheet_pct: 40.0,
          passes_completed_per_90: 24.5,
          avg_pass_accuracy: 83.2,
          avg_rating: 7.4,
          sub_goals: 0,
          sub_assists: 0,
          sub_goal_involvements: 0,
          gk_percentiles: {
            saves_per_90: 82,
            save_pct: 88,
            goals_conceded_per_90: 91,
            clean_sheet_pct: 85,
            avg_pass_accuracy: 79,
            passes_completed_per_90: 76,
            avg_rating: 86,
          },
          heatmap: {
            available: true,
            source: "lineup_coords",
            appearances_tracked: 10,
            minutes_tracked: 900,
            grid_rows: 3,
            grid_cols: 5,
            zones: [42, 6, 1, 0, 0, 38, 8, 1, 0, 0, 4, 0, 0, 0, 0],
            primary_zone_row: 0,
            primary_zone_col: 0,
            avg_depth_pct: 11,
            avg_width_pct: 50,
            corridor_shares: { left_pct: 10, center_pct: 80, right_pct: 10 },
            third_shares: { defensive_pct: 96, middle_pct: 4, attacking_pct: 0 },
          },
        },
        {
          player_id: "gk2",
          name: "Keeper Two",
          club_id: "test_beta",
          club_name: gkClubs.clubs[1].name,
          category: "foreign",
          position_group: "GK",
          matches_played: 10,
          starts: 10,
          sub_appearances: 0,
          minutes_played: 900,
          goals: 0,
          assists: 0,
          goal_involvements: 0,
          goals_per_90: 0,
          assists_per_90: 0,
          gi_per_90: 0,
          saves_per_90: 2.8,
          save_pct: 71.0,
          goals_conceded_per_90: 1.4,
          clean_sheet_pct: 20.0,
          passes_completed_per_90: 28.0,
          avg_pass_accuracy: 85.0,
          avg_rating: 7.0,
          sub_goals: 0,
          sub_assists: 0,
          sub_goal_involvements: 0,
          gk_percentiles: {
            saves_per_90: 61,
            save_pct: 64,
            goals_conceded_per_90: 55,
            clean_sheet_pct: 48,
            avg_pass_accuracy: 84,
            passes_completed_per_90: 88,
            avg_rating: 62,
          },
        },
      ],
    };

    renderWithLang(
      <CompareClient
        dataset={buildCompareDataset(PARTIAL_XG_STANDINGS, gkClubs, gkPlayers)}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Joueurs" }));
    expect(screen.getAllByText("Arrêts / 90").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Concédés / 90").length).toBeGreaterThanOrEqual(1);

    vi.mocked(toPng).mockClear();
    fireEvent.click(
      screen.getByRole("button", { name: "Télécharger le duel joueurs PNG" }),
    );
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          width: 1080,
          height: 1350,
          canvasWidth: 1080,
          canvasHeight: 1350,
        }),
      );
    });
  });
});
