import { DashboardClient } from "@/components/DashboardClient";
import { loadMatches, loadStandings } from "@/lib/load-data";

export default function HomePage() {
  const standingsData = loadStandings();
  const matchesData = loadMatches();

  return (
    <DashboardClient
      standingsData={standingsData}
      matchesData={matchesData}
    />
  );
}
