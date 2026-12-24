import { DashboardClient } from "@/components/DashboardClient";
import { loadClubs, loadMatches, loadStandings } from "@/lib/load-data";

export default function HomePage() {
  const standingsData = loadStandings();
  const matchesData = loadMatches();
  const clubsData = loadClubs();

  return (
    <DashboardClient
      standingsData={standingsData}
      matchesData={matchesData}
      clubsData={clubsData}
    />
  );
}
