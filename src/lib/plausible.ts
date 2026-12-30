import { init, track } from "@plausible-analytics/tracker";
import { chooseHomeVariant, homeVariantProps, isTestPath, onTestAssigned, reportedPath } from "@/lib/homeVariant";

// Cookieless, EU-hosted web analytics (Plausible).
//
// No cookies, no personal data stored, no cross-site tracking, so no consent
// banner is required under GDPR/ePrivacy and the Swiss revFADP. The privacy
// policy discloses it (see LegalInfoDialog, "Cookies & Analytics").
//
// Localhost is ignored by default (captureOnLocalhost: false), so local dev
// and preview builds do not pollute the stats.
//
// IMPORTANT: keep this cookieless. Adding Google Analytics would drag us back
// into needing a consent banner. Custom events are fine as long as their
// properties stay non-personal: page paths, editions, platforms and score
// bands are fine, email addresses and free-text answers are not. The same
// goes for the address of the page: see minimalUrl below.
//
// This is Plausible's official npm tracker. It replaced plausible-tracker
// (deprecated on npm) in October 2026 because only the official one sends the
// "engagement" events behind the dashboard's scroll depth and time on page.

// Pageviews are reported with a trailing slash so that /lighthouse and
// /lighthouse/ do not split into two rows in the dashboard. GitHub Pages
// redirects to the trailing-slash form anyway. Applied to every event,
// engagement events included, so they line up with their pageview.
export const canonicalUrl = (raw: string): string => {
  try {
    const url = new URL(raw);
    if (!url.pathname.endsWith("/")) url.pathname = `${url.pathname}/`;
    return url.toString();
  } catch {
    return raw;
  }
};

// The only query parameters Plausible reads from a page address: the source
// and the campaign of a visit (plausible.io/docs/custom-query-params).
const CAMPAIGN_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "ref",
  "source",
]);

