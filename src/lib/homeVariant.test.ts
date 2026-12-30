import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HOME_TEST,
  HOME_VARIANT_STORAGE_KEY,
  chooseHomeVariant,
  decideHomeVariant,
  homeVariantProps,
  isTestPath,
  parseStoredChoice,
  reportedPath,
  variantFromSearch,
  type HomeChoice,
  type HomeDecisionInput,
} from "./homeVariant";

const base: HomeDecisionInput = {
  search: "",
  stored: null,
  onTestPage: true,
  running: false,
  shareB: 0.5,
  random: () => 0.9,
};

describe("home page A/B rule", () => {
  it("gives everyone the current page while the test is off", () => {
    expect(decideHomeVariant(base)).toEqual({ choice: { variant: "a", source: "default" } });
    // Even a visitor who got B by chance earlier is on A again.
    expect(decideHomeVariant({ ...base, stored: "b" }).choice).toEqual({ variant: "a", source: "default" });
  });

  it("shows B through a ?home=b link, test on or off, and remembers it as a link", () => {
    for (const running of [false, true]) {
      expect(decideHomeVariant({ ...base, running, search: "?home=b" })).toEqual({
        choice: { variant: "b", source: "link" },
        store: "b:link",
      });
    }
    expect(decideHomeVariant({ ...base, stored: "b:link" }).choice).toEqual({ variant: "b", source: "link" });
  });

  it("lets a ?home=a link take a visitor back to A", () => {
    expect(decideHomeVariant({ ...base, stored: "b:link", search: "?home=a" })).toEqual({
      choice: { variant: "a", source: "link" },
      store: "a:link",
    });
  });

  it("assigns a new visitor by chance while the test runs, and stores it", () => {
    expect(decideHomeVariant({ ...base, running: true, random: () => 0.49 })).toEqual({
      choice: { variant: "b", source: "test" },
      store: "b",
    });
    expect(decideHomeVariant({ ...base, running: true, random: () => 0.5 })).toEqual({
      choice: { variant: "a", source: "test" },
      store: "a",
    });
  });

  it("keeps the stored variant on later visits and does not draw again", () => {
    const draw = () => {
      throw new Error("must not draw again");
    };
    expect(decideHomeVariant({ ...base, running: true, stored: "b", random: draw })).toEqual({
      choice: { variant: "b", source: "test" },
    });
  });

  it("does not put a visitor into the test before they see a page with two designs", () => {
    expect(decideHomeVariant({ ...base, running: true, onTestPage: false, random: () => 0 })).toEqual({
      choice: { variant: "a", source: "default" },
    });
  });

  it("counts the home page, the Lighthouse page and the AI page as test pages", () => {
    for (const path of ["/", "", "/lighthouse", "/lighthouse/", "/ai", "/ai/"]) expect(isTestPath(path)).toBe(true);
    for (const path of ["/budget", "/lighthouse/x", "/ki-sinnvoll-nutzen", "/aix"]) expect(isTestPath(path)).toBe(false);
  });

  it("respects the share for B", () => {
    expect(decideHomeVariant({ ...base, running: true, shareB: 0, random: () => 0 }).choice.variant).toBe("a");
    expect(decideHomeVariant({ ...base, running: true, shareB: 1, random: () => 0.999 }).choice.variant).toBe("b");
  });

  it("ignores values it does not know", () => {
    expect(variantFromSearch("?home=c")).toBeUndefined();
    expect(variantFromSearch("?home=B")).toBe("b");
    expect(variantFromSearch("?for=team")).toBeUndefined();
    expect(parseStoredChoice("c")).toBeUndefined();
    expect(parseStoredChoice("b:nonsense")).toBeUndefined();
    expect(parseStoredChoice("")).toBeUndefined();
  });
});

describe("the page address that Plausible gets", () => {
  const inTest = (variant: "a" | "b"): HomeChoice => ({ variant, source: "test" });
  const byLink = (variant: "a" | "b"): HomeChoice => ({ variant, source: "link" });

  it.each([
    ["/", "/design-b/"],
    ["/lighthouse/", "/design-b/lighthouse/"],
    ["/ai/", "/design-b/ai/"],
  ])("reports %s of a visitor who got design B as %s", (path, reported) => {
    expect(reportedPath(path, inTest("b"))).toBe(reported);
  });

  it("leaves design A, and a visitor outside the test, at the address of the page", () => {
    expect(reportedPath("/lighthouse/", inTest("a"))).toBe("/lighthouse/");
    expect(reportedPath("/", { variant: "a", source: "default" })).toBe("/");
  });

  it("keeps the previews by ?home= link out of both designs", () => {
    expect(reportedPath("/lighthouse/", byLink("b"))).toBe("/preview-b/lighthouse/");
    expect(reportedPath("/", byLink("a"))).toBe("/preview-a/");
  });

  it("changes no page that has one design", () => {
    expect(reportedPath("/budget/", inTest("b"))).toBe("/budget/");
    expect(reportedPath("/sizing-poker/", byLink("b"))).toBe("/sizing-poker/");
  });
});

