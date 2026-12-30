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

import { canonicalUrl, minimalUrl, reportedReferrer, reportedUrl, trackDownload, trackEvent } from "./plausible";
import { HOME_TEST, HOME_VARIANT_STORAGE_KEY } from "./homeVariant";

type Transform = (payload: Record<string, string | null>) => { u: string; r?: string | null };

// A link that fills the purchase form of the Lighthouse page (useLighthousePage).
const PREFILLED =
  "https://letpeople.work/lighthouse?name=Ada%20Lovelace&email=ada%40example.com&organization=Engines&validFrom=2027-01-15#lighthouse-license";
const PERSONAL = ["Ada", "Lovelace", "ada%40example.com", "ada@example.com", "example.com", "Engines", "2027-01-15"];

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
      transformRequest({
        n: "pageview",
        u: "https://letpeople.work/lighthouse?for=portfolio&utm_source=newsletter#downloads",
      }).u,
    ).toBe("https://letpeople.work/design-b/lighthouse/?utm_source=newsletter");
    expect(reportedUrl("https://letpeople.work/")).toBe("https://letpeople.work/design-b/");
    // A page with one design keeps its address, also for a visitor on B.
    expect(reportedUrl("https://letpeople.work/budget")).toBe("https://letpeople.work/budget/");

    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "a");
    expect(reportedUrl("https://letpeople.work/ai")).toBe("https://letpeople.work/ai/");

    // A preview by ?home= link is in neither design.
    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b:link");
    expect(reportedUrl("https://letpeople.work/lighthouse/")).toBe("https://letpeople.work/preview-b/lighthouse/");
    // The preview link itself: ?home=b has done its work and does not go out.
    expect(transformRequest({ n: "pageview", u: "https://letpeople.work/lighthouse/?home=b" }).u).toBe(
      "https://letpeople.work/preview-b/lighthouse/",
    );
  });

  it("sends nothing of a prefilled purchase link: no name, email, organization or validFrom", () => {
    const { transformRequest } = initCalls[0][0] as { transformRequest: Transform };
    HOME_TEST.running = true;

    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "a");
    expect(transformRequest({ n: "pageview", u: PREFILLED }).u).toBe("https://letpeople.work/lighthouse/");

    // The same for a custom event, and together with the address of design B.
    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b");
    expect(transformRequest({ n: "Checkout started", u: PREFILLED }).u).toBe(
      "https://letpeople.work/design-b/lighthouse/",
    );

    // Nothing of the person is left anywhere in what goes out, the referrer
    // included (a plain link from the prefilled page to another of our pages).
    const sent = JSON.stringify(
      transformRequest({ n: "pageview", u: PREFILLED, r: PREFILLED, d: "letpeople.work" }),
    );
    for (const value of PERSONAL) expect(sent).not.toContain(value);
  });

  it("keeps the parameters Plausible reads for sources and campaigns, and only those", () => {
    const { transformRequest } = initCalls[0][0] as { transformRequest: Transform };
    const campaign =
      "utm_source=newsletter&utm_medium=email&utm_campaign=year-end&utm_content=button&utm_term=forecast&ref=partner&source=linkedin";

    expect(
      transformRequest({ n: "pageview", u: `https://letpeople.work/budget?email=ada%40example.com&${campaign}&token=abc` }).u,
    ).toBe(`https://letpeople.work/budget/?${campaign}`);

    // Not a list of forbidden names: whatever is not on the list goes.
    expect(minimalUrl("https://letpeople.work/sizing-poker/?anything=1&UTM_SOURCE=x&e-mail=ada%40example.com")).toBe(
      "https://letpeople.work/sizing-poker/",
    );
    // The hash goes too; Plausible does not use it without hash-based routing.
    expect(minimalUrl("https://letpeople.work/ai/?ref=partner#email=ada@example.com")).toBe(
      "https://letpeople.work/ai/?ref=partner",
    );
    // An address that cannot be read is cut where the query or the hash starts.
    expect(minimalUrl("not an address?email=ada%40example.com#x")).toBe("not an address");
  });

  it("cuts the referrer the same way when it is one of our own pages, and leaves other sites alone", () => {
    const { transformRequest } = initCalls[0][0] as { transformRequest: Transform };
    const page = "https://letpeople.work/sizing-poker";

    expect(transformRequest({ n: "pageview", u: page, r: PREFILLED }).r).toBe("https://letpeople.work/lighthouse");
    expect(reportedReferrer("https://letpeople.work/budget?utm_source=newsletter&name=Ada", page)).toBe(
      "https://letpeople.work/budget?utm_source=newsletter",
    );
    expect(transformRequest({ n: "pageview", u: page, r: "https://www.google.com/search?q=flow+metrics" }).r).toBe(
      "https://www.google.com/search?q=flow+metrics",
    );
    expect(transformRequest({ n: "pageview", u: page, r: null }).r).toBeNull();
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

  it("sends 'Test assigned' once for a new person in the A/B test, not interactive, under the design's address", async () => {
    const later = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { transformRequest } = initCalls[0][0] as { transformRequest: Transform };
    HOME_TEST.running = true;
    await later();
    track.mockClear();

    const random = vi.spyOn(Math, "random").mockReturnValue(0.1);
    window.history.replaceState(null, "", "/lighthouse");
    // The draw happens while the first pageview is built.
    expect(transformRequest({ n: "pageview", u: "https://letpeople.work/lighthouse" }).u).toBe(
      "https://letpeople.work/design-b/lighthouse/",
    );
    reportedUrl("https://letpeople.work/lighthouse");
    await later();
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("Test assigned", { interactive: false });
    // The event itself goes out under the address of design B.
    expect(transformRequest({ n: "Test assigned", u: "https://letpeople.work/lighthouse" }).u).toBe(
      "https://letpeople.work/design-b/lighthouse/",
    );

    // Later events of the same person: the choice is stored, so no second event.
    track.mockClear();
    reportedUrl("https://letpeople.work/");
    await later();
    expect(track).not.toHaveBeenCalled();

    random.mockRestore();
    window.history.replaceState(null, "", "/");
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
