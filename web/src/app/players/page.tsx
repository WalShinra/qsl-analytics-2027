import type { Metadata } from "next";
import { PlayersClient } from "@/components/PlayersClient";
import { loadClubs, loadPlayers } from "@/lib/load-data";

export const metadata: Metadata = {
  title: "Players · QSL Analytics",
  description:
    "Player ratings, key passes, tackles, and bench impact across the Qatar Stars League 2026-2027.",
};

export default function PlayersPage() {
  const playersData = loadPlayers();
  const clubsData = loadClubs();

  const clubs = clubsData.clubs.map((c) => ({
    club_id: c.club_id,
    name: c.name,
  }));

  return <PlayersClient players={playersData.players} clubs={clubs} />;
}