describe("home page A/B in the browser", () => {
  const wasRunning = HOME_TEST.running;
  afterEach(() => {
    HOME_TEST.running = wasRunning;
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("runs: half of the new visitors get B (Peter, 9 Dec 2026)", () => {
    expect(HOME_TEST.running).toBe(true);
    expect(HOME_TEST.shareB).toBe(0.5);
  });

  it("gives everyone A, stores nothing and tags nothing once it is switched off", () => {
    HOME_TEST.running = false;
    expect(chooseHomeVariant()).toEqual({ variant: "a", source: "default" });
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBeNull();
    expect(homeVariantProps()).toEqual({});
  });

  it("keeps one design for the page and its events in a browser that refuses storage", async () => {
    // Its own copy of the module, so what it remembers stays out of the other tests.
    vi.resetModules();
    const fresh = await import("./homeVariant");
    fresh.HOME_TEST.running = true;
    const refuse = () => {
      throw new Error("storage is blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
    const random = vi.spyOn(Math, "random").mockReturnValue(0.1);

    expect(fresh.chooseHomeVariant()).toEqual({ variant: "b", source: "test" });
    random.mockReturnValue(0.9); // A new draw would give A.
    expect(fresh.chooseHomeVariant()).toEqual({ variant: "b", source: "test" });
    expect(fresh.homeVariantProps()).toEqual({ home_variant: "b" });

    vi.restoreAllMocks();
  });

  it("stores a link choice and marks its events as a link, not as the test", () => {
    window.history.replaceState(null, "", "/?home=b");
    expect(chooseHomeVariant()).toEqual({ variant: "b", source: "link" });
    window.history.replaceState(null, "", "/lighthouse");
    expect(chooseHomeVariant().variant).toBe("b");
    expect(homeVariantProps()).toEqual({ home_variant: "b-link" });
  });

  it("tags the events of an assigned visitor with the plain variant", () => {
    HOME_TEST.running = true;
    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b");
    expect(homeVariantProps()).toEqual({ home_variant: "b" });
    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "a");
    expect(homeVariantProps()).toEqual({ home_variant: "a" });
  });

  it("assigns on the home page and keeps the choice", () => {
    HOME_TEST.running = true;
    const first = chooseHomeVariant();
    expect(first.source).toBe("test");
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBe(first.variant);
    for (let i = 0; i < 5; i += 1) expect(chooseHomeVariant()).toEqual(first);
  });

  it("assigns a visitor who arrives on the Lighthouse page, and not one on a page with one design", () => {
    HOME_TEST.running = true;
    window.history.replaceState(null, "", "/budget");
    expect(chooseHomeVariant()).toEqual({ variant: "a", source: "default" });
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBeNull();

    window.history.replaceState(null, "", "/lighthouse/");
    const first = chooseHomeVariant();
    expect(first.source).toBe("test");
    window.history.replaceState(null, "", "/ai");
    expect(chooseHomeVariant()).toEqual(first);
  });
});

describe("the event for each new person in the test (Peter, 30 Dec 2026)", () => {
  // Each test gets its own copy of the module, so a draw of one test is not
  // delivered in the next.
  const fresh = async () => {
    vi.resetModules();
    const mod = await import("./homeVariant");
    mod.HOME_TEST.running = true;
    return mod;
  };
  const later = () => new Promise((resolve) => setTimeout(resolve, 0));
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("announces a new draw once, after the call that made it", async () => {
    const mod = await fresh();
    const listener = vi.fn();
    mod.onTestAssigned(listener);

    const first = mod.chooseHomeVariant();
    for (let i = 0; i < 3; i += 1) mod.chooseHomeVariant();
    // Not during the call: the pageview that caused the draw goes out first.
    expect(listener).not.toHaveBeenCalled();
    await later();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(first);
  });

  it("announces nothing for a returning visitor, a ?home= link, a page with one design or a test that is off", async () => {
    const mod = await fresh();
    const listener = vi.fn();
    mod.onTestAssigned(listener);

    window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, "b");
    mod.chooseHomeVariant();
    window.localStorage.clear();

    window.history.replaceState(null, "", "/?home=a");
    mod.chooseHomeVariant();
    window.localStorage.clear();

    window.history.replaceState(null, "", "/budget");
    mod.chooseHomeVariant();

    window.history.replaceState(null, "", "/lighthouse");
    mod.HOME_TEST.running = false;
    mod.chooseHomeVariant();

    await later();
    expect(listener).not.toHaveBeenCalled();
  });

  it("delivers a draw that came before the listener, once", async () => {
    const mod = await fresh();
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    mod.chooseHomeVariant();

    const listener = vi.fn();
    mod.onTestAssigned(listener);
    mod.onTestAssigned(listener);
    await later();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ variant: "b", source: "test" });
  });

  it("announces once per page load in a browser that refuses storage", async () => {
    const mod = await fresh();
    const refuse = () => {
      throw new Error("storage is blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
    const listener = vi.fn();
    mod.onTestAssigned(listener);

    mod.chooseHomeVariant();
    mod.chooseHomeVariant();
    await later();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("keeps the page working when the listener fails", async () => {
    const mod = await fresh();
    mod.onTestAssigned(() => {
      throw new Error("tracker failed");
    });
    expect(() => mod.chooseHomeVariant()).not.toThrow();
    await later();
  });
});
