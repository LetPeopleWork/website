// The workshop «KI sinnvoll nutzen» (src/pages/KiWorkshop.tsx): the facts the
// edge functions need, and the pure logic of the sign-up. No Deno and no
// network code in here, so vitest can test it through the @shared alias.
//
// Safety rules, keep them when editing:
// - Personal data lives only in public.workshop_registrations, which only the
//   service role can reach (supabase/migrations/0007 and 0009).
// - Payments go to the Stripe account "Consulting & Workshops", apart from
//   Lighthouse licenses, through one Payment Link made in its dashboard
//   (KI_WORKSHOP.paymentLinkUrl). The site holds no API key of that account:
//   register-workshop only adds the sign-up's id (client_reference_id) to the
//   link, and functions/workshop-webhook, with that account's signing secret,
//   accepts only sessions of that link (workshopSessionTarget). The Lighthouse
//   stripe-webhook still skips sessions with metadata kind "ki-workshop"
//   (routeCheckoutSession), left from the first version.
// - No email goes to a participant before Stripe has confirmed the payment,
//   so nobody can use the form to send mail to someone else. An invoice
//   request mails only the team inbox; the team's invoice is the confirmation.
// - Workshop mail shows the sender workshop@letpeople.work, never a Lighthouse
//   address (Benjamin, 2026-12-05). It goes through the site's one Mailgun
//   domain, like every other mail of the site (readWorkshopMailConfig).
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
  /**
   * The Payment Link in that account (CHF 500, quantity 1, back to pageUrl
   * with ?anmeldung=bezahlt), made in the dashboard on 2026-12-05. Its id is
   * how workshop-webhook knows a session is a workshop payment.
   */
  paymentLinkUrl: "https://buy.stripe.com/9B614g8Y95g0diO8RjgIo00",
  paymentLinkId: "plink_1UjMLD46ocAnoOoP9fJO3ZIE",
  /** The sender people see; replies reach the team through the letpeople.work catch-all. */
  mailFrom: "LetPeopleWork <workshop@letpeople.work>",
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

/**
 * Where a sign-up pays: the workshop's Payment Link with the sign-up's id as
 * client_reference_id, so the webhook finds the row, and the email filled in.
 * Price, payment methods and the way back are set on the link in Stripe.
 */
export const paymentLinkFor = (registrationId: string, email: string): string => {
  const query = new URLSearchParams({ client_reference_id: registrationId, prefilled_email: email, locale: "de" });
  return `${KI_WORKSHOP.paymentLinkUrl}?${query.toString()}`;
};

const REGISTRATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * What a completed Checkout Session in the workshop's Stripe account is:
 * - "other": not from the workshop's Payment Link (another sale): ignore it.
 * - "orphan": from the link, but without a sign-up id (somebody used the bare
 *   link): the team must look at it.
 * - "registration": the sign-up with this id paid.
 */
export type WorkshopSessionTarget =
  | { readonly kind: "other" }
  | { readonly kind: "orphan" }
  | { readonly kind: "registration"; readonly id: string };

export const workshopSessionTarget = (session: {
  readonly payment_link?: unknown;
  readonly client_reference_id?: unknown;
}): WorkshopSessionTarget => {
  if (session.payment_link !== KI_WORKSHOP.paymentLinkId) return { kind: "other" };
  const id = session.client_reference_id;
  return typeof id === "string" && REGISTRATION_ID.test(id) ? { kind: "registration", id } : { kind: "orphan" };
};

/** The same shape as MailgunConfig in mailgun.ts, without importing it here. */
export interface WorkshopMailConfig {
  readonly apiKey: string;
  readonly domain: string;
  readonly apiBase: string;
  readonly from: string;
}

/**
 * The site's Mailgun settings, the same as every other mail of the site, with
 * the workshop's own sender KI_WORKSHOP.mailFrom instead of MAILGUN_FROM.
 * Mailgun signs with the site's sending domain, a subdomain of letpeople.work,
 * which DMARC with relaxed alignment (the default) accepts for a sender on
 * letpeople.work. Null while a setting is missing: then the workshop takes no
 * sign-ups.
 */
