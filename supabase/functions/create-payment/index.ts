import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import {
  BUSY,
  UNAVAILABLE,
  parsePurchase,
  readJsonBody,
  returnOrigin,
  takeMailQuota,
} from "../../_shared/publicForms.ts";
import { notifyLimitReached } from "../../_shared/limitNotice.ts";
// ADO #5563 — the Self-Service licence, CHF 2,000/year.
const SELF_SERVICE_PRICE_ID = "price_1Tz9rbKzDcGH6xxwjjLiT0VV";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

/** Name, email, organization and a date: anything bigger is not the purchase form. */
const MAX_BODY_BYTES = 4 * 1024;

const respond = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status
  });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "method" }, 405);

  try {
    const read = await readJsonBody(req, MAX_BODY_BYTES);
    const purchase = read.ok ? parsePurchase(read.body) : null;
    if (!purchase) return respond({ error: "invalid" }, 400);

    const secretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secretKey || !supabaseUrl || !serviceRoleKey) {
      console.error("create-payment: not configured");
      return respond(UNAVAILABLE, 503);
    }

    // Before anything is asked of Stripe: see supabase/_shared/publicForms.ts.
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
    const quota = await takeMailQuota(supabase, "create-payment", {
      email: purchase.email,
      forwardedFor: req.headers.get("x-forwarded-for"),
      secret: serviceRoleKey,
      onLastUnit: () => notifyLimitReached("create-payment", (key) => Deno.env.get(key)),
    });
    if (quota === "busy") return respond(BUSY, 429);
    if (quota === "error") {
      console.error("create-payment: quota check failed");
      return respond(UNAVAILABLE, 503);
    }

    const stripe = new Stripe(secretKey, { apiVersion: "2023-10-16" });
    const origin = returnOrigin(req.headers.get("origin"));

    // The email only, never an existing Stripe customer. Until 30 Dec 2026 the
    // function looked up the customer by the email the caller typed and passed
    // it on; Stripe then fills the check-out page with that customer's name,
    // billing address and saved card, so anyone who knew a buyer's email could
    // see them. stripe-webhook reads the buyer from the metadata below, not
    // from the Stripe customer.
    const session = await stripe.checkout.sessions.create({
      customer_email: purchase.email,
      line_items: [{ price: SELF_SERVICE_PRICE_ID, quantity: 1 }],
      mode: "payment",
      allow_promotion_codes: true,
      metadata: {
        customer_name: purchase.name,
        customer_email: purchase.email,
        organization: purchase.organization,
        valid_from: purchase.validFrom ?? new Date().toISOString().split('T')[0] // Default to today if not provided
      },
      // Back to our own site only: see returnOrigin in supabase/_shared/publicForms.ts.
      success_url: `${origin}/lighthouse?payment=success`,
      cancel_url: `${origin}/lighthouse?payment=canceled`
    });

    return respond({ url: session.url }, 200);
  } catch (error) {
    console.error("Error in create-payment:", (error as Error).message);
    // Generic on purpose: a Stripe message can carry details of the account.
    return respond(UNAVAILABLE, 500);
  }
});
