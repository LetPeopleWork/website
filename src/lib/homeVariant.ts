// A/B test of the design. A is the site as it was, B is "the beam". Peter asked
// for home page B on 7 Dec 2026, to test it against A, and for the Lighthouse
// page and the AI page "the same way" on 8 Dec 2026.
//
// One choice holds for the three pages that have a B design (TEST_PATHS):
//   /            src/features/home-b
//   /lighthouse  src/features/lighthouse-b
//   /ai          src/features/ai-b
// So a visitor never moves between the two designs by following a link. The
// names say "home" because the test started with the home page; the stored key
// and the Plausible property keep those names, so earlier data stays valid.
//
// HOW THE TEST IS SWITCHED
// - HOME_TEST.running = false (now): every visitor gets A. B shows only for a
//   visitor who opens a link with ?home=b (on any page), and stays for that
//   visitor until a link with ?home=a.
// - HOME_TEST.running = true: a new visitor who opens one of the three pages
//   gets A or B by chance (shareB), and keeps it on later visits
//   (localStorage, no cookie, nothing personal).
// - Set it back to false to stop: everyone who got B by chance is on A again.
//
// HOW IT IS MEASURED
// Every Plausible event of a visitor in the test carries the custom property
// home_variant = "a" or "b" (see src/lib/plausible.ts). A visitor who came by
// a ?home= link carries "a-link" or "b-link", so previews and forwarded links
// do not count in the test. Add home_variant as a custom property in the
// Plausible site settings, then filter the goals by it.

export type HomeVariant = "a" | "b";
export type HomeSource = "test" | "link" | "default";
export interface HomeChoice {
  variant: HomeVariant;
  source: HomeSource;
}

export const HOME_TEST = {
  /** false: everyone gets A, and B is reachable only with ?home=b. */
  running: false as boolean,
  /** Share of new visitors who get B while the test runs (0 to 1). */
  shareB: 0.5,
};

export const HOME_VARIANT_PARAM = "home";
export const HOME_VARIANT_STORAGE_KEY = "lpw-home-variant";

const isVariant = (value: string | null | undefined): value is HomeVariant =>
  value === "a" || value === "b";

/** ?home=a or ?home=b in the address; anything else is ignored. */
export const variantFromSearch = (search: string): HomeVariant | undefined => {
  const value = new URLSearchParams(search).get(HOME_VARIANT_PARAM)?.toLowerCase();
  return isVariant(value) ? value : undefined;
};

/** Stored as "a", "b" (by chance) or "a:link", "b:link" (by a link). */
export const parseStoredChoice = (raw: string | null | undefined): HomeChoice | undefined => {
  if (!raw) return undefined;
  const [variant, source] = raw.split(":");
  if (!isVariant(variant)) return undefined;
  if (source === undefined) return { variant, source: "test" };
  return source === "link" ? { variant, source: "link" } : undefined;
};

export interface HomeDecisionInput {
  /** window.location.search */
  search: string;
  /** What localStorage holds, or null. */
  stored: string | null;
  /** True on a page that has a B design: only there a new visitor is assigned. */
  onTestPage: boolean;
  running: boolean;
  shareB: number;
  /** A number from 0 (inclusive) to 1 (exclusive). */
  random: () => number;
}

export interface HomeDecision {
  choice: HomeChoice;
  /** The value to put into localStorage, when the decision is new. */
  store?: string;
}

// The whole rule in one pure function, so it can be tested without a browser.
export const decideHomeVariant = (input: HomeDecisionInput): HomeDecision => {
  const fromLink = variantFromSearch(input.search);
  if (fromLink) {
    return { choice: { variant: fromLink, source: "link" }, store: `${fromLink}:link` };
  }

  const stored = parseStoredChoice(input.stored);
  if (stored?.source === "link") return { choice: stored };
  if (!input.running) return { choice: { variant: "a", source: "default" } };
  if (stored) return { choice: stored };

  // A visitor who has not seen a page with two designs yet is not in the test.
  if (!input.onTestPage) return { choice: { variant: "a", source: "default" } };

  const variant: HomeVariant = input.random() < input.shareB ? "b" : "a";
  return { choice: { variant, source: "test" }, store: variant };
};

/** The pages that have a B design. */
export const TEST_PATHS = ["/", "/lighthouse", "/ai"] as const;

/** True for a page in the test, with or without a slash at the end. */
export const isTestPath = (pathname: string): boolean => {
  const path = pathname.replace(/\/+$/, "") || "/";
  return (TEST_PATHS as readonly string[]).includes(path);
};

const readStored = (): string | null => {
  try {
    return window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY);
  } catch {
    return null;
  }
};

/**
 * The variant for this visitor, decided now if it is new. Safe to call often:
 * the answer comes from localStorage after the first call.
 */
export const chooseHomeVariant = (): HomeChoice => {
  if (typeof window === "undefined") return { variant: "a", source: "default" };
  const { choice, store } = decideHomeVariant({
    search: window.location.search,
    stored: readStored(),
    onTestPage: isTestPath(window.location.pathname),
    running: HOME_TEST.running,
    shareB: HOME_TEST.shareB,
    random: Math.random,
  });
  if (store !== undefined) {
    try {
      window.localStorage.setItem(HOME_VARIANT_STORAGE_KEY, store);
    } catch {
      // Private windows: the choice holds for this page view, which is enough.
    }
  }
  return choice;
};

/** What Plausible gets on every event. Empty for a visitor outside the test. */
export const homeVariantProps = (): Record<string, string> => {
  try {
    const { variant, source } = chooseHomeVariant();
    if (source === "test") return { home_variant: variant };
    if (source === "link") return { home_variant: `${variant}-link` };
    return {};
  } catch {
    return {};
  }
};
