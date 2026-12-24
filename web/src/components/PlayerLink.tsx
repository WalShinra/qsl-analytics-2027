"use client";

import Link from "next/link";
import { playerHref } from "@/lib/player-profile";

export function PlayerLink({
  playerId,
  name,
  className = "",
}: {
  playerId: string;
  name: string;
  className?: string;
}) {
  return (
    <Link
      href={playerHref(playerId)}
      className={`transition-colors hover:text-[#8A1538] hover:underline underline-offset-4 ${className}`}
    >
      <bdi>{name}</bdi>
    </Link>
  );
}
