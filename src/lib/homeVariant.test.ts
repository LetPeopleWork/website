import { afterEach, describe, expect, it } from "vitest";
import {
  HOME_TEST,
  HOME_VARIANT_STORAGE_KEY,
  chooseHomeVariant,
  decideHomeVariant,
  homeVariantProps,
  isTestPath,
  parseStoredChoice,
  variantFromSearch,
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

describe("home page A/B in the browser", () => {
  const wasRunning = HOME_TEST.running;
  afterEach(() => {
    HOME_TEST.running = wasRunning;
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("ships switched off: no visitor gets B by chance", () => {
    expect(HOME_TEST.running).toBe(false);
    expect(chooseHomeVariant()).toEqual({ variant: "a", source: "default" });
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBeNull();
    expect(homeVariantProps()).toEqual({});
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
