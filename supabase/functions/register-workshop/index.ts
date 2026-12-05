import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { sendViaMailgun } from "../../_shared/mailgun.ts";
import {
  CARD_ONLY,
  CHECKOUT_METHODS,
  KI_WORKSHOP,
  MAX_BODY_BYTES,
  checkoutSessionForm,
  clientFingerprint,
  corsHeadersFor,
  parseRegistration,
  readWorkshopMailConfig,
  renderInvoiceRequestNotice,
  signUpOpen,
  stripeRefusedTwint,
} from "../../_shared/kiWorkshop.ts";

// Sign-up for the workshop «KI sinnvoll nutzen». Checks the form and takes a
// seat in workshop_registrations, then either
// - returns a Stripe Checkout URL where the person pays by card or TWINT; the
//   seat counts once workshop-webhook has the payment; or
// - holds the seat for an invoice and tells the team, which sends the invoice.
//
// Safety, keep it when editing (details in _shared/kiWorkshop.ts and
// migrations/0007 and 0009):
// - Answers carry no personal data and no upstream error text.
// - Logs carry no personal data: no name, no email, no note, no address.
// - The return URLs are fixed; nothing in the request chooses them.
// - Nothing is sent to the email address here. Stripe and the webhook do that
//   after payment; for an invoice, only the team inbox gets a mail.
// - The sender's network address is stored only as a keyed one-way code, to
//   limit open sign-ups per sender (see clientFingerprint).
// - Stripe key of the workshop's own account (KI_WORKSHOP.stripeAccount),
//   never the Lighthouse key.

type Outcome = "started" | "invoice-requested" | "already-paid" | "full" | "invoice-busy" | "busy";

const STRIPE_SESSIONS = "https://api.stripe.com/v1/checkout/sessions";

serve(async (req) => {
  const origin = req.headers.get("origin");
  const respond = (body: Record<string, unknown>, status: number) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeadersFor(origin), "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeadersFor(origin) });
  if (req.method !== "POST") return respond({ error: "method" }, 405);
  // The page hides the form at the same moment; this is the check that counts.
  if (!signUpOpen(Date.now())) return respond({ outcome: "closed" }, 200);

  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return respond({ error: "invalid" }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return respond({ error: "invalid" }, 400);
  }

  const parsed = parseRegistration(body);
  // A bot gets an answer that looks fine and leads nowhere.
  if (parsed.kind === "bot") return respond({ outcome: "received" }, 200);
  if (parsed.kind === "invalid") return respond({ error: "invalid" }, 400);
  const registration = parsed.value;

  // Both ways need all of it: no seat is taken while a payment could not be
  // taken or a mail could not go out.
  const stripeKey = Deno.env.get("STRIPE_WORKSHOP_SECRET_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const mail = readWorkshopMailConfig((key) => Deno.env.get(key));
  if (!stripeKey || !supabaseUrl || !serviceRoleKey || !mail) {
    console.error("register-workshop: not configured");
    return respond({ error: "unavailable" }, 503);
  }
  // With the Lighthouse key, the payment would reach the Lighthouse webhook,
  // which only skips workshop sessions: paid, but no seat.
  if (stripeKey === Deno.env.get("STRIPE_SECRET_KEY")) {
    console.error("register-workshop: STRIPE_WORKSHOP_SECRET_KEY is the Lighthouse key");
    return respond({ error: "unavailable" }, 503);
  }
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const registrations = () => supabase.from("workshop_registrations");
  const client = await clientFingerprint(req.headers.get("x-forwarded-for"), serviceRoleKey);

  let registrationId: string | null = null;
  try {
    const { data, error } = await supabase
      .rpc("start_workshop_registration", {
        p_workshop: KI_WORKSHOP.slug,
        p_name: registration.name,
        p_email: registration.email,
        p_company: registration.company,
        p_note: registration.note,
        p_seats: KI_WORKSHOP.seats,
        p_client: client,
        p_payment: registration.payment,
        p_billing_address: registration.billingAddress,
      })
      .single<{ outcome: Outcome; registration_id: string | null }>();
    if (error || !data) throw new Error(`seat: ${error?.code ?? "no row"}`);
    if (!data.registration_id || (data.outcome !== "started" && data.outcome !== "invoice-requested")) {
      // Business outcomes are not errors: the page explains each one.
      return respond({ outcome: data.outcome }, 200);
    }
    registrationId = data.registration_id;

    if (data.outcome === "invoice-requested") {
      const { data: taken, error: countError } = await registrations()
        .select("status")
        .eq("workshop", KI_WORKSHOP.slug)
        .returns<{ status: string }[]>();
      if (countError) throw new Error(`count: ${countError.code}`);
      const seatsTaken = (taken ?? []).filter((row) => row.status === "paid" || row.status === "invoice").length;
      // A seat held without the team knowing would block it silently: when
      // this mail fails, the seat goes again and the person sees an error.
      await sendViaMailgun(mail, {
        to: KI_WORKSHOP.teamInbox,
        replyTo: registration.email,
        ...renderInvoiceRequestNotice({ ...registration, billingAddress: registration.billingAddress ?? "" }, seatsTaken),
      });
      return respond({ outcome: "invoice-requested" }, 200);
    }

    const openCheckout = (methods: readonly string[], key: string) =>
      fetch(STRIPE_SESSIONS, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "Idempotency-Key": key,
        },
        body: checkoutSessionForm(registration, registrationId as string, Date.now(), methods).toString(),
      });
    let stripeResponse = await openCheckout(CHECKOUT_METHODS, `ki-workshop-${registrationId}`);
    let session = await stripeResponse.json().catch(() => null);
    if (stripeRefusedTwint(stripeResponse.status, session)) {
      // Card still works; TWINT comes back by itself once Stripe takes it again.
      console.error("register-workshop: Stripe refused TWINT, card only");
      stripeResponse = await openCheckout(CARD_ONLY, `ki-workshop-${registrationId}-card`);
      session = await stripeResponse.json().catch(() => null);
    }
    if (!stripeResponse.ok || typeof session?.url !== "string" || typeof session?.id !== "string") {
      throw new Error(`stripe: ${stripeResponse.status} ${session?.error?.code ?? session?.error?.type ?? ""}`);
    }

    const { error: linkError } = await registrations()
      .update({ stripe_session_id: session.id })
      .eq("id", registrationId);
    // Not fatal: the webhook finds the row by the id in the session metadata.
    if (linkError) console.error("register-workshop: session id not stored", linkError.code);

    return respond({ url: session.url }, 200);
  } catch (error) {
    console.error("register-workshop failed:", (error as Error).message);
    // A seat taken for a check-out that never opened, or for an invoice the
    // team never heard of, would only block it.
    if (registrationId) {
      await registrations().delete().eq("id", registrationId).in("status", ["pending", "invoice"]);
    }
    return respond({ error: "unavailable" }, 502);
  }
});
