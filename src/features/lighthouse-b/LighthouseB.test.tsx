import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { trackEvent, trackDownload, invoke } = vi.hoisted(() => ({
  trackEvent: vi.fn(),
  trackDownload: vi.fn(),
  invoke: vi.fn(),
}));
vi.mock("@/lib/plausible", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/plausible")>()),
  trackEvent,
  trackDownload,
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import LighthouseB from "./LighthouseB";
import Lighthouse from "@/pages/Lighthouse";
import { testimonials } from "@/content/testimonials";
import { PRICE_LINE, TIERS, agentSkills, type BulletPart } from "@/features/lighthouse-page/pageData";
import { CALL_LABEL, CALL_URL } from "@/lib/contact";

const show = (element: React.ReactElement, url = "/lighthouse") => {
  window.history.replaceState(null, "", url);
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[url]}>{element}</MemoryRouter>
    </HelmetProvider>,
  );
};
const showB = (url?: string) => show(<LighthouseB />, url);
const byId = (id: string) => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`no element with id "${id}"`);
  return element;
};

// jsdom cannot open a mail program or load another page. The click still
// reaches the page's own handlers; only the jump is stopped.
const stayOnPage = (event: Event) => {
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (link && !link.getAttribute("href")!.startsWith("#")) event.preventDefault();
};

// The parts taken from page A (carousel, reveal on scroll) need these to render.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

// The sections of page A, in its order. Links from other pages point at them.
const SECTION_IDS = [
  "film",
  "lighthouse-overview",
  "first-forecast",
  "reality-check",
  "where-it-runs",
  "lighthouse-testimonials",
  "lighthouse-premium",
  "lighthouse-license",
  "lighthouse-convince",
  "downloads",
  "faq",
  "lighthouse-learn",
  "lighthouse-ai",
  "lighthouse-whats-new",
];
// Page B has the same sections with the same ids. One of them has another
// place: "where it runs" comes after the order form, next to Downloads, so the
// quotes lead into the price and the price is nearer to the top (Peter, 8 Dec
// 2026: "Kommt das mit dem Pricing zu spät?").
const MOVED_ON_B = "where-it-runs";
const withoutMoved = SECTION_IDS.filter((id) => id !== MOVED_ON_B);
const SECTION_IDS_B = [
  ...withoutMoved.slice(0, withoutMoved.indexOf("downloads")),
  MOVED_ON_B,
  ...withoutMoved.slice(withoutMoved.indexOf("downloads")),
];
// Places inside sections that other pages link to.
const ANCHOR_IDS = ["across-tools", "feature-comparison", "lighthouse-trial"];

const bulletText = (parts: readonly BulletPart[]) =>
  parts.map((part) => (typeof part === "string" ? part : "bold" in part ? part.bold : part.link)).join("");

