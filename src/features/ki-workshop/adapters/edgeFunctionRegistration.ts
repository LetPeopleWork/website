import { supabase } from "@/integrations/supabase/client";
import type { RegistrationInput, RegistrationResult, WorkshopRegistration } from "../ports";

const REGISTER_FUNCTION = "register-workshop";

/** Stripe's own payment pages: Payment Links (buy.) and Checkout Sessions (checkout.). */
const STRIPE_PAYMENT_HOSTS = new Set(["buy.stripe.com", "checkout.stripe.com"]);

/** Only ever send people on to Stripe's own payment pages. */
export const isStripeCheckoutUrl = (url: unknown): url is string => {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && STRIPE_PAYMENT_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
};

export const createEdgeFunctionRegistration = (client = supabase): WorkshopRegistration => ({
  async register(input: RegistrationInput): Promise<RegistrationResult> {
    const { data, error } = await client.functions.invoke(REGISTER_FUNCTION, {
      body: {
        name: input.name,
        email: input.email,
        company: input.company,
        note: input.note,
        payment: input.payment,
        billingAddress: input.billingAddress,
        acceptTerms: input.acceptTerms,
        website: input.website,
      },
    });
    if (error) {
      const status = (error as { context?: { status?: number } }).context?.status;
      if (status === 400) return { kind: "invalid" };
      throw new Error("registration unavailable");
    }
    if (isStripeCheckoutUrl(data?.url)) return { kind: "checkout", url: data.url };
    if (
      data?.outcome === "invoice-requested" ||
      data?.outcome === "already-paid" ||
      data?.outcome === "full" ||
      data?.outcome === "invoice-busy" ||
      data?.outcome === "busy" ||
      data?.outcome === "closed"
    ) {
      return { kind: data.outcome };
    }
    // Anything else, the bot answer included: nothing to go on with.
    return { kind: "busy" };
  },
});
