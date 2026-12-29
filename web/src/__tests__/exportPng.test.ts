import { beforeEach, describe, expect, it, vi } from "vitest";
import * as htmlToImage from "html-to-image";
import {
  buildExportFilename,
  clearFontEmbedCache,
  exportNodeToPng,
} from "@/lib/exportPng";

vi.mock("html-to-image", () => ({
  toPng: vi
    .fn()
    .mockResolvedValue(
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    ),
  getFontEmbedCSS: vi.fn().mockResolvedValue("/* mock-font-css */"),
}));

describe("exportPng", () => {
  beforeEach(() => {
    clearFontEmbedCache();
    vi.mocked(htmlToImage.toPng).mockClear();
    vi.mocked(htmlToImage.getFontEmbedCSS).mockClear();
  });

  it("builds deterministic filenames across kinds, presets, and locales", () => {
    expect(
      buildExportFilename({
        kind: "match",
        slug: "qsl-2026-27-r01-al-wakrah-qatar-sc",
        preset: "social",
        locale: "ar",
      }),
    ).toBe("qsl-match-qsl-2026-27-r01-al-wakrah-qatar-sc-social-ar.png");

    expect(
      buildExportFilename({
        kind: "compare",
        slug: "al-sadd vs al-duhail",
        preset: "broadcast",
        locale: "fr",
      }),
    ).toBe("qsl-compare-al-sadd-vs-al-duhail-broadcast-fr.png");

    expect(
      buildExportFilename({
        kind: "match",
        slug: "",
        preset: "social",
        locale: "en",
      }),
    ).toBe("qsl-match-unavailable-social-en.png");
  });

  it("waits for document.fonts.ready before calling toPng with exact preset dimensions", async () => {
    const order: string[] = [];
    const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts");

    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: {
        ready: Promise.resolve().then(() => {
          order.push("fonts.ready");
        }),
        load: vi.fn().mockImplementation(async () => {
          order.push("fonts.load");
          return [];
        }),
      },
    });

    vi.mocked(htmlToImage.toPng).mockImplementationOnce(async () => {
      order.push("toPng");
      return "data:image/png;base64,MOCK";
    });

    const node = document.createElement("div");
    const result = await exportNodeToPng(node, {
      preset: "social",
      filename: "test-social-en.png",
      locale: "en",
    });

    expect(order.indexOf("fonts.ready")).toBeGreaterThanOrEqual(0);
    expect(order.indexOf("fonts.ready")).toBeLessThan(order.indexOf("toPng"));
    expect(result).toEqual({
      dataUrl: "data:image/png;base64,MOCK",
      width: 1080,
      height: 1350,
      filename: "test-social-en.png",
    });
    expect(htmlToImage.toPng).toHaveBeenCalledWith(
      node,
      expect.objectContaining({
        width: 1080,
        height: 1350,
        canvasWidth: 1080,
        canvasHeight: 1350,
        pixelRatio: 1,
        backgroundColor: "#FAF8F5",
        fontEmbedCSS: "/* mock-font-css */",
      }),
    );

    if (originalFonts) {
      Object.defineProperty(document, "fonts", originalFonts);
    } else {
      Reflect.deleteProperty(document, "fonts");
    }
  });

  it("works gracefully when document.fonts is unavailable (jsdom fallback) and supports broadcast preset", async () => {
    const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts");
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: undefined,
    });

    const node = document.createElement("div");
    const result = await exportNodeToPng(node, {
      preset: "broadcast",
      filename: "test-broadcast-ar.png",
      locale: "ar",
    });

    expect(result.width).toBe(1920);
    expect(result.height).toBe(1080);
    expect(htmlToImage.toPng).toHaveBeenCalledWith(
      node,
      expect.objectContaining({
        width: 1920,
        height: 1080,
        canvasWidth: 1920,
        canvasHeight: 1080,
      }),
    );

    if (originalFonts) {
      Object.defineProperty(document, "fonts", originalFonts);
    } else {
      Reflect.deleteProperty(document, "fonts");
    }
  });

  it("propagates errors thrown by toPng", async () => {
    vi.mocked(htmlToImage.toPng).mockRejectedValueOnce(new Error("canvas fail"));
    const node = document.createElement("div");
    await expect(
      exportNodeToPng(node, {
        preset: "social",
        filename: "fail.png",
        locale: "fr",
      }),
    ).rejects.toThrow("canvas fail");
  });

  it("builds deterministic matrix filenames and supports 1200x900 matrix preset", async () => {
    const { buildExportFilename, waitForImages } = await import("@/lib/exportPng");
    expect(
      buildExportFilename({
        kind: "matrix",
        slug: "efficiency",
        preset: "matrix",
        locale: "fr",
      }),
    ).toBe("qsl-matrix-efficiency-matrix-fr.png");

    const node = document.createElement("div");
    await expect(waitForImages(node, 50)).resolves.toBeUndefined();
    const res = await exportNodeToPng(node, {
      preset: "matrix",
      filename: "qsl-matrix-efficiency-matrix-fr.png",
      locale: "fr",
    });
    expect(res.width).toBe(1200);
    expect(res.height).toBe(900);
  });

  it("builds deterministic player card filenames and supports 1080x1350 player preset", async () => {
    expect(
      buildExportFilename({
        kind: "player",
        slug: "613844-Akram Afif",
        preset: "player",
        locale: "fr",
      }),
    ).toBe("qsl-player-613844-akram-afif-player-fr.png");

    const node = document.createElement("div");
    const res = await exportNodeToPng(node, {
      preset: "player",
      filename: "qsl-player-613844-akram-afif-player-fr.png",
      locale: "fr",
    });
    expect(res.width).toBe(1080);
    expect(res.height).toBe(1350);
  });

  it("supports transparent TV overlay mode (-tv suffix, omitted backgroundColor, pixelRatio 2) and youth/toty kinds", async () => {
    expect(
      buildExportFilename({
        kind: "youth",
        slug: "qsl-2026-27-u23-observatory",
        preset: "social",
        locale: "ar",
        backgroundMode: "transparent",
      }),
    ).toBe("qsl-youth-qsl-2026-27-u23-observatory-social-tv-ar.png");

    expect(
      buildExportFilename({
        kind: "toty",
        slug: "qsl-2026-27-best-xi",
        preset: "broadcast",
        locale: "en",
        backgroundMode: "paper",
      }),
    ).toBe("qsl-toty-qsl-2026-27-best-xi-broadcast-en.png");

    const node = document.createElement("div");
    await exportNodeToPng(node, {
      preset: "broadcast",
      filename: "qsl-match-test-broadcast-fr-tv.png",
      locale: "fr",
      pixelRatio: 2,
      backgroundMode: "transparent",
    });

    const lastCallOptions = vi.mocked(htmlToImage.toPng).mock.calls.at(-1)?.[1];
    expect(lastCallOptions).toBeDefined();
    expect(lastCallOptions?.pixelRatio).toBe(2);
    expect(lastCallOptions?.backgroundColor).toBeUndefined();
  });
});
