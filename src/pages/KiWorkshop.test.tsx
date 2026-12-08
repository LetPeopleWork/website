import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/plausible", () => ({ trackEvent, trackDownload: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

// jsdom has no ResizeObserver; the Radix checkbox in the sign-up form needs one.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", NoopObserver);

import KiWorkshop from "./KiWorkshop";
import { prices } from "@/lib/pricing";
import { REGISTRATION_OPEN, WORKSHOP } from "@/features/ki-workshop/workshop";

const renderPage = (search = "") =>
  render(
    <MemoryRouter initialEntries={[`/ki-sinnvoll-nutzen${search}`]}>
      <KiWorkshop />
    </MemoryRouter>,
  );

describe("the German workshop page «KI sinnvoll nutzen»", () => {
  beforeEach(() => {
    trackEvent.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens with the workshop name and the promise from the deck", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("KI sinnvoll nutzen.");
    expect(document.body).toHaveTextContent("Mehr Zeit. Neue Möglichkeiten.Ganz ohne IT-Vorkenntnisse.");
    expect(screen.getByTestId("ki-ready")).toHaveTextContent(
      "Wenn du E-Mails schreibst und Excel öffnest, bist du bereit.",
    );
  });

  it("states date, time, place, price, seats and the guarantee, and no longer promises everything included", () => {
    renderPage();
    expect(screen.getByTestId("ki-hint")).toHaveTextContent(
      `Freitag, 5. Februar 2027, 09:00 bis 13:00 Uhr, Flex Kalkbreite, Zürich. ${prices.kiWorkshopPerPerson} pro Person, 10 Plätze. Findet garantiert statt.`,
    );
    expect(within(screen.getByTestId("ki-price")).getByText(prices.kiWorkshopPerPerson)).toBeInTheDocument();
    const text = screen.getByRole("main").textContent!;
    expect(text).not.toMatch(/alles inklusive|Bern|Einen Termin gibt es noch nicht|zu wenige/);
  });

  it("shows the cancellation terms before anybody pays", () => {
    renderPage();
    const terms = screen.getByTestId("ki-cancellation");
    for (const line of WORKSHOP.cancellation) expect(terms).toHaveTextContent(line);
  });

  it("shows the three steps and only the numbers from the deck", () => {
    renderPage();
    for (const step of ["Vorgespräch", "Halber Tag vor Ort", "Zwei Deep Dives"]) {
      expect(screen.getByRole("heading", { level: 3, name: step })).toBeInTheDocument();
    }
    const text = document.body.textContent!;
    expect(text).toContain("Seit Mai: 48 Entscheide festgehalten, 133 Aufgaben erledigt.");
    expect(text).toContain("Etwa 30 Minuten pro Monat.");
    expect(text).toContain("Seit April: über 100 Änderungen an 37 Tagen.");
  });

  // The workshop copy only; the site-wide footer links to the English AI page.
  it("never names our internal AI setup", () => {
    renderPage();
    expect(screen.getByRole("main").textContent).not.toMatch(/obaia/i);
  });

  // Switched on 5 December 2026 (see workshop.ts).
  it("shows the sign-up form to everybody, with no mail path next to it", () => {
    expect(REGISTRATION_OPEN).toBe(true);
    renderPage();
    expect(screen.getByTestId("ki-form")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jetzt anmelden" })).toHaveAttribute("href", "#anmelden");
    expect(screen.queryByRole("link", { name: /Interesse anmelden/ })).not.toBeInTheDocument();
  });

  it("shows the form with the preview link, for the test payment", () => {
    renderPage("?vorschau=anmeldung");
    expect(screen.getByTestId("ki-form")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jetzt anmelden" })).toHaveAttribute("href", "#anmelden");
    expect(screen.queryByRole("link", { name: /Interesse anmelden/ })).not.toBeInTheDocument();
  });

  it("names the sign-up deadline next to the form", () => {
    renderPage("?vorschau=anmeldung");
    expect(screen.getByTestId("ki-when")).toHaveTextContent(`Anmeldung bis ${WORKSHOP.closesLabel}.`);
  });

  it("takes the form away after the deadline and points to the mail address", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(WORKSHOP.closesAtIso));
    renderPage("?vorschau=anmeldung");
    expect(screen.queryByTestId("ki-form")).not.toBeInTheDocument();
    expect(screen.getByTestId("ki-closed")).toHaveTextContent("Die Anmeldung über die Seite ist geschlossen");
    expect(screen.getAllByRole("link", { name: /Interesse anmelden/ })).toHaveLength(2);
  });

  it("still thanks a person who paid just before the deadline", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(WORKSHOP.closesAtIso));
    renderPage("?anmeldung=bezahlt");
    expect(screen.getByTestId("ki-paid")).toBeInTheDocument();
  });

  it("thanks people back from Stripe, without the form and without claiming the payment arrived", () => {
    renderPage("?anmeldung=bezahlt");
    expect(screen.getByTestId("ki-paid")).toHaveTextContent("Sobald Stripe uns die Zahlung meldet");
    expect(screen.queryByTestId("ki-form")).not.toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith("KI workshop", { action: "paid-return" });
  });

  it("offers the form again after a cancelled payment", () => {
    renderPage("?anmeldung=abgebrochen");
    expect(screen.getByRole("status")).toHaveTextContent("du bist noch nicht angemeldet");
    expect(screen.getByTestId("ki-form")).toBeInTheDocument();
  });

  it("asks for interest by mail to training@ once the form is closed, with our own tracking", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(WORKSHOP.closesAtIso));
    const user = userEvent.setup();
    renderPage();
    const buttons = screen.getAllByRole("link", { name: /Interesse anmelden/ });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.getAttribute("href")!.startsWith("mailto:training@letpeople.work?subject=")).toBe(true);
      expect(button).toHaveAttribute("data-skip-autotrack");
    }
    await user.click(buttons[0]);
    expect(trackEvent).toHaveBeenCalledWith("KI workshop", { action: "mail-click", place: "hero" });
  });

  it("marks itself as German while it is open", () => {
    document.documentElement.lang = "en";
    const { unmount } = renderPage();
    expect(document.documentElement.lang).toBe("de");
    unmount();
    expect(document.documentElement.lang).toBe("en");
  });

  // Linked from the top menu since 5 Dec 2026 (Navigation.test.tsx); still
  // kept out of search engines, the sitemap and the footer.
  it("is found through the top menu only, not through search engines", () => {
    renderPage();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    expect(readFileSync("src/components/Navigation.tsx", "utf8")).toContain('href: "/ki-sinnvoll-nutzen/"');
    for (const file of ["public/sitemap.xml", "public/llms.txt", "src/components/SimpleFooter.tsx"]) {
      expect(readFileSync(file, "utf8")).not.toContain("ki-sinnvoll-nutzen");
    }
  });
});
