// A guard for the public forms whose functions send mail:
//   capture-lead   the assessment results, to the address the visitor typed
//   request-trial  a note to the team about a trial request
//   submit-survey  a note to the team about a survey answer
// and for the licence purchase:
//   create-payment a Stripe check-out page (no mail)
// Anyone can call these functions, and the browser key is public. Without a
// limit, a script could send mail from our Mailgun account and our domain to
// any address, as often as it likes, and fill the leads table; or open
// check-out pages on our Stripe account without end, to try stolen cards on
// them. So each call takes one unit of a quota before anything is stored,
// sent or asked of Stripe, and is refused when the quota is used up (Peter,
// 30 Dec 2026: "Rate-limit the mail-sending Supabase functions" and
// "Rate-limit create-payment"). The counting is in the database:
// supabase/migrations/0012_mail_quota.sql.
//
// Real use is small: in 2026 Plausible counted 1 completed assessment, 3
// trial requests and no survey. The limits are far above that. What they
// stop is volume: a script gets at most `overall` mails out per form and day.
// Only the assessment mails an outside address, so its limit is the tight
// one; the other two mail only our own inbox and allow much more.
// The price: on a day a script uses up a quota, real visitors of that form
// are refused too, and see the form's normal error message. So that this is
// never silent, the call that takes the last unit of a form's day mails the
// team once (supabase/_shared/limitNotice.ts), and each refusal is written to
// the function's log ("daily limit reached").
//
// The sender is the first address in x-forwarded-for. It can be faked, so the
// overall limit does not depend on it. The database holds only one-way codes
// of the sender and the email address (keyed with a server secret, and with
// the form's name, so codes of two forms cannot be matched), and for at most
// one day: the window is 23 hours, and an hourly job deletes older rows.
// The survey promises anonymity, so it keeps no code at all, only the count.

export type MailForm = "capture-lead" | "request-trial" | "submit-survey";
/** Every form with a quota: the mail forms and the licence purchase. */
export type QuotaForm = MailForm | "create-payment";

export interface MailLimits {
  /** Calls with the same email address. */
  readonly perEmail: number;
  /** Calls from the same network address. */
  readonly perSender: number;
  /** All calls to the form together. */
  readonly overall: number;
}

/**
 * Per rolling 23 hours (see the header). perSender 10 leaves room for a
 * group in one office or workshop room, which shares one network address.
 */
export const MAIL_LIMITS: Readonly<Record<MailForm, MailLimits>> = {
  // Mail to an outside address: the one that matters most.
  "capture-lead": { perEmail: 3, perSender: 10, overall: 20 },
  // Mail to our own inbox only.
  "request-trial": { perEmail: 3, perSender: 10, overall: 50 },
  // Mail to our own inbox only; counted overall only (no codes, see header).
  "submit-survey": { perEmail: 3, perSender: 10, overall: 100 },
};

/**
 * The licence purchase sends no mail, but each call opens a check-out page on
 * which anyone can try cards. A buyer needs one, or a few after a cancel; in
 * the 30 days before 30 Dec 2026 Plausible counted no check-out at all.
 */
export const PAYMENT_LIMITS: MailLimits = { perEmail: 5, perSender: 10, overall: 30 };

const limitsFor = (form: QuotaForm): MailLimits =>
  form === "create-payment" ? PAYMENT_LIMITS : MAIL_LIMITS[form];

/** A form is a few short fields; anything bigger is not a person typing. */
export const MAX_BODY_BYTES: Readonly<Record<MailForm, number>> = {
  "capture-lead": 2 * 1024,
  "request-trial": 4 * 1024,
  "submit-survey": 32 * 1024,
};

/** What the browser gets when the function fails: never an upstream message. */
export const UNAVAILABLE = { error: "unavailable" } as const;
/** What the browser gets when the quota is used up (status 429). */
export const BUSY = { error: "busy" } as const;

// Where Stripe may send a buyer back to. Until 30 Dec 2026 create-payment
// took the caller's Origin header as it was, so anyone could make a check-out
// for our licence that ends on a page of their own.
const SITE = "https://letpeople.work";
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?letpeople\.work$/, /^http:\/\/localhost:\d+$/];
/** The caller's origin when it is our site (or local development), else our site. */
export const returnOrigin = (origin: string | null): string =>
  origin && ALLOWED_ORIGINS.some((pattern) => pattern.test(origin)) ? origin : SITE;

/** The first address in x-forwarded-for, or null when there is none. */
export const senderAddress = (forwardedFor: string | null): string | null => {
  const first = (forwardedFor ?? "").split(",")[0].trim();
  return first.length > 0 ? first : null;
};

export const normalEmail = (email: string): string => email.trim().toLowerCase();

/**
 * One plain address. No <>()",;: anywhere, so a value such as
 * `x<someone@example.com>` cannot slip a second address or a display name
 * into the To line, and cannot dodge the per-email limit. Same rule as the
 * workshop form (supabase/_shared/kiWorkshop.ts).
 */
export const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

/** A one-way code, keyed with a server secret: without it, it cannot be turned back. */
export const keyedHash = async (secret: string, purpose: string, value: string): Promise<string> => {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`${purpose}|${value}`));
  return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 32);
};

/** The part of the Supabase client that takeMailQuota uses. */
export interface QuotaDb {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }>;
}

export type QuotaResult = "ok" | "busy" | "error";

