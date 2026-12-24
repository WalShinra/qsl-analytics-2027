import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/i18n";

function collectLeafEntries(
  obj: unknown,
  prefix = "",
): Array<{ path: string; value: string }> {
  if (typeof obj === "string") {
    return [{ path: prefix, value: obj }];
  }
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) =>
      collectLeafEntries(item, `${prefix}[${idx}]`),
    );
  }
  if (obj && typeof obj === "object") {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectLeafEntries(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [];
}

function collectKeyShape(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) =>
      collectKeyShape(item, `${prefix}[${idx}]`),
    );
  }
  if (obj && typeof obj === "object") {
    return Object.entries(obj as Record<string, unknown>)
      .flatMap(([k, v]) => collectKeyShape(v, prefix ? `${prefix}.${k}` : k))
      .sort();
  }
  return [prefix];
}

const FORBIDDEN_PATTERNS =
  /\b(ETL|JSON|pipeline|Static Export|Zero-backend|fabricated|coerced|data\/raw|web\/public|\.py)\b/i;

describe("Editorial copy style guard", () => {
  it("keeps identical key trees across ar, en, and fr", () => {
    const arKeys = collectKeyShape(DICTIONARIES.ar);
    const enKeys = collectKeyShape(DICTIONARIES.en);
    const frKeys = collectKeyShape(DICTIONARIES.fr);

    expect(enKeys).toEqual(arKeys);
    expect(frKeys).toEqual(arKeys);
  });

  it("forbids em-dashes, double hyphens, and robotic/technical jargon in all locales", () => {
    const violations: string[] = [];

    for (const locale of ["ar", "en", "fr"] as const) {
      for (const { path, value } of collectLeafEntries(DICTIONARIES[locale])) {
        if (value.includes("\u2014")) {
          violations.push(`${locale}.${path}: contains em-dash (${value})`);
        }
        if (value.includes("--")) {
          violations.push(`${locale}.${path}: contains double hyphen (${value})`);
        }
        if (FORBIDDEN_PATTERNS.test(value)) {
          violations.push(`${locale}.${path}: forbidden technical term (${value})`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("matches exact single-line editorial footer copy per locale", () => {
    expect(DICTIONARIES.fr.footer.line).toBe(
      "QSL Analytics · Saison 2026-2027 · Doha Bank Stars League",
    );
    expect(DICTIONARIES.en.footer.line).toBe(
      "QSL Analytics · 2026-2027 Season · Doha Bank Stars League",
    );
    expect(DICTIONARIES.ar.footer.line).toBe(
      "تحليلات دوري نجوم قطر · موسم 2026-2027",
    );
  });

  it("unifies Espoirs U21 across French copy with zero Talentueux occurrences", () => {
    const violations = collectLeafEntries(DICTIONARIES.fr).filter(({ value }) =>
      /alentueu/i.test(value),
    );
    expect(violations).toEqual([]);
  });
});