export const readWorkshopMailConfig = (env: (key: string) => string | undefined): WorkshopMailConfig | null => {
  const apiKey = env("MAILGUN_API_KEY");
  const apiBase = env("MAILGUN_API_BASE");
  const domain = env("MAILGUN_DOMAIN");
  if (!apiKey || !apiBase || !domain) return null;
  return { apiKey, apiBase, domain, from: KI_WORKSHOP.mailFrom };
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

// An invoice seat counts as taken whether it is paid or not (0009), so the
// line names invoice seats without claiming they are unpaid, and nobody has to
// change the status when an invoice is paid.
const seatLine = (seatsTaken: number, invoiceSeats: number): string =>
  `Belegte Plätze: ${seatsTaken} von ${KI_WORKSHOP.seats}${
    invoiceSeats > 0 ? `, davon ${invoiceSeats} per Rechnung` : ""
  }.`;

// The one step the team still needs (Peter, 5 Dec 2026: friendly, no list).
const FREE_SEAT = "geben wir den Platz wieder frei: in Supabase den Status auf «cancelled» setzen.";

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
  /** What the person saw and paid when Stripe showed another currency, e.g. "EUR 531.20". */
  readonly paidAs?: string;
}

const formatAmount = (amount: number | null | undefined, currency: string | null | undefined): string =>
  typeof amount === "number" ? `${(currency ?? "?").toUpperCase()} ${(amount / 100).toFixed(2)}` : "keinen Betrag";

const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);
const textOrNull = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

/**
 * The amount of a paid session in the currency of the price. Payment Links
 * always use Stripe's Adaptive Pricing (Stripe dashboard, 5 Dec 2026): a person
 * whom Stripe places abroad may pay in, say, EUR. Then amount_total and
 * currency are in EUR, and currency_conversion holds the price's CHF amount.
 * Without that, a payment in EUR would look like a wrong amount.
 */
export const amountInPriceCurrency = (session: {
  readonly amount_total?: unknown;
  readonly currency?: unknown;
  readonly currency_conversion?: unknown;
}): Pick<PaymentFacts, "amountTotal" | "currency" | "paidAs"> => {
  const paid = { amountTotal: numberOrNull(session.amount_total), currency: textOrNull(session.currency) };
  const conversion = session.currency_conversion;
  if (!conversion || typeof conversion !== "object") return paid;
  const { amount_total: sourceAmount, source_currency: sourceCurrency } = conversion as Record<string, unknown>;
  if (numberOrNull(sourceAmount) === null || textOrNull(sourceCurrency) === null) return paid;
  return {
    amountTotal: numberOrNull(sourceAmount),
    currency: textOrNull(sourceCurrency),
    paidAs: formatAmount(paid.amountTotal, paid.currency),
  };
};

/**
 * To the team inbox. Says plainly when more people hold seats than there are,
 * when one address paid twice or also asked for an invoice, and when Stripe
 * took another amount than the price.
 */
export const renderTeamNotice = (
  registration: Contact,
  seatsTaken: number,
  paymentsFromThisEmail = 1,
  invoiceSeats = 0,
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
    seatLine(seatsTaken, invoiceSeats),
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
    ...(facts.paidAs
      ? [`Die Person zahlte in ihrer Währung: ${facts.paidAs}. Stripe zahlt in CHF aus.`]
      : []),
    `Die Zahlung findest du in Stripe, Konto «${w.stripeAccount}». Sagt jemand ab, ${FREE_SEAT}`,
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
    `Ist die Rechnung bezahlt, ist nichts weiter zu tun. Sagt die Person ab oder ist die Anmeldung nicht echt, ${FREE_SEAT}`,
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

/**
 * To the team inbox: another payment for a sign-up that is already paid. A
 * Payment Link with the same sign-up id can be paid more than once, for
 * example from two browser tabs.
 */
export const renderSecondPaymentNotice = (
  registration: Contact,
  paidSessionId: string | null,
  newSessionId: string,
): Email => {
  const paragraphs = [
    "Für diese Anmeldung kam eine weitere Zahlung. Der Platz war schon bezahlt.",
    contactLines(registration),
    `Erste Zahlung, Stripe Checkout Session: ${paidSessionId ?? "keine (von Hand auf paid gesetzt)"}\nWeitere Zahlung, Stripe Checkout Session: ${newSessionId}`,
    `Bitte die weitere Zahlung in Stripe zurückerstatten (Konto ${KI_WORKSHOP.stripeAccount}). Die Person bekam keine zweite Bestätigung.`,
  ];
  return {
    subject: `DOPPELT BEZAHLT: KI-Workshop, ${registration.name}`,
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
