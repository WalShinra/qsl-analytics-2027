import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ClubCrest } from "@/components/ClubCrest";
import type { ClubRef } from "@/lib/types";

const RAYYAN: ClubRef = {
  id: "al-rayyan",
  name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
  short_name: { ar: "ريان", en: "RAY", fr: "RAY" },
};

describe("ClubCrest", () => {
  it("derives /logos/<club_id>.png when logo_url is omitted and loads eagerly", () => {
    render(<ClubCrest club={RAYYAN} locale="fr" size={32} />);
    const img = screen.getByRole("img", { name: "Al-Rayyan" });
    expect(img).toHaveAttribute("src", "/logos/al-rayyan.png");
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).not.toHaveAttribute("crossorigin");
  });

  it("renders visible abbreviation below the crest in FR/EN and AR", () => {
    const { rerender } = render(<ClubCrest club={RAYYAN} locale="en" size={32} abbr="below" />);
    expect(screen.getByText("RAY")).toBeInTheDocument();

    rerender(<ClubCrest club={RAYYAN} locale="ar" size={32} abbr="below" />);
    expect(screen.getByText("ريان")).toBeInTheDocument();
  });

  it("falls back cleanly to SVG shield monogram on image error without duplicating abbr", () => {
    const { container } = render(<ClubCrest club={RAYYAN} locale="fr" size={32} abbr="below" />);
    const img = screen.getByRole("img", { name: "Al-Rayyan" });
    fireEvent.error(img);

    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(screen.getAllByText("RAY")).toHaveLength(1);
    expect(container.querySelector("svg text")).not.toBeInTheDocument();
  });
});
