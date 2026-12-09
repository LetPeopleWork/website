import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { init, initCalls, track } = vi.hoisted(() => {
  // jsdom has no ResizeObserver; the wrapper only starts the tracker where it exists.
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  // The wrapper calls init() once, when the module loads. Those calls are kept
  // outside the mock: vitest 5 resets mock state before each test.
  const initCalls: unknown[][] = [];
  return { init: vi.fn((...args: unknown[]) => void initCalls.push(args)), initCalls, track: vi.fn() };
});
vi.mock("@plausible-analytics/tracker", () => ({ init, track }));

import { canonicalUrl, reportedUrl, trackDownload, trackEvent } from "./plausible";
import { HOME_TEST, HOME_VARIANT_STORAGE_KEY } from "./homeVariant";

type Transform = (payload: Record<string, string>) => { u: string };

describe("analytics wrapper", () => {
  const wasRunning = HOME_TEST.running;
  beforeEach(() => track.mockClear());
  afterEach(() => {
    HOME_TEST.running = wasRunning;
    window.localStorage.clear();
  });

  it("initialises the official tracker once, with automatic pageviews and engagement", () => {
    expect(initCalls).toHaveLength(1);
    expect(initCalls[0][0]).toEqual(
      expect.objectContaining({ domain: "letpeople.work", autoCapturePageviews: true }),
    );
  });

  it("reports every URL with a trailing slash so one page is one dashboard row", () => {
    expect(canonicalUrl("https://letpeople.work/lighthouse")).toBe("https://letpeople.work/lighthouse/");
    expect(canonicalUrl("https://letpeople.work/lighthouse/?for=portfolio#pricing")).toBe(
      "https://letpeople.work/lighthouse/?for=portfolio#pricing",
    );
    expect(canonicalUrl("https://letpeople.work/")).toBe("https://letpeople.work/");
  });

  it("applies the canonical URL to outgoing events, engagement included", () => {
    const { transformRequest } = initCalls[0][0] as { transformRequest: Transform };
    expect(
      transformRequest({ n: "engagement", u: "https://letpeople.work/sizing-poker", d: "letpeople.work" }).u,
    ).toBe("https://letpeople.work/sizing-poker/");
  });

  it("reports a page of the A/B test under the address of the design the visitor has", () => {
    const { transformRequest } = initCalls[0][0] as { transformRequest: Transform };
    HOME_TEST.running = true;

    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b");
    expect(
      transformRequest({ n: "pageview", u: "https://letpeople.work/lighthouse?for=portfolio#downloads" }).u,
    ).toBe("https://letpeople.work/design-b/lighthouse/?for=portfolio#downloads");
    expect(reportedUrl("https://letpeople.work/")).toBe("https://letpeople.work/design-b/");
    // A page with one design keeps its address, also for a visitor on B.
    expect(reportedUrl("https://letpeople.work/budget")).toBe("https://letpeople.work/budget/");

    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "a");
    expect(reportedUrl("https://letpeople.work/ai")).toBe("https://letpeople.work/ai/");

    // A preview by ?home= link is in neither design.
    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b:link");
    expect(reportedUrl("https://letpeople.work/lighthouse/")).toBe("https://letpeople.work/preview-b/lighthouse/");
  });

  it("reports every page under its own address once the test is switched off", () => {
    HOME_TEST.running = false;
    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b");

    expect(reportedUrl("https://letpeople.work/lighthouse")).toBe("https://letpeople.work/lighthouse/");
  });

  it("sends custom event properties as strings, as the tracker requires", () => {
    trackEvent("Path chosen", { path: "portfolio", step: 2, first: true });
    expect(track).toHaveBeenCalledWith("Path chosen", {
      props: { path: "portfolio", step: "2", first: "true" },
      interactive: undefined,
    });
  });

  it("can mark an event as non-interactive so it does not affect bounce rate", () => {
    trackEvent("Section viewed", { section: "pricing" }, { interactive: false });
    expect(track).toHaveBeenCalledWith("Section viewed", {
      props: { section: "pricing" },
      interactive: false,
    });
  });

  it("normalises download properties", () => {
    trackDownload({ edition: "Standalone", platform: "Windows", format: ".EXE", source: "hero" });
    expect(track).toHaveBeenCalledWith("Download", {
      props: { edition: "standalone", platform: "windows", format: "exe", source: "hero" },
    });
  });
});

describe("analytics wrapper without a browser that supports it", () => {
  it("does not start the tracker and never throws", async () => {
    vi.resetModules();
    const saved = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    init.mockClear();
    track.mockClear();
    const mod = await import("./plausible");
    expect(init).not.toHaveBeenCalled();
    expect(() => mod.trackEvent("Anything")).not.toThrow();
    expect(track).not.toHaveBeenCalled();
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = saved;
  });
});
