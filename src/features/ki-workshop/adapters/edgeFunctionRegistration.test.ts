import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { createEdgeFunctionRegistration, isStripeCheckoutUrl } from "./edgeFunctionRegistration";

const input = {
  name: "Anna Muster",
  email: "anna@example.ch",
  company: "",
  note: "",
  payment: "checkout" as const,
  billingAddress: "",
  acceptTerms: true,
  website: "",
};

const clientAnswering = (answer: { data?: unknown; error?: unknown }) => {
  const invoke = vi.fn(() => Promise.resolve({ data: answer.data ?? null, error: answer.error ?? null }));
  return { invoke, client: { functions: { invoke } } as never };
};

describe("isStripeCheckoutUrl", () => {
  it.each([
    ["https://checkout.stripe.com/c/pay/cs_live_abc", true],
    ["https://buy.stripe.com/9B614g8Y95g0diO8RjgIo00?client_reference_id=r1", true],
    ["http://buy.stripe.com/9B614g8Y95g0diO8RjgIo00", false],
    ["https://buy.stripe.com.evil.example/x", false],
    ["http://checkout.stripe.com/c/pay/cs_live_abc", false],
    ["https://checkout.stripe.com.evil.example/pay", false],
    ["https://evil.example/?https://checkout.stripe.com", false],
    ["javascript:alert(1)", false],
    [42, false],
  ])("%s is %s", (url, expected) => {
    expect(isStripeCheckoutUrl(url)).toBe(expected);
  });
});

describe("the register-workshop adapter", () => {
  it("calls the function with the form fields and returns the Stripe page", async () => {
    const { invoke, client } = clientAnswering({ data: { url: "https://checkout.stripe.com/c/pay/cs_1" } });
    const result = await createEdgeFunctionRegistration(client).register(input);
    expect(invoke).toHaveBeenCalledWith("register-workshop", { body: input });
    expect(result).toEqual({ kind: "checkout", url: "https://checkout.stripe.com/c/pay/cs_1" });
  });

  it("never sends people to an address that is not Stripe's checkout", async () => {
    const { client } = clientAnswering({ data: { url: "https://evil.example/pay" } });
    expect(await createEdgeFunctionRegistration(client).register(input)).toEqual({ kind: "busy" });
  });

  it("sends the invoice choice with the billing address", async () => {
    const { invoke, client } = clientAnswering({ data: { outcome: "invoice-requested" } });
    const invoice = { ...input, payment: "invoice" as const, billingAddress: "Muster AG\nBahnhofstrasse 1\n8001 Zürich" };
    expect(await createEdgeFunctionRegistration(client).register(invoice)).toEqual({ kind: "invoice-requested" });
    expect(invoke).toHaveBeenCalledWith("register-workshop", { body: invoice });
  });

  it.each(["full", "already-paid", "invoice-busy", "busy", "closed"] as const)("passes on the outcome %s", async (outcome) => {
    const { client } = clientAnswering({ data: { outcome } });
    expect(await createEdgeFunctionRegistration(client).register(input)).toEqual({ kind: outcome });
  });

  it("reports a refused form as invalid and any other failure as an error", async () => {
    const refused = clientAnswering({ error: { context: { status: 400 } } });
    expect(await createEdgeFunctionRegistration(refused.client).register(input)).toEqual({ kind: "invalid" });
    const down = clientAnswering({ error: { context: { status: 502 } } });
    await expect(createEdgeFunctionRegistration(down.client).register(input)).rejects.toThrow();
  });
});
