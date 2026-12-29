export {
  EXPORT_PRESETS,
  type ExportBackgroundMode,
  type ExportKind,
  type ExportPresetId,
} from "@/lib/exportPng";

export const STUDIO_COLORS = {
  paper: "#FAF8F5",
  surface: "#FFFFFF",
  elevated: "#F3EFE9",
  border: "#E6E0D8",
  borderStrong: "#D2C9BE",
  ink: "#181414",
  muted: "#5E5552",
  maroon: "#8A1538",
  maroonHover: "#6E102C",
  sand: "#B8935A",
  positive: "#1E6B45",
  negative: "#B42318",
} as const;

export const STUDIO_FONTS = {
  arabic: "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', Tahoma, sans-serif",
  latin: "var(--font-jakarta), 'Plus Jakarta Sans', system-ui, sans-serif",
  serif: "var(--font-newsreader), Georgia, 'Times New Roman', serif",
  mono: "var(--font-jetbrains-mono), 'JetBrains Mono', ui-monospace, monospace",
} as const;

export interface StudioSurfaceTheme {
  isTransparent: boolean;
  rootBg: string;
  panelBg: string;
  subtlePanelBg: string;
  panelBorder: string;
  rootBorder: string;
}

export function getStudioSurfaceTheme(
  backgroundMode: "paper" | "transparent" = "paper",
): StudioSurfaceTheme {
  if (backgroundMode === "transparent") {
    return {
      isTransparent: true,
      rootBg: "transparent",
      panelBg: "rgba(255, 255, 255, 0.94)",
      subtlePanelBg: "rgba(250, 248, 245, 0.92)",
      panelBorder: `1.5px solid ${STUDIO_COLORS.maroon}`,
      rootBorder: `2px solid ${STUDIO_COLORS.maroon}`,
    };
  }
  return {
    isTransparent: false,
    rootBg: STUDIO_COLORS.paper,
    panelBg: STUDIO_COLORS.surface,
    subtlePanelBg: STUDIO_COLORS.paper,
    panelBorder: `1px solid ${STUDIO_COLORS.border}`,
    rootBorder: "none",
  };
}
