import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/plausible", () => ({ trackEvent, trackDownload: vi.fn() }));

import AiB from "./AiB";
import AI from "@/pages/AI";
import {
  BLOG_OBAIA,
  ENGINEERS_URL,
  FOUNDERS,
  JOURNEY,
  JOURNEY_URL,
  LIGHTHOUSE_AI_HREF,
  LIGHTHOUSE_CLIENTS_URL,
  PLUGINS,
  SESSION_URL,
  SETUP_URL,
  workshopBookingUrl,
} from "@/content/aiPage";
import { founderPhoto } from "@/content/founderPhotos";
import { prices } from "@/lib/pricing";

const page = (element: React.ReactElement) => render(<MemoryRouter initialEntries={["/ai"]}>{element}</MemoryRouter>);
const renderPage = () => page(<AiB />);
const section = (id: string) => within(document.getElementById(id)!);

// jsdom cannot open a mail program. The click still reaches the page's own
// handlers; only the jump to the mail draft is stopped.
const stayOnPage = (event: Event) => {
  if ((event.target as Element | null)?.closest?.('a[href^="mailto:"]')) event.preventDefault();
};

// Page A reveals its parts on scroll and needs this to render.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

describe("AI page B (the beam)", () => {
  beforeEach(() => {
    document.addEventListener("click", stayOnPage);
    vi.stubGlobal("IntersectionObserver", NoopObserver);
  });
  afterEach(() => {
    document.removeEventListener("click", stayOnPage);
    vi.unstubAllGlobals();
    trackEvent.mockClear();
  });

  it("opens with the headline of page A and its two actions", () => {
    renderPage();
    const hero = within(screen.getByTestId("ai-b-hero"));
    expect(hero.getByRole("heading", { level: 1 })).toHaveTextContent(
      "We run our company with AI. We can help you set it up in yours.",
    );
    expect(hero.getByRole("link", { name: /Ask about an obAIa setup/ })).toHaveAttribute("href", SETUP_URL);
    expect(hero.getByRole("link", { name: "See how it works" })).toHaveAttribute("href", "#obaia");
    expect(hero.getByText(/everything on this page is something we run ourselves/)).toBeInTheDocument();
  });

  it("marks the AI page in the menu", () => {
    renderPage();
    const menu = within(screen.getByRole("navigation", { name: "Main" }));
    expect(menu.getByRole("link", { name: "AI" })).toHaveAttribute("aria-current", "page");
    expect(menu.getByRole("link", { name: "Lighthouse" })).not.toHaveAttribute("aria-current");
  });

  it("has the sections of page A in the same order, with the same ids", () => {
    renderPage();
    const ids = [...document.querySelectorAll("main > section[id]")].map((part) => part.id);
    expect(ids).toEqual(["obaia", "week", "setup", "lighthouse", "plugins", "why-us", "ai-workshops"]);
  });

  it("uses each id once", () => {
    renderPage();
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("sends the setup event of page A, with the place of the button", async () => {
    renderPage();
    const places: [HTMLElement, string][] = [
      [screen.getByTestId("ai-b-hero"), "ai-hero"],
      [document.getElementById("setup")!, "ai-setup"],
      [screen.getByTestId("ai-b-closing"), "ai-closing"],
    ];
    for (const [place, source] of places) {
      const link = within(place).getByRole("link", { name: /Ask about an obAIa setup/ });
      expect(link).toHaveAttribute("href", SETUP_URL);
      await userEvent.click(link);
      expect(trackEvent).toHaveBeenLastCalledWith("obAIa setup asked", { source });
    }
    expect(trackEvent).toHaveBeenCalledTimes(3);
    expect(screen.getAllByRole("link", { name: /Ask about an obAIa setup/ })).toHaveLength(3);
  });

  it("scrolls to a part of the page from its two in-page links", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderPage();
    await userEvent.click(screen.getByRole("link", { name: "See how it works" }));
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById("obaia"));
    const explore = screen.getByRole("link", { name: /Explore the plugins/ });
    expect(explore).toHaveAttribute("href", "#plugins");
    await userEvent.click(explore);
    expect(scrollIntoView.mock.contexts[1]).toBe(document.getElementById("plugins"));
  });

  it("is honest about where obAIa runs and who decides", () => {
    renderPage();
    const text = document.body.textContent!;
    expect(text).toContain("So far obAIa runs at LetPeopleWork only");
    expect(text).toContain("The agents prepare, people decide");
    expect(document.getElementById("obaia")).toHaveTextContent(/Marketing, social and commercial agents/);
    expect(document.getElementById("setup")).toHaveTextContent(/inside your environment/);
    expect(text).not.toMatch(/go-to-market/i);
    expect(text).not.toMatch(/download obAIa|buy obAIa|obAIa template/i);
  });

  it("links to the blog post and the live session", () => {
    renderPage();
    const blog = section("obaia").getByRole("link", { name: /Our Obeya lives in git now/ });
    const session = section("week").getByRole("link", { name: /Let People Behind the Scenes/ });
    expect(blog).toHaveAttribute("href", BLOG_OBAIA);
    expect(session).toHaveAttribute("href", SESSION_URL);
    for (const link of [blog, session]) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("puts Lighthouse in the same room, and does not call Lighthouse open source", () => {
    renderPage();
    const lighthouse = section("lighthouse");
    expect(lighthouse.getByRole("link", { name: /How to connect Lighthouse/ })).toHaveAttribute("href", LIGHTHOUSE_AI_HREF);
    expect(lighthouse.getByRole("link", { name: /CLI and MCP servers/ })).toHaveAttribute("href", LIGHTHOUSE_CLIENTS_URL);
    const text = document.getElementById("lighthouse")!.textContent!;
    expect(text).toContain("An example, with made-up teams.");
    expect(text).not.toMatch(/open.source|MIT/i);
  });

  it("lists the three plugins with their repositories and install lines", () => {
    renderPage();
    const plugins = section("plugins");
    expect(PLUGINS).toHaveLength(3);
    for (const plugin of PLUGINS) {
      expect(plugins.getByRole("heading", { name: plugin.name })).toBeInTheDocument();
      for (const line of plugin.install ?? []) expect(document.getElementById("plugins")).toHaveTextContent(line);
    }
    const repos = plugins.getAllByRole("link", { name: /View on GitHub/ }).map((link) => link.getAttribute("href"));
    expect(repos).toEqual(PLUGINS.map((plugin) => plugin.repo));
  });

  it("shows the four workshops with the pilot price from the price list", () => {
    renderPage();
    expect(JOURNEY).toHaveLength(4);
    for (const step of JOURNEY) {
      const card = within(screen.getByTestId(`ai-b-workshop-${step.n}`));
      expect(card.getByRole("heading", { name: step.title })).toBeInTheDocument();
      expect(card.getByText(`Pilot price · ${prices.aiWorkshopPilot} per team`)).toBeInTheDocument();
      expect(card.getByRole("link", { name: /Book this workshop/ })).toHaveAttribute("href", workshopBookingUrl(step.title));
    }
    const workshops = section("ai-workshops");
    expect(workshops.getByText(new RegExp(`Every workshop is ${prices.aiWorkshopPilot} at pilot pricing`))).toBeInTheDocument();
    expect(workshops.getByRole("link", { name: /Design your AI journey/ })).toHaveAttribute("href", JOURNEY_URL);
    expect(workshops.getByRole("link", { name: /Register interest/ })).toHaveAttribute("href", ENGINEERS_URL);
  });

  // Peter, 8 Dec 2026: both designs show the founders' photos.
  it.each([
    ["A", <AI key="a" />],
    ["B", <AiB key="b" />],
  ])("page %s shows each founder with the photo of the home page", (_name, element) => {
    page(element);
    const why = section("why-us");
    expect(FOUNDERS).toHaveLength(2);
    for (const founder of FOUNDERS) {
      const photo = founderPhoto(founder.name);
      expect(photo).toBeDefined();
      expect(why.getByText(founder.name)).toBeInTheDocument();
      expect(why.getByRole("img", { name: photo!.alt })).toHaveAttribute("src", photo!.src);
    }
  });

  // The two designs must say the same thing. Every heading, paragraph and list
  // item of B has to stand on A, word for word (B may leave text out). If this
  // fails after a text change, change the text on both pages.
  it("says nothing that page A does not say", () => {
    const plain = (text: string) =>
      text
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/\s+/g, " ")
        .trim();
    const blocks = "h1, h2, h3, p, li, blockquote, figcaption, footer";

    const a = page(<AI />);
    const said = plain(document.body.textContent!);
    a.unmount();

    renderPage();
    const lines = [...document.querySelectorAll<HTMLElement>(`main :is(${blocks})`)]
      .filter((element) => !element.querySelector(blocks))
      .map((element) => plain(element.textContent ?? ""))
      .filter(Boolean);
    expect(lines.length).toBeGreaterThan(80);
    expect(lines.filter((line) => !said.includes(line))).toEqual([]);
  });
});
