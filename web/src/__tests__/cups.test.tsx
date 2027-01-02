import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CupBracket } from "@/components/CupBracket";
import { CupDetailClient } from "@/components/CupDetailClient";
import { LanguageProvider } from "@/components/LanguageProvider";
import { MatchStudioClient } from "@/components/MatchStudioClient";
import type { CupOutput, CupStageBlock, MatchCard } from "@/lib/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/cups/qatar-cup/",
}));

function makePenaltySemiFinalMatch(): MatchCard {
  return {
    match_id: "qatar-cup-2026-27-sf-al-shamal-al-rayyan",
    competition_id: "qatar-cup",
    competition_name: {
      ar: "كأس قطر",
      en: "Qatar Cup",
      fr: "Coupe du Qatar",
    },
    competition_format: "knockout",
    round_number: 1,
    stage_code: "SF",
    stage_name: {
      ar: "نصف النهائي",
      en: "Semi-Finals",
      fr: "Demi-finales",
    },
    group_name: null,
    kickoff_utc: "2026-09-01T16:30:00Z",
    status: "finished",
    stadium: {
      ar: "استاد جاسم بن حمد",
      en: "Jassim bin Hamad Stadium",
      fr: "Stade Jassim bin Hamad",
    },
    home_team: {
      id: "al-shamal",
      name: { ar: "الشمال", en: "Al-Shamal", fr: "Al-Shamal" },
      short_name: { ar: "شمال", en: "SHM", fr: "SHM" },
      logo_url: "/logos/al-shamal.png",
    },
    away_team: {
      id: "al-rayyan",
      name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
      short_name: { ar: "ريان", en: "RAY", fr: "RAY" },
      logo_url: "/logos/al-rayyan.png",
    },
    score: {
      home: 3,
      away: 3,
      winner: "draw",
      went_to_extra_time: true,
      penalties_home: 4,
      penalties_away: 5,
      qualified_team_id: "al-rayyan",
    },
    xg: {
      available: false,
      xg_source: null,
      home: null,
      away: null,
      diff_home: null,
      goals_minus_xg_home: null,
      goals_minus_xg_away: null,
    },
    expected_outcome: null,
    goals: [],
    qfa_quota_match: { available: false, home: null, away: null },
    lineups: { available: false, home: null, away: null, best_rating_player_ids: [] },
  };
}

function makeScheduledAmirMatch(): MatchCard {
  return {
    match_id: "amir-cup-2026-27-prelim-lusail-al-bidda",
    competition_id: "amir-cup",
    competition_name: {
      ar: "كأس الأمير",
      en: "Amir Cup",
      fr: "Coupe de l'Émir",
    },
    competition_format: "knockout",
    round_number: 1,
    stage_code: "PRELIM",
    stage_name: {
      ar: "الدور التمهيدي",
      en: "Preliminary Round",
      fr: "Tour préliminaire",
    },
    group_name: null,
    kickoff_utc: "2027-01-02T13:15:00Z",
    status: "scheduled",
    stadium: null,
    home_team: {
      id: "lusail",
      name: { ar: "لوسيل", en: "Lusail SC", fr: "Lusail SC" },
      short_name: { ar: "لوسيل", en: "LUS", fr: "LUS" },
      logo_url: "/logos/lusail.png",
    },
    away_team: {
      id: "al-bidda",
      name: { ar: "البدع", en: "Al-Bidda", fr: "Al-Bidda" },
      short_name: { ar: "البدع", en: "BID", fr: "BID" },
      logo_url: "/logos/al-bidda.png",
    },
    score: {
      home: null,
      away: null,
      winner: null,
      went_to_extra_time: false,
      penalties_home: null,
      penalties_away: null,
      qualified_team_id: null,
    },
    xg: {
      available: false,
      xg_source: null,
      home: null,
      away: null,
      diff_home: null,
      goals_minus_xg_home: null,
      goals_minus_xg_away: null,
    },
    expected_outcome: null,
    goals: [],
    qfa_quota_match: { available: false, home: null, away: null },
    lineups: { available: false, home: null, away: null, best_rating_player_ids: [] },
  };
}

function makeD2NullStatsMatch(): MatchCard {
  return {
    match_id: "amir-cup-2026-27-prelim-al-kharaitiyat-al-waab",
    competition_id: "amir-cup",
    competition_name: {
      ar: "كأس الأمير",
      en: "Amir Cup",
      fr: "Coupe de l'Émir",
    },
    competition_format: "knockout",
    round_number: 1,
    stage_code: "PRELIM",
    stage_name: {
      ar: "الدور التمهيدي",
      en: "Preliminary Round",
      fr: "Tour préliminaire",
    },
    group_name: null,
    kickoff_utc: "2027-01-01T16:00:00Z",
    status: "finished",
    stadium: null,
    home_team: {
      id: "al-kharaitiyat",
      name: { ar: "الخريطيات", en: "Al-Kharaitiyat", fr: "Al-Kharaitiyat" },
      short_name: { ar: "خريطيات", en: "KHT", fr: "KHT" },
      logo_url: "/logos/al-kharaitiyat.png",
    },
    away_team: {
      id: "al-waab",
      name: { ar: "الوعب", en: "Al-Waab", fr: "Al-Waab" },
      short_name: { ar: "الوعب", en: "WAB", fr: "WAB" },
      logo_url: "/logos/al-waab.png",
    },
    score: {
      home: 2,
      away: 1,
      winner: "home",
      went_to_extra_time: false,
      penalties_home: null,
      penalties_away: null,
      qualified_team_id: "al-kharaitiyat",
    },
    xg: {
      available: false,
      xg_source: null,
      home: null,
      away: null,
      diff_home: null,
      goals_minus_xg_home: null,
      goals_minus_xg_away: null,
    },
    expected_outcome: null,
    stats: {
      shots_home: null,
      shots_away: null,
      shots_on_target_home: null,
      shots_on_target_away: null,
      possession_home: null,
      possession_away: null,
    },
    goals: [],
    qfa_quota_match: { available: false, home: null, away: null },
    lineups: { available: false, home: null, away: null, best_rating_player_ids: [] },
  };
}

