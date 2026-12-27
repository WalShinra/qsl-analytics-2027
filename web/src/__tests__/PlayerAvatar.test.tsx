import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  getPlayerInitials,
  PlayerAvatar,
} from "@/components/PlayerAvatar";

describe("PlayerAvatar", () => {
  it("computes clean Latin and isolated Arabic initials without joining letters", () => {
    expect(getPlayerInitials("Akram Afif", "أكرم عفيف", "en")).toBe("AA");
    expect(getPlayerInitials("Mohammed Al-Bakri", "محمد البكري", "en")).toBe(
      "MB",
    );
    expect(getPlayerInitials("Mohammed Al-Bakri", "محمد البكري", "ar")).toBe(
      "م ب",
    );
    expect(getPlayerInitials("Rodri", "رودري", "en")).toBe("RO");
  });

  it("renders verified local portrait image and falls back to editorial monogram on error or null", () => {
    const { rerender } = render(
      <PlayerAvatar
        name="Akram Afif"
        nameAr="أكرم عفيف"
        photoUrl="/players/613844.png"
        locale="en"
        size={64}
        category="local"
      />,
    );

    const img = screen.getByRole("img", { name: "Akram Afif" });
    expect(img).toHaveAttribute("src", "/players/613844.png");
    expect(screen.getByTestId("player-avatar")).toHaveAttribute(
      "data-has-photo",
      "true",
    );

    // Simulate missing/broken file -> switches cleanly to monogram
    fireEvent.error(img);
    expect(screen.getByTestId("player-avatar")).toHaveAttribute(
      "data-has-photo",
      "false",
    );
    expect(screen.getByText("AA")).toBeInTheDocument();

    // Explicit null photo_url in Arabic -> renders spaced Arabic monogram
    rerender(
      <PlayerAvatar
        name="Mohammed Al Bakri"
        nameAr="محمد البكري"
        photoUrl={null}
        locale="ar"
        size={48}
        category="local"
      />,
    );
    expect(screen.getByText("م ب")).toBeInTheDocument();
  });
});
