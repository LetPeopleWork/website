// The workshop «KI sinnvoll nutzen» (src/pages/KiWorkshop.tsx): the facts the
// edge functions need, and the pure logic of the sign-up. No Deno and no
// network code in here, so vitest can test it through the @shared alias.
//
// Safety rules, keep them when editing:
// - Personal data lives only in public.workshop_registrations, which only the
//   service role can reach (supabase/migrations/0007 and 0009).
// - The workshop has its own Stripe account ("Consulting & Workshops") and its
//   own webhook (functions/workshop-webhook), apart from Lighthouse licenses.
//   A workshop Checkout Session also carries metadata kind "ki-workshop" and
//   never the keys customer_name / customer_email: the Lighthouse
//   stripe-webhook turns sessions with those keys into licenses, and it skips
//   workshop sessions (routeCheckoutSession).
// - No email goes to a participant before Stripe has confirmed the payment,
//   so nobody can use the form to send mail to someone else. An invoice
//   request mails only the team inbox; the team's invoice is the confirmation.
// - Workshop mail never goes out from the Lighthouse domain (Benjamin,
//   2026-12-05): readWorkshopMailConfig refuses it.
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
  /** Where the team gets paid sign-ups, invoice requests and problems (Peter, 2026-12-05). */
  teamInbox: "KIworkshop@letpeople.work",
  /** The Stripe account that takes the payments and sends the invoices. */
  stripeAccount: "Consulting & Workshops",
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
 * be turned back into the address. The database clears it after a day.
 * Without an address there is no code: everybody would share one limit and
 * block each other, so the per-email and overall limits apply alone.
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

const LIMITS = { name: 120, email: 254, company: 120, note: 1000, billingAddress: 300 } as const;
/** Shorter than "Firma, Strasse 1, 8000 Ort" cannot carry an invoice. */
const MIN_BILLING_ADDRESS = 10;
const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
// Control characters, including line breaks in one-line fields: they have no
// place in a name and would break the plain-text team mail.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/g;
// eslint-disable-next-line no-control-regex
const CONTROL_EXCEPT_NEWLINE = /[\u0000-\u0009\u000b-\u001f\u007f]/g;

/** "checkout": card or TWINT on Stripe now. "invoice": the team sends an invoice. */
export type Payment = "checkout" | "invoice";

/** What the team mails show about a person. */
export interface Contact {
  readonly name: string;
  readonly email: string;
  readonly company: string | null;
  readonly note: string | null;
}

export interface Registration extends Contact {
  readonly payment: Payment;
  /** Set only for an invoice. */
  readonly billingAddress: string | null;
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

  // A page from before the invoice option sends no payment: that was checkout.
  const payment = input.payment ?? "checkout";
  if (payment !== "checkout" && payment !== "invoice") return { kind: "invalid" };

  if (payment === "checkout") {
    return { kind: "ok", value: { name, email, company, note, payment, billingAddress: null } };
  }
  const billingAddress = optionalText(input.billingAddress, LIMITS.billingAddress, true);
  if (!billingAddress || billingAddress.length < MIN_BILLING_ADDRESS) return { kind: "invalid" };
  return { kind: "ok", value: { name, email, company, note, payment, billingAddress } };
};

/**
 * Which path a completed Checkout Session takes in the Lighthouse
 * stripe-webhook. Only sessions without a kind are license purchases
 * (create-payment sets none); workshop sessions are skipped there.
 */
export const routeCheckoutSession = (
  metadata: Record<string, string> | null | undefined,
): "ki-workshop" | "license" =>
  metadata?.kind === WORKSHOP_SESSION_KIND ? "ki-workshop" : "license";

/** What the Checkout offers, and what it falls back to when Stripe refuses TWINT. */
export const CHECKOUT_METHODS = ["card", "twint"] as const;
export const CARD_ONLY = ["card"] as const;

/**
 * The Checkout Session as Stripe's form-encoded API body. Called with fetch
 * instead of the SDK, so the parameters are exactly these and testable.
 * Card or TWINT, on the Stripe account KI_WORKSHOP.stripeAccount.
 */
