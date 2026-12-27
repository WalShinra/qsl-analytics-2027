import type { Metadata } from "next";
import {
  PlayerProfileClient,
  type SimilarPlayerLookupEntry,
} from "@/components/PlayerProfileClient";
import { loadClubs, loadPlayers } from "@/lib/load-data";
import { SCOUTING_MIN_MINUTES } from "@/lib/player-profile";
import type { ClubRef } from "@/lib/types";

export function generateStaticParams(): Array<{ id: string }> {
  const players = loadPlayers().players;
  const allIds: string[] = [];
  for (const p of players) {
    allIds.push(p.player_id);
    for (const alias of p.alias_ids ?? []) {
      allIds.push(alias);
    }
  }
  const uniqueIds = [...new Set(allIds)];
  if (uniqueIds.length === 0) {
    return [{ id: "unavailable" }];
  }
  return uniqueIds.map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const player = loadPlayers().players.find(
    (p) => p.player_id === id || (p.alias_ids ?? []).includes(id),
  );
  if (!player) {
    return { title: "Player · QSL Analytics" };
  }
  const desc = `${player.name}${player.name_ar ? ` (${player.name_ar})` : ""} · ${player.club_name.en} · ${player.minutes_played} min, ${player.goals}G ${player.assists}A · Doha Bank Stars League 2026-2027 scouting profile.`;
  return {
    title: `${player.name} (${player.club_name.en})`,
    description: desc,
  };
}

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const playersData = loadPlayers();
  const clubsData = loadClubs();

  const clubMap = new Map<string, ClubRef>();
  const clubLookup: Record<string, ClubRef> = {};
  for (const c of clubsData.clubs) {
    const ref: ClubRef = {
      id: c.club_id,
      name: c.name,
      short_name: c.short_name,
      logo_url: c.logo_url ?? `/logos/${c.club_id}.png`,
    };
    clubMap.set(c.club_id, ref);
    clubLookup[c.club_id] = ref;
  }

  const player =
    playersData.players.find(
      (p) => p.player_id === id || (p.alias_ids ?? []).includes(id),
    ) ?? null;

  if (!player) {
    return (
      <PlayerProfileClient
        player={null}
        club={null}
        cohortSize={0}
        similarLookup={{}}
      />
    );
  }

  const club: ClubRef = clubMap.get(player.club_id) ?? {
    id: player.club_id,
    name: player.club_name,
    short_name: null,
    logo_url: `/logos/${player.club_id}.png`,
  };

  const cohortSize = player.position_group
    ? playersData.players.filter(
        (p) =>
          p.position_group === player.position_group &&
          p.minutes_played >= SCOUTING_MIN_MINUTES,
      ).length
    : 0;

  const similarIds = new Set<string>([
    ...(player.similar_all ?? []).map((s) => s.player_id),
    ...(player.similar_local_u21 ?? []).map((s) => s.player_id),
  ]);

  const similarLookup: Record<string, SimilarPlayerLookupEntry> = {};
  for (const p of playersData.players) {
    if (!similarIds.has(p.player_id)) continue;
    similarLookup[p.player_id] = {
      club: clubMap.get(p.club_id) ?? {
        id: p.club_id,
        name: p.club_name,
        short_name: null,
        logo_url: `/logos/${p.club_id}.png`,
      },
      position_group: p.position_group ?? null,
      avg_rating: p.avg_rating ?? null,
      photo_url: p.photo_url ?? null,
    };
  }

  return (
    <PlayerProfileClient
      player={player}
      club={club}
      cohortSize={cohortSize}
      similarLookup={similarLookup}
      similarityMetricsCount={playersData.similarity_metrics_count ?? null}
      clubLookup={clubLookup}
    />
  );
}