describe("Lighthouse page B (the beam)", () => {
  beforeEach(() => {
    document.addEventListener("click", stayOnPage);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    vi.stubGlobal("IntersectionObserver", NoopObserver);
    vi.stubGlobal("ResizeObserver", NoopObserver);
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    document.removeEventListener("click", stayOnPage);
    vi.unstubAllGlobals();
    trackEvent.mockClear();
    trackDownload.mockClear();
    invoke.mockReset();
    window.history.replaceState(null, "", "/");
  });

  it("opens with the promise, the trial, the free download and the price", () => {
    showB();
    const hero = within(screen.getByTestId("lighthouse-b-hero"));

    expect(hero.getByRole("heading", { level: 1 })).toHaveTextContent("Know how likely your date is before you promise it");
    // The trial is the first button and the download the second, as on home.
    const trial = hero.getByRole("button", { name: "Try Premium free for 30 days" });
    const download = hero.getByRole("button", { name: "Download Lighthouse free" });
    expect(trial.compareDocumentPosition(download) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hero.getByRole("link", { name: "See pricing" })).toHaveAttribute("href", "#lighthouse-premium");
    expect(hero.getByRole("link", { name: "Server, Docker and all downloads" })).toHaveAttribute("href", "#downloads");
    expect(hero.getByText(PRICE_LINE)).toBeInTheDocument();
  });

  it("counts a click on the call link of the first screen", async () => {
    showB();
    const call = within(screen.getByTestId("lighthouse-b-hero")).getByRole("link", { name: CALL_LABEL });

    expect(call).toHaveAttribute("href", CALL_URL);
    await userEvent.click(call);

    expect(trackEvent).toHaveBeenCalledWith("Call link clicked", { source: "lighthouse-hero" });
  });

  it("marks the Lighthouse page in the menu", () => {
    showB();
    const menu = within(screen.getByRole("navigation", { name: "Main" }));

    expect(menu.getByRole("link", { name: "Lighthouse" })).toHaveAttribute("aria-current", "page");
    expect(menu.getByRole("link", { name: "AI" })).not.toHaveAttribute("aria-current");
    // The short way to the price, for the visitor who came to buy.
    expect(menu.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "#lighthouse-premium");
  });

  it("has the price before the hosting details, right after the quotes", () => {
    showB();
    const follows = (first: string, second: string) =>
      byId(first).compareDocumentPosition(byId(second)) & Node.DOCUMENT_POSITION_FOLLOWING;

    expect(follows("lighthouse-testimonials", "lighthouse-premium")).toBeTruthy();
    expect(follows("lighthouse-license", MOVED_ON_B)).toBeTruthy();
    expect(follows(MOVED_ON_B, "downloads")).toBeTruthy();
  });

  it.each([
    ["A", <Lighthouse key="a" />, SECTION_IDS],
    ["B", <LighthouseB key="b" />, SECTION_IDS_B],
  ])("page %s has the same sections with the same ids, in its own order", (_name, element, order) => {
    show(element);
    expect([...order].sort()).toEqual([...SECTION_IDS].sort());
    const sections = order.map(byId);

    sections.slice(1).forEach((section, index) => {
      expect(sections[index].compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
    ANCHOR_IDS.forEach((id) => expect(byId(id)).toBeInTheDocument());
  });

  it.each([
    ["A", <Lighthouse key="a" />],
    ["B", <LighthouseB key="b" />],
  ])("page %s says once, and not as a click, that the visitor got as far as the price", (_name, element) => {
    // An observer that the test can tell what came into view. Like the
    // browser, it says nothing more after disconnect().
    const watched: { target: Element; inView: (yes: boolean) => void }[] = [];
    class Watcher extends NoopObserver {
      private live = true;
      private readonly report: (entries: { isIntersecting: boolean }[]) => void;
      constructor(report: (entries: { isIntersecting: boolean }[]) => void) {
        super();
        this.report = report;
      }
      observe(target?: Element) {
        if (!target) return;
        watched.push({ target, inView: (yes) => this.live && this.report([{ isIntersecting: yes }]) });
      }
      disconnect() {
        this.live = false;
      }
    }
    vi.stubGlobal("IntersectionObserver", Watcher);
    const seen = () => trackEvent.mock.calls.filter(([name]) => name === "Pricing seen");

    show(element);
    const pricing = watched.filter(({ target }) => target.id === "lighthouse-premium");
    expect(pricing).toHaveLength(1);

    pricing[0].inView(false);
    expect(seen()).toEqual([]);

    pricing[0].inView(true);
    pricing[0].inView(true);
    // interactive: false keeps it out of the bounce rate.
    expect(seen()).toEqual([["Pricing seen", undefined, { interactive: false }]]);
  });

  it("uses each id once", () => {
    showB();
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);

    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it.each([
    ["community", "lighthouse-b-tier-community", TIERS.community],
    ["Self-Service", "lighthouse-b-tier-self-service", TIERS.selfService],
    ["Enterprise", "lighthouse-b-tier-enterprise", TIERS.enterprise],
  ])("shows the %s edition with the price and the points of the page data", (_name, testId, tier) => {
    showB();
    const card = screen.getByTestId(testId);

    expect(within(card).getByRole("heading", { name: tier.name })).toBeInTheDocument();
    expect(card).toHaveTextContent(tier.price);
    tier.bullets.forEach((parts) => expect(card).toHaveTextContent(bulletText(parts)));
  });

  it("quotes CHF 2,000 for Self-Service and no old price", () => {
    showB();

    expect(screen.getByTestId("lighthouse-b-tier-self-service")).toHaveTextContent("CHF 2,000");
    expect(screen.getByTestId("lighthouse-b")).not.toHaveTextContent("CHF 999");
  });

  it.each([
    ["the first screen", () => within(screen.getByTestId("lighthouse-b-hero")).getByRole("button", { name: "Try Premium free for 30 days" }), "lighthouse-hero"],
    ["the Self-Service card", () => within(screen.getByTestId("lighthouse-b-tier-self-service")).getByRole("button", { name: /try it free for 30 days/ }), "pricing-card"],
    ["the end of the prices", () => within(byId("lighthouse-trial")).getByRole("button", { name: "Try Premium free for 30 days" }), "comparison"],
  ])("opens the trial request from %s and says which button it was", async (_name, button, source) => {
    showB();

    await userEvent.click(button());

    expect(trackEvent).toHaveBeenCalledWith("Trial dialog opened", { source });
    expect(await screen.findByRole("dialog")).toHaveTextContent("Try Premium free for 30 days");
  });

  it("keeps the full comparison in the page, folded", () => {
    showB();
    const comparison = byId("feature-comparison") as HTMLDetailsElement;

    expect(comparison.tagName).toBe("DETAILS");
    expect(comparison.open).toBe(false);
    expect(comparison.querySelector("table")).not.toBeNull();
  });

  it("starts the purchase with the form data and sends none of it to analytics", async () => {
    invoke.mockResolvedValue({ data: { url: "#to-stripe" }, error: null });
    showB();
    const license = within(byId("lighthouse-license"));
    const buy = license.getByRole("button", { name: /Purchase License Now/ });
    expect(buy).toBeDisabled();

    await userEvent.type(byId("name"), "Ada Lovelace");
    await userEvent.type(byId("email"), "ada@example.com");
    await userEvent.type(byId("organization"), "Engines Ltd");
    await userEvent.click(buy);

    await waitFor(() =>
      expect(invoke).toHaveBeenCalledWith("create-payment", {
        body: {
          name: "Ada Lovelace",
          email: "ada@example.com",
          organization: "Engines Ltd",
          validFrom: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        },
      }),
    );
    await waitFor(() => expect(trackEvent).toHaveBeenCalledWith("Checkout started", { source: "license-purchase" }));
    expect(trackEvent).toHaveBeenCalledWith("Form: Submission", { source: "license-purchase" });
    expect(JSON.stringify(trackEvent.mock.calls)).not.toMatch(/Ada|example\.com|Engines/);
    // It types into the whole form: 0.75 s alone, over 5 s when the machine is
    // busy with the full suite. The longer limit stops a false failure.
  }, 20_000);

  it("fills the form and opens the question from the link", () => {
    showB("/lighthouse?name=Ada&email=ada%40example.com&organization=Engines&validFrom=2027-01-15&question=refine");

    expect(byId("name")).toHaveValue("Ada");
    expect(byId("email")).toHaveValue("ada@example.com");
    expect(byId("organization")).toHaveValue("Engines");
    expect(byId("validFrom")).toHaveTextContent("January 15th, 2027");
    expect(screen.getByRole("tab", { name: /How much should we refine/ })).toHaveAttribute("aria-selected", "true");
  });

  it("confirms the payment after the return from Stripe", () => {
    showB("/lighthouse?payment=success");

    expect(screen.getByRole("dialog")).toHaveTextContent("Upgrade Complete");
    expect(trackEvent).toHaveBeenCalledWith("License purchased", expect.anything());
  });

  it("counts the download of the pitch deck", async () => {
    showB();

    await userEvent.click(within(byId("lighthouse-convince")).getByRole("link", { name: /Pitch Deck \(PDF\)/ }));

    expect(trackDownload).toHaveBeenCalledWith({ edition: "pitch-deck", format: "pdf", source: "convince" });
  });

  it("keeps all quotes in the page and lets a phone visitor ask for the ones a phone holds back", async () => {
    showB();
    const quotes = screen.getByTestId("lighthouse-b-testimonials");
    const held = () => quotes.querySelector(".hb-quotes-short");

    expect(within(quotes).getByTestId("testimonial-grid").children).toHaveLength(testimonials.length);
    expect(held()).not.toBeNull();

    await userEvent.click(within(quotes).getByRole("button", { name: `Show all ${testimonials.length} quotes` }));

    expect(held()).toBeNull();
    expect(within(quotes).queryByRole("button", { name: /Show all/ })).toBeNull();
    // The button is gone, so the place in the page goes to the quotes.
    expect(quotes).toHaveFocus();
  });

  it("shows the three ways to connect an AI assistant and folds the setup details", () => {
    showB();
    const details = screen.getByTestId("lighthouse-b-ai-details") as HTMLDetailsElement;

    expect(details.open).toBe(false);
    ["Shell & Scripts", "Local AI Clients", "Shared & Hosted"].forEach((way) => {
      const heading = within(byId("lighthouse-ai")).getByRole("heading", { name: way });
      expect(details.contains(heading)).toBe(false);
    });
    // Folded, not removed: a search in the page still finds them.
    expect(details).toHaveTextContent("MCPB Bundle");
    expect(details).toHaveTextContent("Agent Skills");
  });

  it("opens the setup details for the link from the AI page, also when it is followed on this page", async () => {
    const { unmount } = showB("/lighthouse#lighthouse-ai");
    expect((screen.getByTestId("lighthouse-b-ai-details") as HTMLDetailsElement).open).toBe(true);
    unmount();

    showB();
    const details = screen.getByTestId("lighthouse-b-ai-details") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    window.history.replaceState(null, "", "/lighthouse#lighthouse-ai");
    window.dispatchEvent(new Event("hashchange"));

    await waitFor(() => expect(details.open).toBe(true));
  });

  it("offers each released agent skill and counts its download", async () => {
    showB("/lighthouse#lighthouse-ai");
    const ai = within(byId("lighthouse-ai"));
    const released = agentSkills.filter((skill) => skill.released);
    expect(released.length).toBeGreaterThan(0);

    for (const skill of released) {
      await userEvent.click(ai.getByRole("link", { name: new RegExp(`Download ${skill.zip.replace(/\./g, "\\.")}`) }));
      expect(trackDownload).toHaveBeenCalledWith({ edition: skill.edition, format: "zip", source: "ai-integration" });
    }
  });

  it("keeps our own backtest story off the page and does not call Lighthouse open source", () => {
    showB();

    expect(screen.getByTestId("lighthouse-b-check")).not.toHaveTextContent(/backtest/i);
    expect(screen.getByTestId("lighthouse-b")).not.toHaveTextContent(/open[- ]source/i);
  });

  it("ends with the site footer", () => {
    showB();

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
