// The workshop «KI sinnvoll nutzen» (src/pages/KiWorkshop.tsx): the facts the
// edge functions need, and the pure logic of the sign-up. No Deno and no
// network code in here, so vitest can test it through the @shared alias.
//
// Safety rules, keep them when editing:
// - Personal data lives only in public.workshop_registrations, which only the
//   service role can reach (supabase/migrations/0007_workshop_registrations.sql).
// - A workshop Checkout Session carries metadata kind "ki-workshop" and never
//   the keys customer_name / customer_email: stripe-webhook turns sessions with
//   those keys into Lighthouse licenses. routeCheckoutSession() decides.
// - No email goes to a participant before Stripe has confirmed the payment,
//   so nobody can use the form to send mail to someone else.
// - The page shows the same facts: src/features/ki-workshop/workshop.ts, kept
//   equal by src/features/ki-workshop/workshop.parity.test.ts.

export const KI_WORKSHOP = {
  /** One row set per run; a second run gets a new slug. */
  slug: "ki-sinnvoll-nutzen-2027-02-05",
  title: "KI sinnvoll nutzen",
  dateLabel: "Freitag, 5. Februar 2027",
  timeLabel: "09:00 bis 13:00 Uhr",
  placeLabel: "Flex Kalkbreite, Kalkbreitestrasse 6, 8003 Zürich",
  /** CHF 500 in Rappen, the smallest unit Stripe takes. */
  amountRappen: 50_000,
  seats: 10,
  pageUrl: "https://letpeople.work/ki-sinnvoll-nutzen/",
  contact: "training@letpeople.work",
  /** Where the team gets paid sign-ups and problems (Peter, 2026-12-05). */
  teamInbox: "KIworkshop@letpeople.work",
  /** Sign-up closes at the end of Wednesday 3 February, Swiss time (CET). */
  closesAtIso: "2027-02-03T23:00:00Z",
  closesLabel: "Mittwoch, 3. Februar 2027",
  cancellation: [
    "Bis 7 Tage vorher (29. Januar 2027) kannst du dich kostenlos abmelden und bekommst den ganzen Betrag zurück.",
    "Danach erstatten wir nichts mehr, aber eine andere Person kann deinen Platz übernehmen.",
  ],
  guarantee: "Findet garantiert statt.",
} as const;

export const WORKSHOP_SESSION_KIND = "ki-workshop";

/** A sign-up is a few short fields; anything bigger is not a person typing. */
export const MAX_BODY_BYTES = 8 * 1024;

/**
 * How long Stripe keeps a Checkout Session open. Stripe refuses less than 30
 * minutes from its own clock, so 35 leaves room for delay and clock drift.
 */
export const CHECKOUT_MINUTES = 35;

/** The server's own check; the page hides the form at the same moment. */
export const signUpOpen = (nowMs: number): boolean => nowMs < Date.parse(KI_WORKSHOP.closesAtIso);

/**
 * A one-way code for the sender's network address, so one sender cannot fill
 * the open sign-ups. Keyed with a server secret: without it, the code cannot
 * be turned back into the address. Stored only on unpaid rows. Without an
 * address there is no code: everybody would share one limit and block each
 * other, so the per-email and overall limits apply alone.
 */
export const clientFingerprint = async (forwardedFor: string | null, secret: string): Promise<string | null> => {
  const ip = (forwardedFor ?? "").split(",")[0].trim();
  if (!ip) return null;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`ki-workshop|${ip}`));
  return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 32);
};

const LIMITS = { name: 120, email: 254, company: 120, note: 1000 } as const;
const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
// Control characters, including line breaks in one-line fields: they have no
// place in a name and would break the plain-text team mail.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/g;
// eslint-disable-next-line no-control-regex
const CONTROL_EXCEPT_NEWLINE = /[\u0000-\u0009\u000b-\u001f\u007f]/g;

export interface Registration {
  readonly name: string;
  readonly email: string;
  readonly company: string | null;
  readonly note: string | null;
}

export type ParsedRegistration =
  | { readonly kind: "ok"; readonly value: Registration }
  | { readonly kind: "invalid" }
  /** The hidden field was filled: a bot. Answer as if it worked, store nothing. */
  | { readonly kind: "bot" };

const oneLine = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const clean = value.replace(CONTROL, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? null : clean;
};

