import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ClubTacticalBlueprintSection } from "@/components/ClubTacticalBlueprintSection";
import { GlobalSearchModal } from "@/components/GlobalSearchModal";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { PlayersClient } from "@/components/PlayersClient";
import { resetShortlistStoreForTests } from "@/lib/shortlist";
import type { ClubBestXI, PlayerStat, SearchIndexPayload } from "@/lib/types";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/players/",
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_PLAYERS: PlayerStat[] = [
  {
    player_id: "613844",
    name: "Akram Afif",
    name_ar: "أكرم عفيف",
    club_id: "al-sadd",
    club_name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
    category: "local",
    age: 29,
    position_group: "FWD",
    matches_played: 12,
    starts: 12,
    sub_appearances: 0,
    minutes_played: 1074,
    goals: 12,
    assists: 9,
    goal_involvements: 21,
    goals_per_90: 1.01,
    assists_per_90: 0.75,
    gi_per_90: 1.76,
    avg_rating: 8.87,
    sub_goals: 0,
    sub_assists: 0,
    sub_goal_involvements: 0,
  },
  {
    player_id: "612126",
    name: "Roger Guedes",
    name_ar: "روجر غيديس",
    club_id: "al-rayyan",
    club_name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
    category: "foreign",
    age: 29,
    position_group: "FWD",
    matches_played: 12,
    starts: 12,
    sub_appearances: 0,
    minutes_played: 1072,
    goals: 7,
    assists: 4,
    goal_involvements: 11,
    goals_per_90: 0.59,
    assists_per_90: 0.34,
    gi_per_90: 0.92,
    avg_rating: 7.63,
    sub_goals: 0,
    sub_assists: 0,
    sub_goal_involvements: 0,
  },
];

describe("New portfolio features: Global Search, Scouting Shortlist, and Club Best XI Blueprint", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetShortlistStoreForTests();
    mockPush.mockClear();
  });

  it("opens GlobalSearchModal on Ctrl+K, filters bilingual results, and navigates on Enter", async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    const mockPayload: SearchIndexPayload = {
      clubs: [
        {
          id: "al-sadd",
          name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
          rank: 3,
          points: 22,
        },
      ],
      players: [
        {
          id: "613844",
          name: "Akram Afif",
          name_ar: "أكرم عفيف",
          club_id: "al-sadd",
          club_name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
          category: "local",
          position_group: "FWD",
          goals: 12,
          assists: 9,
        },
      ],
      matches: [
        {
          id: "qsl-r13-al-rayyan-al-wakrah",
          round: 13,
          status: "scheduled",
          home_name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
          away_name: { ar: "الوكرة", en: "Al-Wakrah", fr: "Al-Wakrah" },
          score_home: null,
          score_away: null,
        },
      ],
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({
        ok: true,
        json: async () => mockPayload,
      } as Response);

    render(
      <LanguageProvider>
        <GlobalSearchModal />
      </LanguageProvider>,
    );

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByTestId("global-search-dialog")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Akram Afif")).toBeInTheDocument();
    });

    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "عفيف" } });
    expect(screen.getByText("Akram Afif")).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockPush).toHaveBeenCalledWith("/player/613844/");

    fetchSpy.mockRestore();
  });

  it("bookmarks players into ScoutingShortlistPanel, computes QFA mix, and links to Compare first 2", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    render(
      <LanguageProvider>
        <PlayersClient
          players={SAMPLE_PLAYERS}
          clubs={[
            {
              club_id: "al-sadd",
              name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
            },
            {
              club_id: "al-rayyan",
              name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
            },
          ]}
        />
      </LanguageProvider>,
    );

    expect(
      screen.queryByTestId("scouting-shortlist-panel"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "+ Shortlist: Akram Afif" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "+ Shortlist: Roger Guedes" }),
    );

    const panel = screen.getByTestId("scouting-shortlist-panel");
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveTextContent("2 targets");
    const compareLink = screen.getByRole("link", { name: "Compare first 2" });
    expect(compareLink.getAttribute("href")).toMatch(
      /^\/compare\/?\?mode=players&pa=613844&pb=612126$/,
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(
      screen.queryByTestId("scouting-shortlist-panel"),
    ).not.toBeInTheDocument();
  });

  it("renders ClubTacticalBlueprintSection 11-player pitch, formation shares, and Assist->Scorer table", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    const bestXi: ClubBestXI = {
      formation: "4-2-3-1",
      formation_matches: 11,
      matches_with_starters: 12,
      starters: Array.from({ length: 11 }, (_, i) => ({
        player_id: `p${i + 1}`,
        name: i === 10 ? "Akram Afif" : `Starter ${i + 1}`,
        category: i < 6 ? "local" : "foreign",
        position_group: i === 0 ? "GK" : i < 5 ? "DEF" : i < 10 ? "MID" : "FWD",
        jersey_number: i + 1,
        formation_line: i === 0 ? 1 : i < 5 ? 2 : i < 7 ? 3 : i < 10 ? 4 : 5,
        field_side: 50,
        starts: 10,
        minutes_played: 900,
        goals: i === 10 ? 12 : 0,
        assists: i === 7 ? 5 : 0,
        avg_rating: i === 10 ? 8.87 : 7.2,
      })),
    };

    render(
      <LanguageProvider>
        <ClubTacticalBlueprintSection
          bestXi={bestXi}
          formationsUsed={[
            {
              formation: "4-2-3-1",
              matches: 11,
              share_pct: 91.7,
              points_per_match: 2.0,
            },
          ]}
          goalPartnerships={[
            {
              club_id: "al-sadd",
              assister_id: "p8",
              assister_name: "Claudinho",
              scorer_id: "p11",
              scorer_name: "Akram Afif",
              goals: 3,
            },
          ]}
        />
      </LanguageProvider>,
    );

    expect(
      screen.getByTestId("club-tactical-blueprint-section"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /Club season most-used starting eleven pitch diagram/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("4-2-3-1").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Claudinho")).toBeInTheDocument();
    expect(screen.getAllByText(/Afif/).length).toBeGreaterThanOrEqual(1);
  });

  it("shows welcome state on empty GlobalSearchModal and localized G/A abbreviations (FR: B/P, AR: أ/ص)", async () => {
    const mockPayload: SearchIndexPayload = {
      clubs: [],
      players: [
        {
          id: "612126",
          name: "Roger Guedes",
          name_ar: "روجر غيديس",
          photo_url: "/players/612126.png",
          club_id: "al-rayyan",
          club_name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
          category: "foreign",
          position_group: "FWD",
          goals: 7,
          assists: 4,
        },
      ],
      matches: [],
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => mockPayload,
    } as Response);

    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const { unmount } = render(
      <LanguageProvider>
        <GlobalSearchModal />
      </LanguageProvider>,
    );

    fireEvent.click(screen.getByTestId("global-search-trigger"));
    expect(screen.getByTestId("global-search-welcome")).toBeInTheDocument();
    expect(
      screen.queryByText(/Aucun club, joueur ou match correspondant/i),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Roger Guedes")).toBeInTheDocument();
    });
    expect(screen.getByTestId("global-search-dialog")).toHaveTextContent("7B · 4P");

    unmount();

    window.localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    render(
      <LanguageProvider>
        <GlobalSearchModal />
      </LanguageProvider>,
    );
    fireEvent.click(screen.getByTestId("global-search-trigger"));
    await waitFor(() => {
      expect(screen.getByText("روجر غيديس")).toBeInTheDocument();
    });
    expect(screen.getByTestId("global-search-dialog")).toHaveTextContent("7أ · 4ص");

    fetchSpy.mockRestore();
  });
});