// An address cut down to what Plausible uses: the page, the source and the
// campaign. Every other query parameter goes, and so does the hash.
//
// An address can carry a person. /lighthouse?name=…&email=…&organization=…
// fills the purchase form (useLighthousePage), and until 9 Dec 2026 that
// address went to plausible.io whole, with every event of the page.
//
// - The list says what stays, not what goes, so a parameter that a page starts
//   to read later is kept out without a change here.
// - The hash goes because Plausible drops it on arrival (it keeps it only with
//   hashBasedRouting, which is off). Our own hashes are section ids, but
//   anyone can write a link, so the hash could only ever add a risk.
// - An address that cannot be read is cut at its first "?" or "#".
export const minimalUrl = (raw: string): string => {
  try {
    const url = new URL(raw);
    const kept = new URLSearchParams();
    url.searchParams.forEach((value, key) => {
      if (CAMPAIGN_PARAMS.has(key)) kept.append(key, value);
    });
    url.search = kept.toString();
    url.hash = "";
    return url.toString();
  } catch {
    return raw.split(/[?#]/)[0];
  }
};

// What Plausible gets as the address of an event: without anything personal
// (minimalUrl), in the trailing-slash form, and on the three pages of the A/B
// test under the address of the design the visitor has (/design-b/lighthouse/
// for design B). That is how the dashboard compares the two designs: by page.
// See src/lib/homeVariant.ts.
export const reportedUrl = (raw: string): string => {
  const canonical = canonicalUrl(minimalUrl(raw));
  try {
    const url = new URL(canonical);
    if (!isTestPath(url.pathname)) return canonical;
    const path = reportedPath(url.pathname, chooseHomeVariant());
    if (path === url.pathname) return canonical;
    url.pathname = path;
    return url.toString();
  } catch {
    return canonical;
  }
};

const sameHost = (a: string, b: string): boolean => {
  try {
    return new URL(a).host === new URL(b).host;
  } catch {
    return false;
  }
};

// The referrer of an event. When the visitor came from one of our own pages by
// a plain link (the footer, the navigation), the browser gives that page's
// whole address, query string included, so it gets the same cut as the page
// address. A referrer from another site stays as it is: Plausible needs it for
// the sources, and browsers cut it to the origin by default.
export const reportedReferrer = (
  referrer: string | null | undefined,
  page: string,
): string | null | undefined =>
  referrer && sameHost(referrer, page) ? minimalUrl(referrer) : referrer;

// Analytics must never be able to break the site. The tracker measures
// scroll depth with ResizeObserver, so it only starts where that exists (every
// current browser; not jsdom), and any failure leaves tracking switched off.
let ready = false;
try {
  if (typeof window !== "undefined" && "ResizeObserver" in window) {
    init({
      domain: "letpeople.work",
      // Pageviews follow the SPA's history changes on their own, and the
      // engagement events (scroll depth, time on page) come with them.
      autoCapturePageviews: true,
      // Outbound links and file downloads are tracked by the delegated
      // listener below, which keeps our event names and never blocks
      // target="_blank".
      outboundLinks: false,
      fileDownloads: false,
      // The A/B test of the design: home_variant on every event of a visitor
      // who is in the test, nothing for everyone else (src/lib/homeVariant.ts).
      // Not personal: it says which of two page designs the browser got.
      // Plausible shows custom properties only on its Business plan, so the
      // design is also in the address of the event (reportedUrl).
      customProperties: () => homeVariantProps(),
      // Every event passes here on its way out: pageviews, custom events, and
      // through their pageview the engagement events (the tracker sends those
      // with the address of the last pageview as it left this function).
      transformRequest: (payload) => ({
        ...payload,
        u: reportedUrl(payload.u),
        r: reportedReferrer(payload.r, payload.u),
      }),
    });
    ready = true;
  }
} catch {
  ready = false;
}

const send = (name: string, options: Parameters<typeof track>[1]) => {
  if (!ready) return;
  try {
    track(name, options);
  } catch {
    // Swallowed on purpose: see above.
  }
};

// Once per person in the A/B test, when the design is drawn (homeVariant.ts).
// It goes out with the address of the page, so the goal "Test assigned",
// split by page, counts the people per design (/design-b/... is B). Not
// interactive, so it leaves the bounce rate alone. A draw during the first
// pageview, before this line ran, is delivered now.
onTestAssigned(() => send("Test assigned", { interactive: false }));

const toProps = (props?: Record<string, string | number | boolean>) =>
  props
    ? Object.fromEntries(Object.entries(props).map(([key, value]) => [key, String(value)]))
    : undefined;

export function trackEvent(
  name: string,
  props?: Record<string, string | number | boolean>,
  options?: { interactive?: boolean },
) {
  send(name, { props: toProps(props), interactive: options?.interactive });
}

// Values are lowercased so that "Windows" and "windows" stop showing up as two
// separate rows in the property breakdown.
const norm = (value: string) => value.trim().toLowerCase();

// Fires the "Download" goal, tagged so the dashboard can break it down by
// edition, platform, file format, and where on the site the click happened.
export function trackDownload(data: {
  edition: string;
  platform?: string;
  format?: string;
  source?: string;
}) {
  const props: Record<string, string> = { edition: norm(data.edition) };
  if (data.platform) props.platform = norm(data.platform);
  if (data.format) props.format = norm(data.format).replace(/^\./, "");
  if (data.source) props.source = data.source;
  send("Download", { props });
}

// Outbound links, mailto CTAs and raw file links.
//
// Deliberately our own listener rather than the tracker's outboundLinks
// option: it keeps the event names the dashboard goals already use, and it
// only observes, so target="_blank" links behave exactly as written.
//
// Anchors that already call trackDownload themselves carry
// data-skip-autotrack, so a single click never counts as both "Download" and
// "File Download".
const FILE_PATTERN =
  /\.(pdf|zip|csv|xlsx|docx|pptx|exe|msi|dmg|appimage|mcpb|tar\.gz)$/i;

document.addEventListener(
  "click",
  (event) => {
    const anchor = (event.target as Element | null)?.closest?.("a");
    if (!anchor || anchor.dataset.skipAutotrack !== undefined) return;

    const href = anchor.getAttribute("href") ?? "";
    if (!href) return;

    // Our own contact addresses, never a visitor's. The subject line is
    // dropped so the property report groups all mail clicks per address
    // instead of splintering into one row per subject.
    if (href.toLowerCase().startsWith("mailto:")) {
      const address = decodeURIComponent(href.slice(7)).split("?")[0];
      trackEvent("Email link: Click", { url: address });
      return;
    }
    if (!/^https?:/i.test(anchor.href)) return;

    if (FILE_PATTERN.test(new URL(anchor.href).pathname)) {
      trackEvent("File Download", { url: anchor.href });
    }
    if (anchor.host && anchor.host !== window.location.host) {
      trackEvent("Outbound Link: Click", { url: anchor.href });
    }
  },
  { capture: true },
);

