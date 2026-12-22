import { ClubProfileClient } from "@/components/ClubProfileClient";
import { loadClubs, loadMatches, loadPlayers } from "@/lib/load-data";

export function generateStaticParams(): Array<{ slug: string }> {
  const clubsData = loadClubs();
  if (clubsData.clubs.length === 0) {
    return [{ slug: "unavailable" }];
  }
  return clubsData.clubs.map((club) => ({ slug: club.club_id }));
}

export default async function ClubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const clubsData = loadClubs();
  const matchesData = loadMatches();
  const playersData = loadPlayers();

  const club = clubsData.clubs.find((c) => c.club_id === slug) ?? null;
  const allClubs = clubsData.clubs.map((c) => ({
    club_id: c.club_id,
    name: c.name,
  }));
  const clubMatches = club
    ? matchesData.matches.filter(
        (m) => m.home_team.id === club.club_id || m.away_team.id === club.club_id,
      )
    : [];
  const clubPlayers = club
    ? playersData.players.filter((p) => p.club_id === club.club_id)
    : [];

  return (
    <ClubProfileClient
      club={club}
      allClubs={allClubs}
      qfaRule={clubsData.qfa_quota_rule}
      clubMatches={clubMatches}
      clubPlayers={clubPlayers}
    />
  );
}