const optionalText = (value: unknown, max: number, multiline: boolean): string | null | undefined => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const clean = multiline
    ? value.replace(CONTROL_EXCEPT_NEWLINE, " ").replace(/\n{3,}/g, "\n\n").trim()
    : value.replace(CONTROL, " ").replace(/\s+/g, " ").trim();
  if (clean.length > max) return undefined;
  return clean.length === 0 ? null : clean;
};

export const parseRegistration = (body: unknown): ParsedRegistration => {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { kind: "invalid" };
  const input = body as Record<string, unknown>;

  if (typeof input.website === "string" && input.website.trim() !== "") return { kind: "bot" };
  if (input.acceptTerms !== true) return { kind: "invalid" };

  const name = oneLine(input.name, LIMITS.name);
  if (!name || name.length < 2) return { kind: "invalid" };

  const email = oneLine(input.email, LIMITS.email);
  if (!email || !EMAIL_PATTERN.test(email)) return { kind: "invalid" };

  const company = optionalText(input.company, LIMITS.company, false);
  const note = optionalText(input.note, LIMITS.note, true);
  if (company === undefined || note === undefined) return { kind: "invalid" };

  return { kind: "ok", value: { name, email, company, note } };
};

/**
 * Which path a completed Checkout Session takes in stripe-webhook. Only
 * sessions without a kind are license purchases (create-payment sets none).
 */
export const routeCheckoutSession = (
  metadata: Record<string, string> | null | undefined,
): "ki-workshop" | "license" =>
  metadata?.kind === WORKSHOP_SESSION_KIND ? "ki-workshop" : "license";

/**
 * The Checkout Session as Stripe's form-encoded API body. Called with fetch
 * instead of the SDK, so the parameters are exactly these and testable.
 * Card or TWINT, on the LetPeopleWork Stripe account; nothing else is offered.
 */
export const checkoutSessionForm = (
  registration: Registration,
  registrationId: string,
  nowMs: number,
): URLSearchParams => {
  const metadata = {
    kind: WORKSHOP_SESSION_KIND,
    registration_id: registrationId,
    workshop: KI_WORKSHOP.slug,
  };
  const form = new URLSearchParams({
    mode: "payment",
    "payment_method_types[0]": "card",
    "payment_method_types[1]": "twint",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "chf",
    // Always CHF. With Adaptive Pricing (on in the Stripe account) a visitor
    // that Stripe places outside Switzerland first sees EUR and no TWINT,
    // while the page says "CHF 500, mit Karte oder TWINT".
    "adaptive_pricing[enabled]": "false",
    // TEMPORARY live test of TWINT, webhook and mails: Stripe charges CHF 1.
    // Revert this commit right after the test.
    "line_items[0][price_data][unit_amount]": "100",
    "line_items[0][price_data][product_data][name]": `Workshop «${KI_WORKSHOP.title}», ${KI_WORKSHOP.dateLabel}`,
    customer_email: registration.email,
    client_reference_id: registrationId,
    locale: "de",
    expires_at: String(Math.floor(nowMs / 1000) + CHECKOUT_MINUTES * 60),
    success_url: `${KI_WORKSHOP.pageUrl}?anmeldung=bezahlt#anmelden`,
    cancel_url: `${KI_WORKSHOP.pageUrl}?anmeldung=abgebrochen#anmelden`,
  });
  for (const [key, value] of Object.entries(metadata)) {
    form.set(`metadata[${key}]`, value);
    form.set(`payment_intent_data[metadata][${key}]`, value);
  }
  return form;
};

const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?letpeople\.work$/, /^http:\/\/localhost:\d+$/];

/** CORS for the browser form; any other origin gets our own and is refused by the browser. */
export const corsHeadersFor = (origin: string | null): Record<string, string> => ({
  "Access-Control-Allow-Origin":
    origin && ALLOWED_ORIGINS.some((pattern) => pattern.test(origin)) ? origin : "https://letpeople.work",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
});

