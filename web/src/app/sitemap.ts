import type { MetadataRoute } from "next";
import {
  loadAllMatchesWithCups,
  loadClubs,
  loadCompetitions,
  loadPlayers,
} from "@/lib/load-data";

export const dynamic = "force-static";

const BASE_URL = "https://qsl-analytics-2027.pages.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const clubs = loadClubs().clubs;
  const matches = loadAllMatchesWithCups();
  const competitions = loadCompetitions().competitions;
  const players = loadPlayers();
  const lastModified = players.generated_at
    ? new Date(players.generated_at)
    : new Date();

  const staticRoutes = [
    "",
    "/clubs/",
    "/matches/",
    "/cups/",
    "/players/",
    "/compare/",
    "/methodology/",
  ].map((route) => ({
    url: `${BASE_URL}${route || "/"}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.85,
  }));

  const cupRoutes = competitions.map((c) => ({
    url: `${BASE_URL}/cups/${c.id}/`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const clubRoutes = clubs.map((c) => ({
    url: `${BASE_URL}/club/${c.club_id}/`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const matchRoutes = matches.map((m) => ({
    url: `${BASE_URL}/match/${m.match_id}/`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const playerRoutes = players.players.map((p) => ({
    url: `${BASE_URL}/player/${p.player_id}/`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  return [
    ...staticRoutes,
    ...cupRoutes,
    ...clubRoutes,
    ...matchRoutes,
    ...playerRoutes,
  ];
}
