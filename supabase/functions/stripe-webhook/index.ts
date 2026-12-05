import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { type MailgunConfig, readMailgunConfig, sendViaMailgun } from "../../_shared/mailgun.ts";
import {
  type Email,
  KI_WORKSHOP,
  renderConfirmationFailedNotice,
  renderOrphanPaymentNotice,
  renderParticipantConfirmation,
  renderTeamNotice,
  routeCheckoutSession,
} from "../../_shared/kiWorkshop.ts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

const received = () =>
  new Response(JSON.stringify({ received: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 200,
  });

const retryLater = (what: string) =>
  new Response(JSON.stringify({ error: what }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 500,
  });

// A team mail is a courtesy: a failed send must not make Stripe retry a
// payment that is already recorded.
const tellTeam = async (mail: MailgunConfig | null, email: Email, what: string, replyTo?: string) => {
  if (!mail) {
    console.error(`stripe-webhook: Mailgun not configured, ${what} not sent`);
    return;
  }
  try {
    await sendViaMailgun(mail, { to: KI_WORKSHOP.teamInbox, replyTo, ...email });
  } catch (error) {
    console.error(`stripe-webhook: ${what} not sent:`, (error as Error).message);
  }
};

// While the participant's confirmation fails, the webhook answers 500 so that
// Stripe sends the event again. After this many hours it stops asking for
// retries and tells the team to write by hand.
const CONFIRMATION_RETRY_HOURS = 6;

const WORKSHOP_COLUMNS = "workshop, name, email, company, note, status, paid_at, confirmation_sent_at";

interface WorkshopRow {
  workshop: string;
  name: string;
  email: string;
  company: string | null;
  note: string | null;
  status: string;
  paid_at: string | null;
  confirmation_sent_at: string | null;
}

/** The team notice for a seat that was just marked paid, with paid seats and double payments. */
const tellTeamOfNewSeat = async (mail: MailgunConfig | null, row: WorkshopRow, paidEmails: readonly string[]) => {
  const sameEmail = paidEmails.filter((email) => email.toLowerCase() === row.email.toLowerCase()).length;
  await tellTeam(mail, renderTeamNotice(row, paidEmails.length, Math.max(sameEmail, 1)), "team notice", row.email);
};

/** Sends the participant's confirmation; false when it did not go out. */
const confirmToParticipant = async (mail: MailgunConfig | null, row: WorkshopRow): Promise<boolean> => {
  try {
    if (!mail) throw new Error("Mailgun not configured");
    await sendViaMailgun(mail, { to: row.email, replyTo: KI_WORKSHOP.contact, ...renderParticipantConfirmation(row) });
    return true;
  } catch (error) {
    console.error("stripe-webhook: participant confirmation not sent:", (error as Error).message);
    return false;
  }
};

// A paid sign-up for the workshop «KI sinnvoll nutzen» (register-workshop).
// Marks the seat as paid once and tells the team; then confirms to the
// participant, retried through Stripe until it went out. Logs carry no
// personal data.
const handleWorkshopPayment = async (session: Stripe.Checkout.Session): Promise<Response> => {
  if (session.payment_status !== "paid") {
    console.log("stripe-webhook: workshop session completed, payment not confirmed yet");
    return received();
  }
  const registrationId = session.metadata?.registration_id;
  if (!registrationId) {
    console.error("stripe-webhook: workshop session without registration id", session.id);
    return received();
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );
  const mail = readMailgunConfig((key) => Deno.env.get(key));
  const registrations = () => supabase.from("workshop_registrations");

  // The network code was only for the limit on open sign-ups: it goes now.
  const { data: marked, error } = await registrations()
    .update({ status: "paid", paid_at: new Date().toISOString(), stripe_session_id: session.id, client_hash: null })
    .eq("id", registrationId)
    .eq("status", "pending")
    .select(WORKSHOP_COLUMNS)
    .maybeSingle<WorkshopRow>();
  if (error) {
    // Stripe retries on a 5xx, so a passing database problem heals itself.
    console.error("stripe-webhook: workshop seat not updated", error.code);
    return retryLater("not recorded");
  }

  let row = marked;
  if (row) {
    // Once per seat, on the call that marked it paid.
    const { data: paidRows } = await registrations()
      .select("email")
      .eq("workshop", row.workshop)
      .eq("status", "paid")
      .returns<{ email: string }[]>();
    await tellTeamOfNewSeat(mail, row, (paidRows ?? []).map((paid) => paid.email));
  } else {
    const { data: existing, error: readError } = await registrations()
      .select(WORKSHOP_COLUMNS)
      .eq("id", registrationId)
      .maybeSingle<WorkshopRow>();
    if (readError) {
      console.error("stripe-webhook: workshop seat not read", readError.code);
      return retryLater("not read");
    }
    if (existing?.status !== "paid") {
      console.error("stripe-webhook: workshop payment without an open sign-up", session.id);
      await tellTeam(mail, renderOrphanPaymentNotice(session.id), "orphan payment notice");
      return received();
    }
    if (existing.confirmation_sent_at) return received(); // Stripe sent the event twice.
    row = existing; // Paid, but the confirmation has not gone out yet: try again.
  }

  if (!(await confirmToParticipant(mail, row))) {
    const paidHoursAgo = (Date.now() - Date.parse(row.paid_at ?? new Date().toISOString())) / 3_600_000;
    if (paidHoursAgo < CONFIRMATION_RETRY_HOURS) return retryLater("confirmation not sent");
    await tellTeam(
      mail,
      renderConfirmationFailedNotice(row, session.id, CONFIRMATION_RETRY_HOURS),
      "confirmation failure notice",
      row.email,
    );
    return received();
  }

  const { error: sentError } = await registrations()
    .update({ confirmation_sent_at: new Date().toISOString() })
    .eq("id", registrationId);
  // Not fatal: at worst a repeated event sends the confirmation a second time.
  if (sentError) console.error("stripe-webhook: confirmation time not stored", sentError.code);
  return received();
};
serve(async (req)=>{
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders
    });
  }

  // Handle heartbeat requests to keep the function alive
  const url = new URL(req.url);
  if (url.searchParams.get('heartbeat') === 'true' || req.headers.get('x-heartbeat') === 'true') {
    console.log("Heartbeat request received - keeping function alive");
    return new Response(JSON.stringify({
      status: 'alive',
      timestamp: new Date().toISOString()
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 200
    });
  }

  try {
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2023-10-16"
    });
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!signature || !webhookSecret) {
      console.error("Missing signature or webhook secret");
      return new Response("Missing signature or webhook secret", {
        status: 400
      });
    }
    // Verify webhook signature
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err.message);
      return new Response(`Webhook signature verification failed: ${err.message}`, {
        status: 400
      });
    }
    console.log("Webhook event received:", event.type);
    // Workshop sign-ups are not license purchases: they take their own path
    // and never reach the license generation below.
    if (
      (event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded") &&
      routeCheckoutSession(event.data.object.metadata) === "ki-workshop"
    ) {
      return await handleWorkshopPayment(event.data.object);
    }
    // Handle successful payment
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      // Extract customer information from metadata
      const { customer_name, customer_email, organization, license_type, valid_from } = session.metadata || {};
      if (!customer_name || !customer_email) {
        console.error("Missing required customer information in metadata");
        return new Response("Missing customer information", {
          status: 400
        });
      }
      console.log("Processing successful payment for:", {
        customer_name,
        customer_email,
        organization,
        valid_from
      });
      // Use valid_from from metadata or default to today
      const computedValidFrom = valid_from || new Date().toISOString().split('T')[0];
      // Calculate expiry date (1 year from valid_from date)
      const validFromDate = new Date(computedValidFrom);
      const expiryDate = new Date(validFromDate.getTime() + 365 * 24 * 60 * 60 * 1000);
      const computedExpiry = expiryDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      // Trigger GitHub Action
      const githubToken = Deno.env.get("GITHUB_TOKEN");
      const repo = 'LetPeopleWork/Lighthouse';
      const workflowFile = 'generate-license.yml';
      const ref = 'main';
      if (!githubToken) {
        console.error("GitHub token not configured");
        return new Response("GitHub token not configured", {
          status: 500
        });
      }
      const response = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${workflowFile}/dispatches`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${githubToken}`,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ref,
          inputs: {
            name: customer_name,
            email: customer_email,
            organization: organization || '',
            expiry: computedExpiry,
            valid_from: computedValidFrom
          }
        })
      });
      if (response.ok) {
        console.log("Successfully triggered GitHub Action for license generation");
        return new Response(JSON.stringify({
          status: 'success'
        }), {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json"
          },
          status: 200
        });
      } else {
        const error = await response.text();
        console.error("Failed to trigger GitHub Action:", error);
        return new Response(JSON.stringify({
          status: 'error',
          error
        }), {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json"
          },
          status: 500
        });
      }
    }
    // For other webhook events, just return success
    return new Response(JSON.stringify({
      received: true
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 200
    });
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(JSON.stringify({
      error: error.message
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 500
    });
  }
});