export interface QuotaRequest {
  /** The address the form carries, or null when it has none. */
  readonly email: string | null;
  readonly forwardedFor: string | null;
  /** The key for the one-way codes: the service role key, never sent anywhere. */
  readonly secret: string;
  /**
   * Called once when this call takes the last unit of the form's overall
   * limit, before the call goes on. A failure here never stops the call.
   */
  readonly onLastUnit?: () => Promise<void>;
}

/**
 * Takes one unit of the form's quota. "ok": go on. "busy": refuse with 429.
 * "error": the quota could not be checked; refuse too, so that a broken
 * check never turns into no limit.
 */
export const takeMailQuota = async (db: QuotaDb, form: QuotaForm, request: QuotaRequest): Promise<QuotaResult> => {
  try {
    const limits = limitsFor(form);
    const sender = senderAddress(request.forwardedFor);
    const [emailHash, senderHash] = await Promise.all([
      request.email ? keyedHash(request.secret, `mail-email|${form}`, normalEmail(request.email)) : null,
      sender ? keyedHash(request.secret, `mail-sender|${form}`, sender) : null,
    ]);
    const { data, error } = await db.rpc("take_mail_quota", {
      p_form: form,
      p_email_hash: emailHash,
      p_sender_hash: senderHash,
      p_per_email: limits.perEmail,
      p_per_sender: limits.perSender,
      p_overall: limits.overall,
    });
    if (error) {
      // The code only (for example 42883: the function is missing, 42501: no
      // permission), never the message, which can quote the input.
      console.error(`${form}: quota check failed, code ${errorCode(error)}`);
      return "error";
    }
    if (data === "ok") return "ok";
    if (data === "last") {
      console.warn(`${form}: daily limit now used up`);
      try {
        await request.onLastUnit?.();
      } catch {
        console.error(`${form}: limit notice not sent`);
      }
      return "ok";
    }
    if (data === "busy") {
      console.warn(`${form}: daily limit reached`);
      return "busy";
    }
    // Anything else (for example an older version of the database function)
    // is not an answer this code knows: refuse, as for a failed check.
    console.error(`${form}: quota check gave an unknown answer`);
    return "error";
  } catch {
    console.error(`${form}: quota check failed, no answer`);
    return "error";
  }
};

const errorCode = (error: unknown): string => {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  return typeof code === "string" && /^[A-Za-z0-9_]{1,16}$/.test(code) ? code : "unknown";
};

const FORM_NAMES: Readonly<Record<QuotaForm, string>> = {
  "capture-lead": "the assessment (results mail)",
  "request-trial": "the trial request",
  "submit-survey": "the user survey",
  "create-payment": "the license purchase",
};

/**
 * The team mail when a form's daily limit is used up. Only the form and its
 * limit: nothing a caller typed.
 */
export const renderLimitNotice = (form: QuotaForm): { subject: string; text: string; html: string } => {
  const name = FORM_NAMES[form];
  const { overall } = limitsFor(form);
  const lines = [
    `On letpeople.work, ${name} has used its daily limit: ${overall} calls in 23 hours.`,
    "Until older calls are more than 23 hours old, every further call is refused, also from real visitors.",
    "",
    form === "create-payment"
      ? "Buyers now see \"Failed to create payment session\". If one writes to us, send a Stripe payment link by hand."
      : "Visitors now see the form's error message.",
    "If our own traffic cannot explain this, a script is probably using up the limit.",
    "The limits are in supabase/_shared/publicForms.ts (MAIL_LIMITS, PAYMENT_LIMITS).",
  ];
  const text = lines.join("\n");
  return { subject: `Daily limit used up: ${name}`, text, html: `<pre>${escapeHtml(text)}</pre>` };
};

/** The license purchase form, as the Lighthouse page sends it. */
export interface Purchase {
  readonly name: string;
  readonly email: string;
  readonly organization: string;
  /** yyyy-MM-dd, or null for "today". */
  readonly validFrom: string | null;
}

// No control characters or line breaks: the values go through Stripe's
// metadata into the license workflow. Same rule as the workshop form.
// eslint-disable-next-line no-control-regex
const CONTROL =/[\u0000-\u001f\u007f]/;
const field = (value: unknown, max: number): string | null => {
  if (typeof value !== "string" || CONTROL.test(value)) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
};
/** A real calendar day: 2026-13-01 or 2026-02-30 is refused. */
const isDay = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === value;
};

/** The purchase, or null when a field is missing, too long or malformed. */
export const parsePurchase = (body: unknown): Purchase | null => {
  if (typeof body !== "object" || body === null) return null;
  const candidate = body as Record<string, unknown>;
  const name = field(candidate.name, 200);
  const email = field(candidate.email, 254);
  if (!name || !email || !EMAIL_PATTERN.test(email)) return null;
  const organization = candidate.organization === undefined || candidate.organization === ""
    ? ""
    : field(candidate.organization, 200);
  if (organization === null) return null;
  const validFrom = candidate.validFrom === undefined || candidate.validFrom === ""
    ? null
    : typeof candidate.validFrom === "string" && isDay(candidate.validFrom)
      ? candidate.validFrom
      : undefined;
  if (validFrom === undefined) return null;
  return { name, email, organization, validFrom };
};

/** The body as JSON, or `invalid` when it is too big or not JSON. */
export const readJsonBody = async (
  req: Request,
  maxBytes: number,
): Promise<{ readonly ok: true; readonly body: unknown } | { readonly ok: false }> => {
  // A declared size that is too big is refused before the body is read.
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false };
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > maxBytes) return { ok: false };
  try {
    return { ok: true, body: JSON.parse(raw) };
  } catch {
    return { ok: false };
  }
};

export const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
