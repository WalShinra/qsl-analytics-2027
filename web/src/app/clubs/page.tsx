import type { Metadata } from "next";
import { ClubsGridClient } from "@/components/ClubsGridClient";
import { loadClubs, loadStandings } from "@/lib/load-data";

export const metadata: Metadata = {
  title: "Teams · QSL Analytics",
  description:
    "Overview of all 12 Qatar Stars League 2026-2027 clubs with standings, xPTS, form, and tactical metrics.",
};

export default function ClubsPage() {
  const standingsData = loadStandings();
  const clubsData = loadClubs();

  return (
    <ClubsGridClient
      standings={standingsData.standings}
      clubs={clubsData.clubs}
    />
  );
}
