import type { Metadata } from "next";
import { CupsOverviewClient } from "@/components/CupsOverviewClient";
import { loadCompetitions } from "@/lib/load-data";

export const metadata: Metadata = {
  title: "QFA Cups · 2026-2027",
  description:
    "Qatar Cup and Amir Cup 2026-2027 knockout brackets, match cards, and individual statistics isolated from the Qatar Stars League.",
};

export default function CupsPage() {
  const data = loadCompetitions();
  return <CupsOverviewClient data={data} />;
}
