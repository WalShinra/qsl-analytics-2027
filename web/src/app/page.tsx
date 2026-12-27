import { DashboardClient } from "@/components/DashboardClient";
import { loadClubs, loadMatches, loadStandings } from "@/lib/load-data";

export default function HomePage() {
  const standingsData = loadStandings();
  const rawMatches = loadMatches();
  const clubsData = loadClubs();

  // Strip heavy per-match lineups & goal events unused on the home dashboard (~70% RSC reduction)
  const slimMatchesData = {
    ...rawMatches,
    matches: rawMatches.matches.map((m) => ({
      ...m,
      goals: [],
      lineups: null,
    })),
  };

  return (
    <DashboardClient
      standingsData={standingsData}
      matchesData={slimMatchesData}
      clubsData={clubsData}
    />
  );
}
