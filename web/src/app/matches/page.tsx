import type { Metadata } from "next";
import { MatchesClient } from "@/components/MatchesClient";
import { loadClubs, loadMatches } from "@/lib/load-data";

export const metadata: Metadata = {
  title: "Matches · QSL Analytics",
  description:
    "Browse Qatar Stars League 2026-2027 fixtures by round and club with expected goals and direct access to match cards.",
};

export default function MatchesPage() {
  const matchesData = loadMatches();
  const clubsData = loadClubs();

  const clubs = clubsData.clubs.map((c) => ({
    club_id: c.club_id,
    name: c.name,
  }));

  return <MatchesClient matches={matchesData.matches} clubs={clubs} />;
}