export const checkoutSessionForm = (
  registration: Pick<Registration, "email">,
  registrationId: string,
  nowMs: number,
  methods: readonly string[] = CHECKOUT_METHODS,
): URLSearchParams => {
  const metadata = {
    kind: WORKSHOP_SESSION_KIND,
    registration_id: registrationId,
    workshop: KI_WORKSHOP.slug,
  };
  const form = new URLSearchParams({
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "chf",
    // Always CHF. With Adaptive Pricing (on in the Stripe account) a visitor
    // that Stripe places outside Switzerland first sees EUR and no TWINT,
    // while the page says "CHF 500, mit Karte oder TWINT".
    "adaptive_pricing[enabled]": "false",
    "line_items[0][price_data][unit_amount]": String(KI_WORKSHOP.amountRappen),
    "line_items[0][price_data][product_data][name]": `Workshop «${KI_WORKSHOP.title}», ${KI_WORKSHOP.dateLabel}`,
    customer_email: registration.email,
    client_reference_id: registrationId,
    locale: "de",
    expires_at: String(Math.floor(nowMs / 1000) + CHECKOUT_MINUTES * 60),
    success_url: `${KI_WORKSHOP.pageUrl}?anmeldung=bezahlt#anmelden`,
    cancel_url: `${KI_WORKSHOP.pageUrl}?anmeldung=abgebrochen#anmelden`,
  });
  methods.forEach((method, index) => form.set(`payment_method_types[${index}]`, method));
  for (const [key, value] of Object.entries(metadata)) {
    form.set(`metadata[${key}]`, value);
    form.set(`payment_intent_data[metadata][${key}]`, value);
  }
  return form;
};

/**
 * True when Stripe refused the session because of TWINT, as on 5 December
 * 2026 while Stripe reviewed TWINT ("The payment method type provided: twint
 * is invalid"). Then the sign-up asks again with card only, instead of failing
 * for everybody.
 */
export const stripeRefusedTwint = (status: number, body: unknown): boolean => {
  if (status !== 400 || typeof body !== "object" || body === null) return false;
  const error = (body as { error?: { param?: unknown; message?: unknown } }).error;
  const param = typeof error?.param === "string" ? error.param : "";
  const message = typeof error?.message === "string" ? error.message : "";
  return param.startsWith("payment_method_types") || /\btwint\b/i.test(message);
};

/** The same shape as MailgunConfig in mailgun.ts, without importing it here. */
export interface WorkshopMailConfig {
  readonly apiKey: string;
  readonly domain: string;
  readonly apiBase: string;
  readonly from: string;
}

/**
 * The workshop's own sender, e.g. "LetPeopleWork <workshop@letpeople.work>",
 * sent through the Mailgun domain mail.letpeople.work (a subdomain keeps the
 * sending reputation apart from the letpeople.work mailboxes; with relaxed
 * DMARC alignment it covers the From address on letpeople.work). Same Mailgun
 * account (key and region) as the rest, own domain and sender. Null when it is
 * missing, or when it is the Lighthouse domain or sender (by name, or the same
 * as MAILGUN_DOMAIN or MAILGUN_FROM): then the workshop takes no sign-ups.
 */
