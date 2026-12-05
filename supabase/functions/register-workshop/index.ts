import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import {
  KI_WORKSHOP,
  MAX_BODY_BYTES,
  checkoutSessionForm,
  clientFingerprint,
  corsHeadersFor,
  parseRegistration,
  signUpOpen,
} from "../../_shared/kiWorkshop.ts";

// Sign-up for the workshop «KI sinnvoll nutzen»: checks the form, takes a
// seat in workshop_registrations and returns a Stripe Checkout URL where the
// person pays by card or TWINT. The seat counts once stripe-webhook has the payment.
//
// Safety, keep it when editing (details in _shared/kiWorkshop.ts and
// migrations/0007_workshop_registrations.sql):
// - Answers carry no personal data and no upstream error text.
// - Logs carry no personal data: no name, no email, no note.
// - The return URLs are fixed; nothing in the request chooses them.
// - Nothing is sent to the email address here. Stripe and the webhook do that
//   after payment.
// - The sender's network address is stored only as a keyed one-way code, on
//   unpaid rows, to limit open sign-ups per sender (see clientFingerprint).

type Outcome = "started" | "already-paid" | "full" | "busy";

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

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!stripeKey || !supabaseUrl || !serviceRoleKey) {
    console.error("register-workshop: not configured");
    return respond({ error: "unavailable" }, 503);
  }
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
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
      })
      .single<{ outcome: Outcome; registration_id: string | null }>();
    if (error || !data) throw new Error(`seat: ${error?.code ?? "no row"}`);
    if (data.outcome !== "started" || !data.registration_id) {
      // Business outcomes are not errors: the page explains each one.
      return respond({ outcome: data.outcome }, 200);
    }
    registrationId = data.registration_id;

    const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `ki-workshop-${registrationId}`,
      },
      body: checkoutSessionForm(registration, registrationId, Date.now()).toString(),
    });
    const session = await stripeResponse.json().catch(() => null);
    if (!stripeResponse.ok || typeof session?.url !== "string" || typeof session?.id !== "string") {
      throw new Error(`stripe: ${stripeResponse.status} ${session?.error?.code ?? session?.error?.type ?? ""}`);
    }

    const { error: linkError } = await supabase
      .from("workshop_registrations")
      .update({ stripe_session_id: session.id })
      .eq("id", registrationId);
    // Not fatal: the webhook finds the row by the id in the session metadata.
    if (linkError) console.error("register-workshop: session id not stored", linkError.code);

    return respond({ url: session.url }, 200);
  } catch (error) {
    console.error("register-workshop failed:", (error as Error).message);
    // A seat taken for a check-out that never opened would only be noise.
    if (registrationId) {
      await supabase.from("workshop_registrations").delete().eq("id", registrationId).eq("status", "pending");
    }
    return respond({ error: "unavailable" }, 502);
  }
});
