import * as htmlToImage from "html-to-image";
import type { Locale } from "@/lib/types";

export const EXPORT_PRESETS = {
  social: { width: 1080, height: 1350 },
  broadcast: { width: 1920, height: 1080 },
  lineup: { width: 1080, height: 1350 },
  matrix: { width: 1200, height: 900 },
  player: { width: 1080, height: 1350 },
} as const;

export type ExportPresetId = keyof typeof EXPORT_PRESETS;
export type ExportBackgroundMode = "paper" | "transparent";
export type ExportKind =
  | "match"
  | "compare"
  | "matrix"
  | "player"
  | "youth"
  | "toty";

export interface ExportPngOptions {
  preset: ExportPresetId;
  filename: string;
  locale: Locale;
  backgroundColor?: string;
  backgroundMode?: ExportBackgroundMode;
  pixelRatio?: number;
}

export interface ExportPngResult {
  dataUrl: string;
  width: number;
  height: number;
  filename: string;
}

export interface StudioFontFamilies {
  bodyFont: string;
  serifFont: string;
  monoFont: string;
  arabicFont: string;
  latinFont: string;
}

const fontEmbedCache = new Map<Locale, string>();

export function buildExportFilename(params: {
  kind: ExportKind;
  slug: string;
  preset: ExportPresetId;
  locale: Locale;
  backgroundMode?: ExportBackgroundMode;
}): string {
  const safeSlug = params.slug
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const bgSuffix = params.backgroundMode === "transparent" ? "-tv" : "";
  return `qsl-${params.kind}-${safeSlug || "unavailable"}-${params.preset}${bgSuffix}-${params.locale}.png`;
}

function getCssFontFamily(varName: string, fallback: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback;
  }
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  return value ? `${value}, ${fallback}` : fallback;
}

export function resolveStudioFonts(locale: Locale): StudioFontFamilies {
  const arabicFont = getCssFontFamily(
    "--font-ibm-arabic",
    "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif",
  );
  const latinFont = getCssFontFamily(
    "--font-jakarta",
    "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  );
  const serifFont = getCssFontFamily(
    "--font-newsreader",
    "Georgia, 'Times New Roman', serif",
  );
  const monoFont = getCssFontFamily(
    "--font-jetbrains-mono",
    "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  );
  return {
    bodyFont: locale === "ar" ? arabicFont : latinFont,
    serifFont: locale === "ar" ? arabicFont : serifFont,
    monoFont,
    arabicFont,
    latinFont,
  };
}

export async function ensureFontsReady(locale: Locale): Promise<void> {
  if (
    typeof document === "undefined" ||
    !("fonts" in document) ||
    !document.fonts
  ) {
    return;
  }
  try {
    await document.fonts.ready;
    const { bodyFont, serifFont, monoFont } = resolveStudioFonts(locale);
    const primaryFamily =
      bodyFont.split(",")[0]?.trim() ||
      (locale === "ar" ? "IBM Plex Sans Arabic" : "Plus Jakarta Sans");
    const serifFamily =
      serifFont.split(",")[0]?.trim() ||
      (locale === "ar" ? "IBM Plex Sans Arabic" : "Newsreader");
    const monoFamily = monoFont.split(",")[0]?.trim() || "JetBrains Mono";

    const sampleText =
      locale === "ar"
        ? "السد الدحيل دوري نجوم قطر 2026"
        : "QSL Analytics Hub 2026";
    const loaders = [
      document.fonts.load(`400 24px ${primaryFamily}`, sampleText),
      document.fonts.load(`600 28px ${primaryFamily}`, sampleText),
      document.fonts.load(`700 42px ${primaryFamily}`, sampleText),
      document.fonts.load(`700 48px ${monoFamily}`, "0123456789+-.%–"),
    ];
    if (locale !== "ar") {
      loaders.push(document.fonts.load(`600 36px ${serifFamily}`, sampleText));
    }
    await Promise.allSettled(loaders);
    await document.fonts.ready;
  } catch {
    // Graceful no-op in headless/test environments without full Font Loading API.
  }
}

async function waitForAnimationFrames(count = 2): Promise<void> {
  if (
    typeof window === "undefined" ||
    typeof window.requestAnimationFrame !== "function"
  ) {
    return;
  }
  for (let i = 0; i < count; i += 1) {
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => resolve()),
    );
  }
}

async function getCachedFontEmbedCss(
  node: HTMLElement,
  locale: Locale,
): Promise<string | undefined> {
  const cached = fontEmbedCache.get(locale);
  if (cached) {
    return cached;
  }
  if (typeof htmlToImage.getFontEmbedCSS !== "function") {
    return undefined;
  }
  try {
    const css = await htmlToImage.getFontEmbedCSS(node);
    if (css) {
      fontEmbedCache.set(locale, css);
      return css;
    }
  } catch {
    // Proceed without embedded CSS if cross-origin/test environment blocks font reading.
  }
  return undefined;
}

function triggerDownload(dataUrl: string, filename: string): void {
  if (typeof document === "undefined") return;
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function clearFontEmbedCache(): void {
  fontEmbedCache.clear();
}

export async function waitForImages(
  node: HTMLElement,
  timeoutMs = 2000,
): Promise<void> {
  if (typeof node?.querySelectorAll !== "function") {
    return;
  }
  const images = Array.from(node.querySelectorAll("img"));
  if (images.length === 0) {
    return;
  }
  // In jsdom, <img> never initiates network loads or emits load/error events.
  if (
    typeof navigator !== "undefined" &&
    /jsdom/i.test(navigator.userAgent)
  ) {
    return;
  }

  const waitOne = (img: HTMLImageElement) =>
    new Promise<void>((resolve) => {
      if (img.complete) {
        if (typeof img.decode === "function" && img.naturalWidth > 0) {
          img.decode().then(() => resolve(), () => resolve());
        } else {
          resolve();
        }
        return;
      }
      const onDone = () => {
        img.removeEventListener("load", onDone);
        img.removeEventListener("error", onDone);
        resolve();
      };
      img.addEventListener("load", onDone, { once: true });
      img.addEventListener("error", onDone, { once: true });
    });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });

  try {
    await Promise.race([Promise.allSettled(images.map(waitOne)), timeout]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function exportNodeToPng(
  node: HTMLElement,
  options: ExportPngOptions,
): Promise<ExportPngResult> {
  const {
    preset,
    filename,
    locale,
    backgroundColor,
    backgroundMode = "paper",
    pixelRatio = 1,
  } = options;
  const { width, height } = EXPORT_PRESETS[preset];
  const isTransparent =
    backgroundMode === "transparent" || backgroundColor === "transparent";
  const resolvedBg = isTransparent
    ? undefined
    : backgroundColor ?? "#FAF8F5";

  await ensureFontsReady(locale);
  await waitForImages(node);
  await waitForAnimationFrames(2);

  const fontEmbedCSS = await getCachedFontEmbedCss(node, locale);

  const dataUrl = await htmlToImage.toPng(node, {
    width,
    height,
    canvasWidth: width,
    canvasHeight: height,
    pixelRatio,
    cacheBust: true,
    ...(resolvedBg !== undefined ? { backgroundColor: resolvedBg } : {}),
    ...(fontEmbedCSS ? { fontEmbedCSS } : {}),
    style: {
      transform: "scale(1)",
      transformOrigin: "top left",
      margin: "0",
    },
  });

  triggerDownload(dataUrl, filename);

  return {
    dataUrl,
    width,
    height,
    filename,
  };
}
