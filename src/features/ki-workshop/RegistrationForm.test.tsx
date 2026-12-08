import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/plausible", () => ({ trackEvent, trackDownload: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

// jsdom has no ResizeObserver; the Radix checkbox needs one.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", NoopObserver);

import RegistrationForm from "./RegistrationForm";
import type { RegistrationResult, WorkshopRegistration } from "./ports";

const CHECKOUT = "https://checkout.stripe.com/c/pay/cs_test_123";

const setup = (result: RegistrationResult | Error) => {
  const register = vi.fn<WorkshopRegistration["register"]>(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  const goTo = vi.fn();
  const user = userEvent.setup();
  render(<RegistrationForm registration={{ register }} goTo={goTo} />);
  return { register, goTo, user };
};

const fillIn = async (user: ReturnType<typeof userEvent.setup>, { terms = true } = {}) => {
  await user.type(screen.getByLabelText("Vor- und Nachname"), "Anna Muster");
  await user.type(screen.getByLabelText("E-Mail"), "anna@example.ch");
  await user.type(screen.getByLabelText(/^Firma/), "Muster AG");
  if (terms) await user.click(screen.getByRole("checkbox"));
};

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Weiter zur Zahlung" }));

describe("the workshop sign-up form", () => {
  beforeEach(() => trackEvent.mockClear());

  it("goes on to Stripe with what the person typed, and tells analytics only the step", async () => {
    const { register, goTo, user } = setup({ kind: "checkout", url: CHECKOUT });
    await fillIn(user);
    await submit(user);
    expect(register).toHaveBeenCalledWith({
      name: "Anna Muster",
      email: "anna@example.ch",
      company: "Muster AG",
      note: "",
      payment: "checkout",
      billingAddress: "",
      acceptTerms: true,
      website: "",
    });
    expect(goTo).toHaveBeenCalledWith(CHECKOUT);
    expect(JSON.stringify(trackEvent.mock.calls)).not.toMatch(/anna|Muster/i);
  });

  it("sends nothing without the accepted terms", async () => {
    const { register, user } = setup({ kind: "checkout", url: CHECKOUT });
    await fillIn(user, { terms: false });
    await submit(user);
    expect(register).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Abmeldebedingungen");
  });

  it("sends nothing with an address that cannot be an email", async () => {
    const { register, user } = setup({ kind: "checkout", url: CHECKOUT });
    await user.type(screen.getByLabelText("Vor- und Nachname"), "Anna Muster");
    await user.type(screen.getByLabelText("E-Mail"), "anna@");
    await user.click(screen.getByRole("checkbox"));
    await submit(user);
    expect(register).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("gültige E-Mail-Adresse");
  });

  it.each([
    ["full", "ausgebucht"],
    ["already-paid", "schon angemeldet"],
    ["busy", "nicht geklappt"],
    ["closed", "Anmeldung ist geschlossen"],
  ] as const)("explains the outcome %s and stays on the page", async (kind, text) => {
    const { goTo, user } = setup({ kind });
    await fillIn(user);
    await submit(user);
    expect(screen.getByRole("alert")).toHaveTextContent(text);
    expect(goTo).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Weiter zur Zahlung" })).toBeEnabled();
  });

  it("points to the mail address when the sign-up fails", async () => {
    const { user } = setup(new Error("down"));
    await fillIn(user);
    await submit(user);
    expect(screen.getByRole("alert")).toHaveTextContent("training@letpeople.work");
  });

  describe("per Rechnung", () => {
    const ADDRESS = "Muster AG\nBahnhofstrasse 1\n8001 Zürich";
    const chooseInvoice = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByLabelText("Per Rechnung, zum Beispiel über deine Firma"));
    const reserve = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole("button", { name: "Platz reservieren" }));

    it("asks for the billing address only when the person chooses an invoice", async () => {
      const { user } = setup({ kind: "invoice-requested" });
      expect(screen.queryByLabelText("Rechnungsadresse")).toBeNull();
      await chooseInvoice(user);
      expect(screen.getByLabelText("Rechnungsadresse")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Weiter zur Zahlung" })).toBeNull();
    });

    it("sends nothing without a billing address", async () => {
      const { register, user } = setup({ kind: "invoice-requested" });
      await fillIn(user);
      await chooseInvoice(user);
      await reserve(user);
      expect(register).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("Rechnungsadresse");
    });

    it("holds the seat, says the invoice follows, and goes nowhere", async () => {
      const { register, goTo, user } = setup({ kind: "invoice-requested" });
      await fillIn(user);
      await chooseInvoice(user);
      await user.type(screen.getByLabelText("Rechnungsadresse"), ADDRESS);
      await reserve(user);
      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ payment: "invoice", billingAddress: ADDRESS, email: "anna@example.ch" }),
      );
      expect(goTo).not.toHaveBeenCalled();
      expect(screen.getByRole("status")).toHaveTextContent("wir halten deinen Platz");
      expect(screen.getByRole("status")).toHaveTextContent("anna@example.ch");
      expect(JSON.stringify(trackEvent.mock.calls)).not.toMatch(/anna|Muster|Bahnhof/i);
    });

    it("offers paying now or writing to the team when the day's invoice requests are used up", async () => {
      const { goTo, user } = setup({ kind: "invoice-busy" });
      await fillIn(user);
      await chooseInvoice(user);
      await user.type(screen.getByLabelText("Rechnungsadresse"), ADDRESS);
      await reserve(user);
      expect(goTo).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("Per Rechnung sind heute schon viele Anmeldungen eingegangen");
      expect(screen.getByRole("alert")).toHaveTextContent("Karte oder TWINT");
      expect(screen.getByRole("button", { name: "Platz reservieren" })).toBeEnabled();
    });

    it("sends no billing address when the person switches back to paying now", async () => {
      const { register, user } = setup({ kind: "checkout", url: CHECKOUT });
      await fillIn(user);
      await chooseInvoice(user);
      await user.type(screen.getByLabelText("Rechnungsadresse"), ADDRESS);
      await user.click(screen.getByLabelText("Jetzt bezahlen, mit Karte oder TWINT"));
      await submit(user);
      expect(register).toHaveBeenCalledWith(expect.objectContaining({ payment: "checkout", billingAddress: "" }));
    });
  });

  it("keeps the bot field out of reach for people", () => {
    setup({ kind: "busy" });
    const trap = document.getElementById("ki-website")!;
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap.closest("[aria-hidden='true']")).not.toBeNull();
  });
});
