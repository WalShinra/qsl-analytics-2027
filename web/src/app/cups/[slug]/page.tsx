import type { Metadata } from "next";
import { CupDetailClient } from "@/components/CupDetailClient";
import { loadCompetitions, loadCup } from "@/lib/load-data";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ slug: string }> {
  const index = loadCompetitions();
  const slugs = new Set<string>(["qatar-cup", "amir-cup"]);
  for (const comp of index.competitions) {
    slugs.add(comp.id);
  }
  return Array.from(slugs).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cup = loadCup(slug);
  if (!cup) {
    return {
      title: "QFA Cup · 2026-2027",
      description:
        "QFA cup knockout bracket and match cards for the 2026-2027 season.",
    };
  }
  return {
    title: `${cup.name.en} · ${cup.season}`,
    description: `${cup.name.en} (${cup.season}): knockout bracket, results, and match records.`,
  };
}

export default async function CupDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cup = loadCup(slug);
  const allCups = loadCompetitions().competitions;
  return <CupDetailClient cup={cup} allCups={allCups} />;
}
