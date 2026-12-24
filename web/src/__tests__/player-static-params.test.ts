import { describe, expect, it } from "vitest";
import { generateStaticParams } from "@/app/player/[id]/page";
import { loadPlayers } from "@/lib/load-data";

describe("/player/[id] generateStaticParams", () => {
  it("returns one static param per unique player_id in players.json", () => {
    const players = loadPlayers().players;
    const expectedIds = [...new Set(players.map((p) => p.player_id))];
    const params = generateStaticParams();

    expect(params.length).toBe(expectedIds.length);
    expect(new Set(params.map((p) => p.id))).toEqual(new Set(expectedIds));
  });
});