export const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export interface Email {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

const paragraphsToHtml = (paragraphs: readonly string[]): string =>
  `<html><body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">${paragraphs
    .map((p) => `<p>${escapeHtml(p).replaceAll("\n", "<br />")}</p>`)
    .join("")}</body></html>`;

/** To the participant, once Stripe has confirmed the payment. */
export const renderParticipantConfirmation = (registration: Pick<Registration, "name">): Email => {
  const w = KI_WORKSHOP;
  const paragraphs = [
    `Hallo ${registration.name}`,
    `Danke für deine Anmeldung zum Workshop «${w.title}». Deine Zahlung ist angekommen, dein Platz ist reserviert.`,
    `Wann: ${w.dateLabel}, ${w.timeLabel}\nWo: ${w.placeLabel}\n${w.guarantee}`,
    "So geht es weiter: Wir melden uns in den nächsten Tagen für das Vorgespräch. Darin finden wir deinen Startpunkt und richten alles ein, damit es vor Ort direkt losgeht. Nach dem halben Tag folgen zwei virtuelle Deep Dives.",
    `Abmeldung:\n${w.cancellation.map((line) => `- ${line}`).join("\n")}`,
    `Fragen? Antworte einfach auf diese E-Mail oder schreib an ${w.contact}.`,
    "Wir freuen uns auf dich.\nPeter und Benjamin, LetPeopleWork",
  ];
  return {
    subject: `Anmeldung bestätigt: ${w.title}, ${w.dateLabel}`,
    text: paragraphs.join("\n\n"),
    html: paragraphsToHtml(paragraphs),
  };
};

/**
 * To the team inbox. Says plainly when more people paid than there are seats,
 * and when one address paid twice.
 */
export const renderTeamNotice = (
  registration: Registration,
  paidSeats: number,
  paymentsFromThisEmail = 1,
): Email => {
  const w = KI_WORKSHOP;
  const overbooked = paidSeats > w.seats;
  const twice = paymentsFromThisEmail > 1;
  const paragraphs = [
    `Neue bezahlte Anmeldung für «${w.title}» am ${w.dateLabel}.`,
    [
      `Name: ${registration.name}`,
      `E-Mail: ${registration.email}`,
      `Firma: ${registration.company ?? "-"}`,
      `Was kostet Zeit: ${registration.note ?? "-"}`,
    ].join("\n"),
    `Bezahlte Plätze: ${paidSeats} von ${w.seats}.`,
    ...(overbooked
      ? ["ACHTUNG: mehr bezahlte Anmeldungen als Plätze. Die letzte Person zahlen wir zurück oder wir finden Platz."]
      : []),
    ...(twice
      ? [`ACHTUNG: diese E-Mail-Adresse hat ${paymentsFromThisEmail}-mal bezahlt. Eine Zahlung in Stripe zurückerstatten.`]
      : []),
    "Alle Anmeldungen: Supabase, Tabelle workshop_registrations. Zahlungen: Stripe.",
  ];
  return {
    subject: `${twice ? "DOPPELT BEZAHLT: " : ""}${overbooked ? "ÜBERBUCHT: " : ""}Anmeldung KI-Workshop: ${registration.name} (${paidSeats}/${w.seats})`,
    text: paragraphs.join("\n\n"),
    html: paragraphsToHtml(paragraphs),
  };
};

/** To the team inbox: Stripe reports a payment, but no open sign-up matches. */
export const renderOrphanPaymentNotice = (sessionId: string): Email => {
  const paragraphs = [
    "Stripe meldet eine bezahlte Workshop-Anmeldung, die in workshop_registrations nicht offen ist.",
    `Stripe Checkout Session: ${sessionId}`,
    "Bitte in Stripe nachsehen und die Person kontaktieren.",
  ];
  return {
    subject: "KI-Workshop: Zahlung ohne passende Anmeldung",
    text: paragraphs.join("\n\n"),
    html: paragraphsToHtml(paragraphs),
  };
};

/** To the team inbox: the seat is paid, but the confirmation never went out. */
export const renderConfirmationFailedNotice = (
  registration: Pick<Registration, "name" | "email">,
  sessionId: string,
  hours: number,
): Email => {
  const paragraphs = [
    `Die Zahlung ist angekommen und der Platz gebucht, aber die Bestätigung an ${registration.email} ging seit ${hours} Stunden nicht raus.`,
    `Bitte von Hand schreiben. Stripe Checkout Session: ${sessionId}`,
  ];
  return {
    subject: `KI-Workshop: Bestätigung an ${registration.name} nicht versandt`,
    text: paragraphs.join("\n\n"),
    html: paragraphsToHtml(paragraphs),
  };
};
