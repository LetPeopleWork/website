import { prices } from "@/lib/pricing";
import { findPath, lighthouseHref } from "@/features/paths/paths";

// Words and data for home page B. Everything here is copy that is already on
// the site (home page A, /lighthouse, /budget), some of it shortened. Where a
// line is new, the comment says so. Rules: src/lib/pricing.json holds the
// prices; never name features of the paid editions from memory.

// Home page A, first sentence kept, second one shortened.
export const HERO_SUB =
  "Every guess that slips costs you a little more trust. Lighthouse tells you how likely each date is.";

// /lighthouse, under its first buttons: the same line, from the same place.
export { PRICE_LINE } from "@/features/lighthouse-page/pageData";

// Home page A (LighthouseSection), each one shortened.
export const STEPS = [
  {
    number: "01",
    title: "Connect your tracker",
    text: "Point it at Jira, Azure DevOps, Linear or ServiceNow. A Jira behind a firewall is no problem.",
  },
  {
    number: "02",
    title: "See where work gets stuck",
    text: "Cycle time, WIP, throughput and work item age, with red, amber or green on every widget.",
  },
  {
    number: "03",
    title: "Forecast from what you finish",
    text: "You get something like “50% by 14 March, 85% by 28 March”.",
  },
] as const;

// The same demo forecast as the product screenshot (public/lighthouse-forecast-panel.png).
export const FORECAST_ROWS = [
  { date: "10/16/2026", likely: 95 },
  { date: "10/13/2026", likely: 85 },
  { date: "10/10/2026", likely: 70 },
  { date: "10/8/2026", likely: 50 },
] as const;
/** The row the light falls on: the date to promise. */
export const FORECAST_LIT = 85;

// The situation text of the chip "I look after several teams" on home page A,
// without its third sentence ("Taking the slowest team's date flatters you
// every time."). It is one quiet line under the forecast: first the answer for
// one team, then the same for several. As a block of its own under the three
// steps it asked a second question before the first one had its answer, next
// to a picture of a one-team forecast (Peter, 8 Dec 2026: "noch nicht gut").
const portfolio = findPath("portfolio");
export const SEVERAL_TEAMS = {
  lead: "Three teams on one feature?",
  text: "Lighthouse combines their three forecasts into one. The delivery timeline then shows which features miss the release, early enough to cut scope.",
  linkLabel: portfolio?.linkLabel ?? "See the delivery timeline",
  href: portfolio ? lighthouseHref(portfolio) : "/lighthouse",
} as const;

/**
 * The marked phrase of a customer quote, shown on its own. An ellipsis says
 * where words of the quote are left out, so the short form stays honest.
 */
export const shortQuote = ({ quote, highlight }: { quote: string; highlight: string }): string => {
  const at = quote.indexOf(highlight);
  if (at < 0) return quote;
  const startsSentence = at === 0 || /[.!?]\s$/.test(quote.slice(0, at));
  const rest = quote.slice(at + highlight.length);
  const end = /^[.!?]/.test(rest) ? rest[0] : rest.trim() === "" ? "" : " …";
  return `${startsSentence ? "" : "… "}${highlight}${end}`;
};

export const LICENSING_MAIL = "licensing@letpeople.work";

// /budget, "For whoever signs it off". The last answer drops "before the year
// ends", because this page stays after the season.
export const ANSWERS = [
  {
    question: "What is it?",
    answer:
      "Lighthouse looks at what your teams have finished in Jira, Azure DevOps, Linear or ServiceNow and shows how likely each delivery date is. Nobody has to estimate in story points for it.",
  },
  {
    question: "What does it cost?",
    answer: `${prices.selfService} for 365 days. One license covers as many teams, portfolios and deliveries as your organization has.`,
  },
  {
    question: "Where does it run?",
    answer:
      "On your own systems, as a desktop app, a Docker container or on Kubernetes. Your work items stay on your systems.",
  },
  {
    question: "How do we buy it?",
    answer: "By card through Stripe, on this site. If you need an invoice or a PO number, write to",
    mail: LICENSING_MAIL,
  },
] as const;

// The mail draft behind "Send this page to whoever holds the budget". It is the
// draft of /budget without the year-end sentence. The link carries ?home=b, so
// the person who gets it sees this page and its answers, not page A.
export const SIGN_OFF_ID = "sign-off";
const FORWARD_LINK = `https://letpeople.work/?home=b#${SIGN_OFF_ID}`;
const FORWARD_SUBJECT = `A year of Lighthouse for ${prices.selfService}`;
const FORWARD_BODY = [
  "Hi,",
  "",
  `Lighthouse costs ${prices.selfService} for 365 days, and one license covers all our teams.`,
  "It forecasts delivery dates from the work we have already finished in our tracker, and it runs on our own systems.",
  "",
  `The short version: ${FORWARD_LINK}`,
  "",
  "Can we talk about it this week?",
].join("\n");
export const FORWARD_URL = `mailto:?subject=${encodeURIComponent(FORWARD_SUBJECT)}&body=${encodeURIComponent(FORWARD_BODY)}`;

// The founders' own sentences, word for word from their bios
// (src/content/founders.json), and where to crop each photo.
export const FOUNDER_LINES: Record<string, { line: string; position: string; tilt: number }> = {
  "Peter.png": { line: "We just need to let them work.", position: "35% 20%", tilt: -3 },
  "Benji.png": {
    line: "Work can be creative and fun when we reduce waste and focus on delivering value.",
    position: "30% 25%",
    tilt: 3,
  },
};