export const readWorkshopMailConfig = (env: (key: string) => string | undefined): WorkshopMailConfig | null => {
  const apiKey = env("MAILGUN_API_KEY");
  const apiBase = env("MAILGUN_API_BASE");
  const domain = env("WORKSHOP_MAILGUN_DOMAIN");
  const from = env("WORKSHOP_MAIL_FROM");
  if (!apiKey || !apiBase || !domain || !from) return null;
  if (/lighthouse/i.test(domain) || /lighthouse/i.test(from)) return null;
  const same = (a: string, b: string | undefined) => !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  if (same(domain, env("MAILGUN_DOMAIN")) || same(from, env("MAILGUN_FROM"))) return null;
  return { apiKey, apiBase, domain, from };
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

const contactLines = (person: Contact): string =>
  [
    `Name: ${person.name}`,
    `E-Mail: ${person.email}`,
    `Firma: ${person.company ?? "-"}`,
    `Was kostet Zeit: ${person.note ?? "-"}`,
  ].join("\n");

const seatLine = (seatsTaken: number, invoicesOpen: number): string =>
  `Belegte Plätze: ${seatsTaken} von ${KI_WORKSHOP.seats}${
    invoicesOpen > 0 ? `, davon ${invoicesOpen} per Rechnung noch nicht bezahlt` : ""
  }.`;

const STATUS_HELP =
  "Alle Anmeldungen: Supabase, Tabelle workshop_registrations. Rechnung bezahlt: status auf paid setzen. Abgesagt oder Fake: status auf cancelled setzen, dann ist der Platz wieder frei.";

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

/** What else the team must know about a payment that came in. */
export interface PaymentFacts {
  /** Seats per invoice that the same email also holds: that invoice must not go out too. */
  readonly invoicesFromThisEmail?: number;
  /** What Stripe took, in the smallest unit (Rappen); null when Stripe did not say. */
  readonly amountTotal?: number | null;
  readonly currency?: string | null;
}

const formatAmount = (amount: number | null | undefined, currency: string | null | undefined): string =>
  typeof amount === "number" ? `${(currency ?? "?").toUpperCase()} ${(amount / 100).toFixed(2)}` : "keinen Betrag";

/**
 * To the team inbox. Says plainly when more people hold seats than there are,
 * when one address paid twice or also asked for an invoice, and when Stripe
 * took another amount than the price.
 */
export const renderTeamNotice = (
  registration: Contact,
  seatsTaken: number,
  paymentsFromThisEmail = 1,
  invoicesOpen = 0,
  facts: PaymentFacts = {},
): Email => {
  const w = KI_WORKSHOP;
  const overbooked = seatsTaken > w.seats;
  const twice = paymentsFromThisEmail > 1;
  const alsoInvoice = (facts.invoicesFromThisEmail ?? 0) > 0;
  const wrongAmount =
    facts.amountTotal !== undefined &&
    (facts.amountTotal !== w.amountRappen || (facts.currency ?? "").toLowerCase() !== "chf");
  const paragraphs = [
    `Neue bezahlte Anmeldung (Karte oder TWINT) für «${w.title}» am ${w.dateLabel}.`,
    contactLines(registration),
    seatLine(seatsTaken, invoicesOpen),
    ...(overbooked
      ? ["ACHTUNG: mehr belegte Plätze als vorhanden. Die letzte Person zahlen wir zurück oder wir finden Platz."]
      : []),
    ...(twice
      ? [`ACHTUNG: diese E-Mail-Adresse hat ${paymentsFromThisEmail}-mal bezahlt. Eine Zahlung in Stripe zurückerstatten.`]
      : []),
    ...(alsoInvoice
      ? [
          "ACHTUNG: diese E-Mail-Adresse hat auch einen Platz per Rechnung. Diese Rechnung nicht senden oder in Stripe stornieren, und den Platz per Rechnung auf cancelled setzen.",
        ]
      : []),
    ...(wrongAmount
      ? [
          `ACHTUNG: Stripe meldet ${formatAmount(facts.amountTotal, facts.currency)}, der Preis ist CHF ${w.amountRappen / 100}. Bitte in Stripe prüfen.`,
        ]
      : []),
    `${STATUS_HELP} Zahlungen: Stripe, Konto ${w.stripeAccount}.`,
  ];
  const prefix = `${twice ? "DOPPELT BEZAHLT: " : ""}${alsoInvoice ? "DOPPELT ANGEMELDET: " : ""}${
    wrongAmount ? "BETRAG PRÜFEN: " : ""
  }${overbooked ? "ÜBERBUCHT: " : ""}`;
  return {
    subject: `${prefix}Anmeldung KI-Workshop: ${registration.name} (${seatsTaken}/${w.seats})`,
    text: paragraphs.join("\n\n"),
    html: paragraphsToHtml(paragraphs),
  };
};

/**
 * To the team inbox: somebody chose "per Rechnung". The seat is held; the
 * person got no mail from us, so the team's invoice is the first contact.
 */
export const renderInvoiceRequestNotice = (
  registration: Contact & { readonly billingAddress: string },
  seatsTaken: number,
): Email => {
  const w = KI_WORKSHOP;
  const paragraphs = [
    `Neue Anmeldung per Rechnung für «${w.title}» am ${w.dateLabel}. Der Platz ist gehalten.`,
    contactLines(registration),
    `Rechnungsadresse:\n${registration.billingAddress}`,
    seatLine(seatsTaken, 0).replace(/\.$/, " (mit dieser Anmeldung)."),
    `Bitte prüfen und die Rechnung über CHF ${w.amountRappen / 100} senden (Stripe, Konto ${w.stripeAccount}, Rechnungen). Von uns ging noch keine E-Mail an diese Person: die Rechnung ist ihre Bestätigung.`,
    STATUS_HELP,
  ];
  return {
    subject: `Rechnung senden: KI-Workshop, ${registration.name} (${seatsTaken}/${w.seats})`,
    text: paragraphs.join("\n\n"),
    html: paragraphsToHtml(paragraphs),
  };
};

/** To the team inbox: Stripe reports a payment, but no open sign-up matches. */
export const renderOrphanPaymentNotice = (sessionId: string, stripeAccount: string = KI_WORKSHOP.stripeAccount): Email => {
  const paragraphs = [
    "Stripe meldet eine bezahlte Workshop-Anmeldung, die in workshop_registrations nicht offen ist.",
    `Stripe-Konto: ${stripeAccount}\nStripe Checkout Session: ${sessionId}`,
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
