import { MethodologyClient } from "@/components/MethodologyClient";
import { loadClubs, loadStandings } from "@/lib/load-data";

export default function MethodologyPage() {
  const standings = loadStandings();
  const clubs = loadClubs();

  return (
    <MethodologyClient
      season={standings.season}
      league={standings.league}
      qfaRule={clubs.qfa_quota_rule}
      matchesFinished={standings.matches_finished}
      matchesWithXg={standings.matches_with_xg}
      generatedAt={standings.generated_at}
      modelValidation={standings.model_validation ?? null}
    />
  );
}