describe("CupBracket and Cup Match UI (LTR & RTL)", () => {
  it("renders CupBracket in English (LTR) with AET, PEN, qualified highlight, and scheduled match", () => {
    window.localStorage.setItem("qsl-analytics-locale", "en");
    const stages: CupStageBlock[] = [
      {
        stage_code: "PRELIM",
        stage_name: {
          ar: "الدور التمهيدي",
          en: "Preliminary Round",
          fr: "Tour préliminaire",
        },
        stage_order: 10,
        matches: [makeScheduledAmirMatch()],
      },
      {
        stage_code: "SF",
        stage_name: {
          ar: "نصف النهائي",
          en: "Semi-Finals",
          fr: "Demi-finales",
        },
        stage_order: 50,
        matches: [makePenaltySemiFinalMatch()],
      },
    ];

    render(
      <LanguageProvider>
        <CupBracket stages={stages} />
      </LanguageProvider>,
    );

    expect(screen.getByText("Knockout Bracket")).toBeTruthy();
    expect(screen.getByText("Preliminary Round")).toBeTruthy();
    expect(screen.getByText("Semi-Finals")).toBeTruthy();
    expect(screen.getByText("AET")).toBeTruthy();
    expect(screen.getByText("PEN")).toBeTruthy();
    expect(screen.getByText("Scheduled")).toBeTruthy();
    expect(screen.getByText("Al-Rayyan")).toBeTruthy();
    expect(screen.getByText("Al-Bidda")).toBeTruthy();

    const sfCard = screen.getByTestId(
      "bracket-match-qatar-cup-2026-27-sf-al-shamal-al-rayyan",
    );
    const qualifiedRows = sfCard.querySelectorAll('[data-qualified="true"]');
    expect(qualifiedRows.length).toBe(1);
    expect(qualifiedRows[0].textContent).toContain("Al-Rayyan");
  });

  it("renders CupBracket in Arabic (RTL) with Arabic stage names and penalty tags", () => {
    window.localStorage.setItem("qsl-analytics-locale", "ar");
    const stages: CupStageBlock[] = [
      {
        stage_code: "SF",
        stage_name: {
          ar: "نصف النهائي",
          en: "Semi-Finals",
          fr: "Demi-finales",
        },
        stage_order: 50,
        matches: [makePenaltySemiFinalMatch()],
      },
    ];

    render(
      <LanguageProvider>
        <CupBracket stages={stages} />
      </LanguageProvider>,
    );

    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getByText("مسار الأدوار الإقصائية")).toBeTruthy();
    expect(screen.getByText("نصف النهائي")).toBeTruthy();
    expect(screen.getByText("و.إ")).toBeTruthy();
    expect(screen.getByText("ترجيح")).toBeTruthy();
    expect(screen.getByText("الريان")).toBeTruthy();
    expect(screen.getByText("تأهل")).toBeTruthy();
  });

  it("renders cup match with null stats and D2 clubs using N/A (EN) and غير متاح (AR) without dead QSL club links", () => {
    const d2Match = makeD2NullStatsMatch();

    // English (LTR)
    window.localStorage.setItem("qsl-analytics-locale", "en");
    const { unmount } = render(
      <LanguageProvider>
        <MatchStudioClient
          match={d2Match}
          allMatches={[]}
          qslClubIds={["al-sadd", "al-rayyan", "lusail"]}
        />
      </LanguageProvider>,
    );

    expect(screen.getAllByText("Amir Cup").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Al-Kharaitiyat").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Al-Waab").length).toBeGreaterThan(0);
    expect(screen.getAllByText("N/A").length).toBeGreaterThan(0);
    // D2 clubs must NOT link to non-existent /club/al-kharaitiyat/ pages
    expect(
      document.querySelector('a[href="/club/al-kharaitiyat/"]'),
    ).toBeNull();
    unmount();

    // Arabic (RTL)
    window.localStorage.setItem("qsl-analytics-locale", "ar");
    const emptyCup: CupOutput = {
      competition_id: "amir-cup",
      name: { ar: "كأس الأمير", en: "Amir Cup", fr: "Coupe de l'Émir" },
      short_name: { ar: "كأس الأمير", en: "Amir Cup", fr: "Coupe de l'Émir" },
      format: "knockout",
      season: "2026-2027",
      generated_at: "2027-01-02T10:00:00Z",
      status: "in_progress",
      matches_total: 1,
      matches_finished: 1,
      matches_scheduled: 0,
      matches_with_xg: 0,
      clubs_count: 2,
      winner: null,
      runner_up: null,
      stages: [
        {
          stage_code: "PRELIM",
          stage_name: {
            ar: "الدور التمهيدي",
            en: "Preliminary Round",
            fr: "Tour préliminaire",
          },
          stage_order: 10,
          matches: [d2Match],
        },
      ],
      groups: [],
      matches: [d2Match],
      leaderboards: { top_scorers: [], top_assisters: [], top_rated: [] },
    };

    render(
      <LanguageProvider>
        <CupDetailClient cup={emptyCup} />
      </LanguageProvider>,
    );

    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getAllByText("كأس الأمير").length).toBeGreaterThan(0);
    expect(screen.getAllByText("غير متاح").length).toBeGreaterThan(0);
  });
});
