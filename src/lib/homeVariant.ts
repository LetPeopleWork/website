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
// THE TEST RUNS since 9 Dec 2026 (Peter: "activate the A/B test", measured
// "for a period of 2 weeks", so to 23 Dec 2026). The first analysis on
// 30 Dec 2026 found too few visitors for a result, and Peter chose to let it
// run longer: planned end 28 Feb 2027, a first look on 31 Jan 2027. It does
// not stop on its own.
//
// HOW THE TEST IS SWITCHED
// - HOME_TEST.running = true (now): a new visitor who opens one of the three
//   pages gets A or B by chance (shareB), and keeps it on later visits
//   (localStorage, no cookie, nothing personal).
// - HOME_TEST.running = false: every visitor gets A, also everyone who got B
//   by chance. B shows only for a visitor who opens a link with ?home=b (on
//   any page), and stays for that visitor until a link with ?home=a.
//
// HOW IT IS MEASURED
// By the page address that Plausible gets (reportedPath below, used in
// src/lib/plausible.ts). Our Plausible plan has no custom properties (they
// need the Business plan), but every plan can filter by page:
//   design A       /                /lighthouse/                /ai/
//   design B       /design-b/       /design-b/lighthouse/       /design-b/ai/
//   ?home= links   /preview-a/...   /preview-b/...   (not part of the test)
// So in the dashboard, filter by page /lighthouse/ and by page
// /design-b/lighthouse/ and compare visitors, bounce rate, time on page,
// scroll depth and the goals. Only the three pages of the test get another
// address; the address in the browser does not change.
//
// Plausible counts a person again on each new day, so its visitors per design
// are visits by day, and a few people who come back often can make one design
// look bigger. So the test also sends the event "Test assigned" once per
// person (per browser), when the design is drawn (onTestAssigned below). The
// goal "Test assigned", split by page, counts the people per design; the
// share of people on B is the check that the split is equal (Peter,
// 30 Dec 2026: "make sure that this is equally distributed").
//
// Every event of a visitor in the test also carries the custom property
// home_variant = "a" or "b" ("a-link" or "b-link" for a ?home= link). It shows
// in Plausible only on the Business plan, with home_variant added in the site
// settings.

export type HomeVariant = "a" | "b";
export type HomeSource = "test" | "link" | "default";
export interface HomeChoice {
  variant: HomeVariant;
  source: HomeSource;
}

export const HOME_TEST = {
  /** false: everyone gets A, and B is reachable only with ?home=b. */
  running: true as boolean,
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

/** The address prefix of a design in Plausible; "" is the page's own address. */
const reportPrefix = ({ variant, source }: HomeChoice): string => {
  if (source === "link") return `/preview-${variant}`;
  if (source === "test" && variant === "b") return "/design-b";
  return "";
};

/**
 * The page address that Plausible gets for a page of the test: design B and
 * the ?home= previews under their own addresses, so the dashboard can compare
 * the designs by page. Every other page keeps its address.
 */
export const reportedPath = (pathname: string, choice: HomeChoice): string => {
  if (!isTestPath(pathname)) return pathname;
  const prefix = reportPrefix(choice);
  return `${prefix}${pathname}`;
};

// A browser that refuses localStorage (storage blocked, some private windows):
// the choice is kept here, so the page and all its events agree until the page
// is loaded again. Without it each question would draw a new design.
let unsaved: string | null = null;

const readStored = (): string | null => {
  try {
    return window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
};

type AssignedListener = (choice: HomeChoice) => void;
let assignedListener: AssignedListener | null = null;
// A draw that came before a listener: within one page load there is at most
// one, because the choice is kept after it (in storage or in `unsaved`).
let pendingAssigned: HomeChoice | null = null;

const announce = (listener: AssignedListener, choice: HomeChoice) => {
  // Later, not now: the draw often happens while the tracker builds the
  // pageview, and the pageview must go out first.
  setTimeout(() => {
    try {
      listener(choice);
    } catch {
      // The test must never break the page.
    }
  }, 0);
};

/**
 * Calls `listener` once for each new visitor that the test assigns (a draw by
 * chance, not a ?home= link, not a returning visitor). A draw that came before
 * the listener is delivered when the listener is set. `null` removes it.
 */
export const onTestAssigned = (listener: AssignedListener | null): void => {
  assignedListener = listener;
  if (listener && pendingAssigned) {
    announce(listener, pendingAssigned);
    pendingAssigned = null;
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
      unsaved = null;
    } catch {
      // No storage: the choice holds until the page is loaded again.
      unsaved = store;
    }
    if (choice.source === "test") {
      if (assignedListener) announce(assignedListener, choice);
      else pendingAssigned = choice;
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
