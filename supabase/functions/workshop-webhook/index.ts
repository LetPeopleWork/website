import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { sendViaMailgun } from "../../_shared/mailgun.ts";
import {
  type Email,
  KI_WORKSHOP,
  type WorkshopMailConfig,
  readWorkshopMailConfig,
  renderConfirmationFailedNotice,
  renderOrphanPaymentNotice,
  renderParticipantConfirmation,
  renderSecondPaymentNotice,
  renderTeamNotice,
  workshopSessionTarget,
} from "../../_shared/kiWorkshop.ts";

// Stripe webhook of the workshop «KI sinnvoll nutzen», on the workshop's own
// Stripe account (KI_WORKSHOP.stripeAccount), with its own signing secret.
// Marks a seat paid once and tells the team; then confirms to the participant,
// retried through Stripe until it went out. Lighthouse licenses have their
// own webhook (stripe-webhook) and never come through here.
//
// Safety, keep it when editing:
// - Only events with a valid Stripe signature for STRIPE_WORKSHOP_WEBHOOK_SECRET.
// - Only Checkout Sessions of the workshop's Payment Link
//   (workshopSessionTarget); anything else is acknowledged and ignored.
// - Answers and logs carry no personal data and no upstream error text.
// - No Stripe API key: the signature check needs only the signing secret.

const json = (body: Record<string, unknown>, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const received = () => json({ received: true }, 200);
// Stripe retries on a 5xx, so a passing problem heals itself.
const retryLater = (what: string) => json({ error: what }, 500);

// A team mail is a courtesy: a failed send must not make Stripe retry a
// payment that is already recorded.
const tellTeam = async (mail: WorkshopMailConfig, email: Email, what: string, replyTo?: string) => {
  try {
    await sendViaMailgun(mail, { to: KI_WORKSHOP.teamInbox, replyTo, ...email });
  } catch (error) {
    console.error(`workshop-webhook: ${what} not sent:`, (error as Error).message);
  }
};

// While the participant's confirmation fails, the webhook answers 500 so that
// Stripe sends the event again. After this many hours it stops asking for
// retries and tells the team to write by hand.
const CONFIRMATION_RETRY_HOURS = 6;

const WORKSHOP_COLUMNS = "workshop, name, email, company, note, status, paid_at, confirmation_sent_at, stripe_session_id";

interface WorkshopRow {
  workshop: string;
  name: string;
  email: string;
  company: string | null;
  note: string | null;
  status: string;
  paid_at: string | null;
  confirmation_sent_at: string | null;
  stripe_session_id: string | null;
}

/**
 * The team notice for a seat that was just marked paid: seats, open invoices,
 * double payments, an invoice seat for the same email, and the amount.
 */
const tellTeamOfNewSeat = async (
  mail: WorkshopMailConfig,
  row: WorkshopRow,
  rows: readonly { email: string; status: string }[],
  session: Stripe.Checkout.Session,
) => {
  const sameEmail = (r: { email: string }) => r.email.toLowerCase() === row.email.toLowerCase();
  const paid = rows.filter((r) => r.status === "paid");
  const invoices = rows.filter((r) => r.status === "invoice");
  await tellTeam(
    mail,
    renderTeamNotice(row, paid.length + invoices.length, Math.max(paid.filter(sameEmail).length, 1), invoices.length, {
      invoicesFromThisEmail: invoices.filter(sameEmail).length,
      amountTotal: session.amount_total,
      currency: session.currency,
    }),
    "team notice",
    row.email,
  );
};

/** Sends the participant's confirmation; false when it did not go out. */
const confirmToParticipant = async (mail: WorkshopMailConfig, row: WorkshopRow): Promise<boolean> => {
  try {
    await sendViaMailgun(mail, { to: row.email, replyTo: KI_WORKSHOP.contact, ...renderParticipantConfirmation(row) });
    return true;
  } catch (error) {
    console.error("workshop-webhook: participant confirmation not sent:", (error as Error).message);
    return false;
  }
};

const handleWorkshopPayment = async (
  session: Stripe.Checkout.Session,
  registrationId: string,
  mail: WorkshopMailConfig,
): Promise<Response> => {
  if (session.payment_status !== "paid") {
    console.log("workshop-webhook: session completed, payment not confirmed yet");
    return received();
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );
  const registrations = () => supabase.from("workshop_registrations");

  // The network code was only for the limit on open sign-ups: it goes now.
  const { data: marked, error } = await registrations()
    .update({ status: "paid", paid_at: new Date().toISOString(), stripe_session_id: session.id, client_hash: null })
    .eq("id", registrationId)
    .eq("status", "pending")
    .select(WORKSHOP_COLUMNS)
    .maybeSingle<WorkshopRow>();
  if (error) {
    console.error("workshop-webhook: seat not updated", error.code);
    return retryLater("not recorded");
  }

  let row = marked;
  if (row) {
    // Once per seat, on the call that marked it paid.
    const { data: rows } = await registrations()
      .select("email, status")
      .eq("workshop", row.workshop)
      .returns<{ email: string; status: string }[]>();
    await tellTeamOfNewSeat(mail, row, rows ?? [], session);
  } else {
    const { data: existing, error: readError } = await registrations()
      .select(WORKSHOP_COLUMNS)
      .eq("id", registrationId)
      .maybeSingle<WorkshopRow>();
    if (readError) {
      console.error("workshop-webhook: seat not read", readError.code);
      return retryLater("not read");
    }
    if (existing?.status !== "paid") {
      console.error("workshop-webhook: payment without an open sign-up", session.id);
      await tellTeam(mail, renderOrphanPaymentNotice(session.id), "orphan payment notice");
      return received();
    }
    if (existing.stripe_session_id !== session.id) {
      // The same link paid again: the seat stays as it is, the team refunds.
      console.error("workshop-webhook: another payment for a paid sign-up", session.id);
      await tellTeam(
        mail,
        renderSecondPaymentNotice(existing, existing.stripe_session_id, session.id),
        "second payment notice",
        existing.email,
      );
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
  if (sentError) console.error("workshop-webhook: confirmation time not stored", sentError.code);
  return received();
};

serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const webhookSecret = Deno.env.get("STRIPE_WORKSHOP_WEBHOOK_SECRET");
  const mail = readWorkshopMailConfig((key) => Deno.env.get(key));
  if (!webhookSecret || !mail) {
    // 5xx: Stripe keeps the event and sends it again once this is set up.
    console.error("workshop-webhook: not configured");
    return retryLater("not configured");
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "signature" }, 400);
  const body = await req.text();

  let event: Stripe.Event;
  try {
    // Only the signature check runs here. The library wants a key to start;
    // it is never used, because this function makes no call to Stripe.
    const stripe = new Stripe("no-api-calls", { apiVersion: "2023-10-16" });
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch {
    console.error("workshop-webhook: signature check failed");
    return json({ error: "signature" }, 400);
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return received();
  }
  const session = event.data.object as Stripe.Checkout.Session;
  const target = workshopSessionTarget(session);
  if (target.kind === "other") {
    console.log("workshop-webhook: not a workshop session, ignored");
    return received();
  }
  if (target.kind === "orphan") {
    // Paid through the bare link, without the form: no seat to mark.
    console.error("workshop-webhook: workshop payment without a sign-up id", session.id);
    if (session.payment_status === "paid") {
      await tellTeam(mail, renderOrphanPaymentNotice(session.id), "orphan payment notice");
    }
    return received();
  }
  try {
    return await handleWorkshopPayment(session, target.id, mail);
  } catch (error) {
    console.error("workshop-webhook failed:", (error as Error).message);
    return retryLater("failed");
  }
});
