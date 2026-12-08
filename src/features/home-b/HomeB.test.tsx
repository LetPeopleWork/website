import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/plausible", () => ({ trackEvent, trackDownload: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

import HomeB from "./HomeB";
import { NAV_LINKS } from "@/features/beam/nav";
import { shortQuote } from "./copy";
import { friends } from "@/content/friends";
import { testimonials } from "@/content/testimonials";
import { CALL_LABEL, CALL_URL } from "@/lib/contact";
import { prices } from "@/lib/pricing";

const renderPage = () =>
  render(
    <MemoryRouter>
      <HomeB />
    </MemoryRouter>,
  );

// jsdom cannot open a mail program. The click still reaches the page's own
// handlers; only the jump to the mail draft is stopped.
const stayOnPage = (event: Event) => {
  if ((event.target as Element | null)?.closest?.('a[href^="mailto:"]')) event.preventDefault();
};

describe("home page B (the beam)", () => {
  beforeEach(() => {
    document.addEventListener("click", stayOnPage);
  });
  afterEach(() => {
    document.removeEventListener("click", stayOnPage);
    trackEvent.mockClear();
  });

  it("opens on the visitor's question with the two actions of page A, the trial first", () => {
    renderPage();
    const hero = within(screen.getByTestId("home-b-hero"));
    expect(hero.getByRole("heading", { level: 1 })).toHaveTextContent("When will it be done?");
    expect(hero.getByTestId("home-b-subhead")).toHaveTextContent(/how likely each date is/);
    const free = hero.getByRole("link", { name: /Get Lighthouse free/ });
    const trial = hero.getByRole("button", { name: "Try Premium free for 30 days" });
    expect(free).toHaveAttribute("href", "/lighthouse");
    expect(hero.getByText(new RegExp(`Self-Service is ${prices.selfService} a year`))).toBeInTheDocument();
    // The trial is the main action, so it comes first (Peter, 8 Dec 2026).
    expect(trial.compareDocumentPosition(free) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("has the menu of the design, and a menu button that says whether it is open", async () => {
    renderPage();
    const menu = within(screen.getByRole("navigation", { name: "Main" }));
    for (const link of NAV_LINKS) {
      for (const found of menu.getAllByRole("link", { name: link.name })) {
        expect(found).toHaveAttribute("href", link.to);
      }
    }
    // The short way to the price: on this page, its own pricing section.
    for (const found of menu.getAllByRole("link", { name: "Pricing" })) {
      expect(found).toHaveAttribute("href", "#pricing");
    }
    expect(document.getElementById("pricing")).not.toBeNull();
    const toggle = menu.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(menu.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  });

  it.each([
    ["home-b-hero", /Try Premium free for 30 days/, "hero"],
    ["home-b-pricing", /try it free for 30 days/, "home-pricing"],
    ["home-b-closing", /Try Premium free for 30 days/, "home-closing"],
  ])("opens the trial dialog from %s and counts it as %s → source", async (section, name, source) => {
    renderPage();
    expect(screen.queryByTestId("trial-dialog")).toBeNull();
    await userEvent.click(within(screen.getByTestId(section)).getByRole("button", { name }));
    expect(trackEvent).toHaveBeenCalledWith("Trial dialog opened", { source });
    expect(screen.getByTestId("trial-dialog")).toBeInTheDocument();
  });

  it("shows the customers' own words, and says where words are left out", () => {
    renderPage();
    const strip = screen.getByTestId("home-b-results");
    for (const testimonial of testimonials.slice(0, 3)) {
      expect(testimonial.quote).toContain(testimonial.highlight);
      expect(strip).toHaveTextContent(shortQuote(testimonial));
      expect(strip).toHaveTextContent(testimonial.author);
    }
  });

  it("takes every price from the price list and sends each edition to its place", async () => {
    renderPage();
    const selfService = within(screen.getByTestId("home-b-tier-self-service"));
    expect(selfService.getByText(prices.selfService)).toBeInTheDocument();
    expect(selfService.getByRole("link", { name: /Get Self-Service/ })).toHaveAttribute("href", "/lighthouse#lighthouse-license");

    const community = within(screen.getByTestId("home-b-tier-community"));
    expect(community.getByRole("link", { name: "Download free" })).toHaveAttribute("href", "/lighthouse#downloads");

    const enterprise = within(screen.getByTestId("home-b-tier-enterprise"));
    expect(enterprise.getByText(prices.enterprise)).toBeInTheDocument();
    const talk = enterprise.getByRole("link", { name: "Talk to us" });
    expect(talk).toHaveAttribute("href", expect.stringContaining("mailto:licensing@letpeople.work"));

    await userEvent.click(talk);
    expect(trackEvent).toHaveBeenCalledWith("Home pricing click", { edition: "enterprise" });
  });

  it("answers the person who signs it off and offers a mail draft that leads back to this page", async () => {
    renderPage();
    const signOff = within(screen.getByTestId("home-b-signoff"));
    for (const question of ["What is it?", "What does it cost?", "Where does it run?", "How do we buy it?"]) {
      expect(signOff.getByText(question)).toBeInTheDocument();
    }
    expect(signOff.getByText(new RegExp(`${prices.selfService} for 365 days`))).toBeInTheDocument();

    const forward = signOff.getByRole("link", { name: "Send this page to whoever holds the budget" });
    const href = forward.getAttribute("href")!;
    expect(href.startsWith("mailto:?subject=")).toBe(true);
    const draft = decodeURIComponent(href);
    expect(draft).toContain(prices.selfService);
    expect(draft).toContain("https://letpeople.work/?home=b#sign-off");
    expect(document.getElementById("sign-off")).not.toBeNull();
    // Not counted a second time by the general mail-link counter.
    expect(forward).toHaveAttribute("data-skip-autotrack");

    await userEvent.click(forward);
    expect(trackEvent).toHaveBeenCalledWith("Home sign-off", { action: "forward" });
  });

  it("shows the product itself, and keeps our own backtest story off the page", () => {
    renderPage();
    expect(screen.getByAltText(/^Forecast Reality Check/).getAttribute("src")).toContain("realitycheck.png");
    const forecast = screen.getByTestId("home-b-forecast");
    expect(forecast).toHaveTextContent("85% likely");
    expect(forecast).toHaveTextContent("Not a crystal ball");

    // Several teams: one line under the forecast, not a block before it.
    const several = within(forecast).getByTestId("home-b-several-teams");
    expect(several).toHaveTextContent("Three teams on one feature? Lighthouse combines their three forecasts into one.");
    expect(within(forecast).getByRole("link", { name: /delivery timeline/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/lighthouse"),
    );
    expect(document.getElementById("lighthouse")).not.toHaveTextContent("Three teams");

    const page = screen.getByTestId("home-b");
    expect(page).not.toHaveTextContent(/backtest/i);
    expect(page).not.toHaveTextContent(/open[ -]source|MIT licen/i);
  });

  it("shows every partner of page A with logo, place, text and a link to them", () => {
    renderPage();
    const section = within(screen.getByTestId("home-b-friends"));
    expect(section.getByRole("heading", { level: 2 })).toHaveTextContent("People we like to work with");
    expect(section.getAllByRole("listitem")).toHaveLength(friends.length);
    for (const friend of friends) {
      expect(section.getByAltText(friend.alt)).toHaveAttribute("src", friend.image);
      expect(section.getByText(friend.location)).toBeInTheDocument();
      expect(section.getByText(friend.description)).toBeInTheDocument();
      const link = section.getByRole("link", { name: friend.link.label });
      expect(link).toHaveAttribute("href", friend.link.href);
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("closes with the offer of page A and the call by email", async () => {
    renderPage();
    const closing = within(screen.getByTestId("home-b-closing"));
    expect(closing.getByRole("link", { name: /Get Lighthouse free/ })).toHaveAttribute("href", "/lighthouse#downloads");
    const call = closing.getByRole("link", { name: CALL_LABEL });
    expect(call).toHaveAttribute("href", CALL_URL);
    await userEvent.click(call);
    expect(trackEvent).toHaveBeenCalledWith("Call link clicked", { source: "home-closing" });
  });
});

describe("the short form of a customer quote", () => {
  const quote = "It was slow before. Now we are fast and calm. Everyone noticed.";

  it("marks words left out before and after", () => {
    expect(shortQuote({ quote, highlight: "we are fast" })).toBe("… we are fast …");
  });

  it("adds nothing where the phrase is a whole sentence", () => {
    expect(shortQuote({ quote, highlight: "It was slow before" })).toBe("It was slow before.");
    expect(shortQuote({ quote, highlight: "Everyone noticed." })).toBe("Everyone noticed.");
  });

  it("gives the whole quote back when the phrase is not in it", () => {
    expect(shortQuote({ quote, highlight: "something else" })).toBe(quote);
  });
});
