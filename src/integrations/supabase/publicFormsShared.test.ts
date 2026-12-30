import { afterEach, describe, expect, it, vi } from "vitest";
import migrationSql from "../../../supabase/migrations/0012_mail_quota.sql?raw";
import captureLeadSource from "../../../supabase/functions/capture-lead/index.ts?raw";
import requestTrialSource from "../../../supabase/functions/request-trial/index.ts?raw";
import submitSurveySource from "../../../supabase/functions/submit-survey/index.ts?raw";
import createPaymentSource from "../../../supabase/functions/create-payment/index.ts?raw";
import legalInfoSource from "../../components/LegalInfoDialog.tsx?raw";
import {
  BUSY,
  EMAIL_PATTERN,
  MAIL_LIMITS,
  MAX_BODY_BYTES,
  PAYMENT_LIMITS,
  UNAVAILABLE,
  escapeHtml,
  keyedHash,
  normalEmail,
  parsePurchase,
  readJsonBody,
  renderLimitNotice,
  returnOrigin,
  senderAddress,
  takeMailQuota,
  type MailForm,
  type QuotaDb,
} from "@shared/publicForms";

// The functions run on Deno and are not loaded here. Their helpers are tested
// by behaviour above; for the functions and the migration, these tests read
// the source as text (?raw). The migration's behaviour is checked in the
// database after it runs (see the SQL check in the hand-over).
const FORMS = Object.keys(MAIL_LIMITS) as MailForm[];
const SECRET = "test-secret";
type RpcArgs = Record<string, unknown>;

const dbAnswering = (answer: { data: unknown; error: unknown }) => {
  const rpc = vi.fn(async (_fn: string, _args: RpcArgs) => answer);
  return { db: { rpc } as QuotaDb, rpc };
};
const argsOf = (rpc: ReturnType<typeof dbAnswering>["rpc"]): RpcArgs => rpc.mock.calls[0][1];
const quiet = () => ({
  warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
  error: vi.spyOn(console, "error").mockImplementation(() => {}),
});

afterEach(() => vi.restoreAllMocks());

describe("the limits of the public mail forms (Peter, 30 Dec 2026)", () => {
  it("covers the three forms that send mail, with the tightest limit on the one that mails outside addresses", () => {
    expect([...FORMS].sort()).toEqual(["capture-lead", "request-trial", "submit-survey"]);
    for (const form of FORMS) {
      const { perEmail, perSender, overall } = MAIL_LIMITS[form];
      expect(perEmail).toBeGreaterThan(0);
      expect(perEmail).toBeLessThanOrEqual(perSender);
      expect(perSender).toBeLessThanOrEqual(overall);
      expect(overall).toBeLessThanOrEqual(100);
    }
    // The results mail goes to whatever address the caller typed.
    expect(MAIL_LIMITS["capture-lead"].overall).toBeLessThanOrEqual(20);
    for (const form of FORMS) {
      expect(MAIL_LIMITS["capture-lead"].overall).toBeLessThanOrEqual(MAIL_LIMITS[form].overall);
    }
    // A group in one room shares one network address.
    for (const form of FORMS) expect(MAIL_LIMITS[form].perSender).toBeGreaterThanOrEqual(10);
  });

  it("gives the licence purchase room for a buyer who cancels and comes back, and no more", () => {
    const { perEmail, perSender, overall } = PAYMENT_LIMITS;
    expect(perEmail).toBeGreaterThanOrEqual(3);
    expect(perEmail).toBeLessThanOrEqual(perSender);
    expect(perSender).toBeLessThanOrEqual(overall);
    expect(overall).toBeLessThanOrEqual(50);
  });

  it("finds the sender in x-forwarded-for, and nothing when it is missing", () => {
    expect(senderAddress("203.0.113.7, 10.0.0.1")).toBe("203.0.113.7");
    expect(senderAddress("  203.0.113.7  ")).toBe("203.0.113.7");
    expect(senderAddress("")).toBeNull();
    expect(senderAddress(null)).toBeNull();
  });

  it("accepts one plain address only, so nobody can add a second one or dodge the per-email limit", () => {
    for (const good of ["ada@example.com", "ada.lovelace+lpw@mail.example.ch", "o'brien@example.co.uk"]) {
      expect(EMAIL_PATTERN.test(good), good).toBe(true);
    }
    for (const bad of [
      "x<victim@example.com>",
      "Ada <ada@example.com>",
      "ada@example.com, eve@example.com",
      "ada@example.com;eve@example.com",
      '"ada"@example.com',
      "ada@example",
      "ada@example.c",
      "ada example@example.com",
    ]) {
      expect(EMAIL_PATTERN.test(bad), bad).toBe(false);
    }
  });

  it("keeps only one-way codes: the same input gives the same code, another secret or purpose another", async () => {
    const code = await keyedHash(SECRET, "mail-sender|capture-lead", "203.0.113.7");
    expect(code).toMatch(/^[0-9a-f]{32}$/);
    expect(code).not.toContain("203");
    expect(await keyedHash(SECRET, "mail-sender|capture-lead", "203.0.113.7")).toBe(code);
    expect(await keyedHash("other-secret", "mail-sender|capture-lead", "203.0.113.7")).not.toBe(code);
    expect(await keyedHash(SECRET, "mail-sender|request-trial", "203.0.113.7")).not.toBe(code);
  });
});

describe("taking a unit of the quota", () => {
  it("asks the database with codes and the form's limits, never with the address itself", async () => {
    const { db, rpc } = dbAnswering({ data: "ok", error: null });
    const result = await takeMailQuota(db, "capture-lead", {
      email: " Ada@Example.com ",
      forwardedFor: "203.0.113.7",
      secret: SECRET,
    });
    expect(result).toBe("ok");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0][0]).toBe("take_mail_quota");
    const args = argsOf(rpc);
    expect(args).toEqual({
      p_form: "capture-lead",
      p_email_hash: await keyedHash(SECRET, "mail-email|capture-lead", "ada@example.com"),
      p_sender_hash: await keyedHash(SECRET, "mail-sender|capture-lead", "203.0.113.7"),
      p_per_email: MAIL_LIMITS["capture-lead"].perEmail,
      p_per_sender: MAIL_LIMITS["capture-lead"].perSender,
      p_overall: MAIL_LIMITS["capture-lead"].overall,
    });
    expect(JSON.stringify(args)).not.toMatch(/ada|example|203\.0\.113/i);
  });

  it("gives one sender a different code in each form, so rows of two forms cannot be matched", async () => {
    const lead = dbAnswering({ data: "ok", error: null });
    const trial = dbAnswering({ data: "ok", error: null });
    const request = { email: "ada@example.com", forwardedFor: "203.0.113.7", secret: SECRET };
    await takeMailQuota(lead.db, "capture-lead", request);
    await takeMailQuota(trial.db, "request-trial", request);
    expect(argsOf(lead.rpc).p_sender_hash).not.toBe(argsOf(trial.rpc).p_sender_hash);
    expect(argsOf(lead.rpc).p_email_hash).not.toBe(argsOf(trial.rpc).p_email_hash);
  });

  it("counts one email address however it is written", async () => {
    expect(normalEmail("  Ada@Example.COM ")).toBe("ada@example.com");
    const first = dbAnswering({ data: "ok", error: null });
    const second = dbAnswering({ data: "ok", error: null });
    await takeMailQuota(first.db, "request-trial", { email: "ADA@example.com", forwardedFor: null, secret: SECRET });
    await takeMailQuota(second.db, "request-trial", { email: "ada@EXAMPLE.com ", forwardedFor: null, secret: SECRET });
    expect(argsOf(first.rpc).p_email_hash).toBe(argsOf(second.rpc).p_email_hash);
  });

  it("uses the purchase limits for create-payment", async () => {
    const { db, rpc } = dbAnswering({ data: "ok", error: null });
    await takeMailQuota(db, "create-payment", { email: "ada@example.com", forwardedFor: "203.0.113.7", secret: SECRET });
    expect(argsOf(rpc)).toMatchObject({
      p_form: "create-payment",
      p_per_email: PAYMENT_LIMITS.perEmail,
      p_per_sender: PAYMENT_LIMITS.perSender,
      p_overall: PAYMENT_LIMITS.overall,
    });
  });

  it("sends no code for what the call does not have", async () => {
    const { db, rpc } = dbAnswering({ data: "ok", error: null });
    await takeMailQuota(db, "submit-survey", { email: null, forwardedFor: null, secret: SECRET });
    expect(argsOf(rpc).p_email_hash).toBeNull();
    expect(argsOf(rpc).p_sender_hash).toBeNull();
  });

  it("is busy when a limit is reached and an error when the check fails, and logs the code only", async () => {
    const log = quiet();
    const request = { email: "ada@example.com", forwardedFor: "203.0.113.7", secret: SECRET };
    expect(await takeMailQuota(dbAnswering({ data: "busy", error: null }).db, "capture-lead", request)).toBe("busy");
    expect(log.warn).toHaveBeenCalledWith("capture-lead: daily limit reached");
    // An answer this code does not know (an older database function said
    // true or false) is refused like a failed check, never let through.
    for (const unknown of [true, false, null, "yes"]) {
      expect(await takeMailQuota(dbAnswering({ data: unknown, error: null }).db, "capture-lead", request)).toBe("error");
    }

    const failed = { code: "42883", message: "function take_mail_quota(ada@example.com) does not exist" };
    expect(await takeMailQuota(dbAnswering({ data: null, error: failed }).db, "capture-lead", request)).toBe("error");
    expect(log.error).toHaveBeenLastCalledWith("capture-lead: quota check failed, code 42883");

    const throwing = { rpc: vi.fn(async () => Promise.reject(new Error("network"))) } as QuotaDb;
    expect(await takeMailQuota(throwing, "capture-lead", request)).toBe("error");

    const logged = JSON.stringify([...log.warn.mock.calls, ...log.error.mock.calls]);
    expect(logged).not.toMatch(/ada|example|203\.0\.113/i);
  });
});

describe("the team hears when a form's day is used up", () => {
  it("calls onLastUnit once for the last unit, and the call goes on", async () => {
    quiet();
    const onLastUnit = vi.fn(async () => {});
    const request = { email: "ada@example.com", forwardedFor: "203.0.113.7", secret: SECRET, onLastUnit };
    expect(await takeMailQuota(dbAnswering({ data: "ok", error: null }).db, "create-payment", request)).toBe("ok");
    expect(onLastUnit).not.toHaveBeenCalled();
    expect(await takeMailQuota(dbAnswering({ data: "last", error: null }).db, "create-payment", request)).toBe("ok");
    expect(onLastUnit).toHaveBeenCalledTimes(1);
    expect(await takeMailQuota(dbAnswering({ data: "busy", error: null }).db, "create-payment", request)).toBe("busy");
    expect(onLastUnit).toHaveBeenCalledTimes(1);
  });

  it("lets the call go on when the notice fails", async () => {
    const log = quiet();
    const onLastUnit = vi.fn(async () => Promise.reject(new Error("mailgun down for ada@example.com")));
    const request = { email: "ada@example.com", forwardedFor: null, secret: SECRET, onLastUnit };
    expect(await takeMailQuota(dbAnswering({ data: "last", error: null }).db, "request-trial", request)).toBe("ok");
    expect(log.error).toHaveBeenCalledWith("request-trial: limit notice not sent");
    expect(JSON.stringify(log.error.mock.calls)).not.toContain("ada@");
  });

  it("names the form and its limit, and nothing a caller typed", () => {
    for (const form of [...FORMS, "create-payment"] as const) {
      const notice = renderLimitNotice(form);
      const { overall } = form === "create-payment" ? PAYMENT_LIMITS : MAIL_LIMITS[form];
      expect(notice.subject).toMatch(/^Daily limit used up: /);
      expect(notice.text).toContain(`${overall} calls in 23 hours`);
      expect(notice.html).toBe(`<pre>${escapeHtml(notice.text)}</pre>`);
    }
    expect(renderLimitNotice("create-payment").text).toContain("send a Stripe payment link by hand");
  });
});

describe("the license purchase form", () => {
  // Exactly what src/features/lighthouse-page/useLighthousePage.ts sends.
  const page = { name: "Ada Lovelace", email: "ada@example.com", organization: "Analytical Engines AG", validFrom: "2027-01-15" };

  it("accepts what the Lighthouse page sends", () => {
    expect(parsePurchase(page)).toEqual(page);
    expect(parsePurchase({ ...page, name: "  Ada Lovelace  " })?.name).toBe("Ada Lovelace");
    expect(parsePurchase({ ...page, organization: "" })?.organization).toBe("");
    expect(parsePurchase({ ...page, organization: undefined })?.organization).toBe("");
    expect(parsePurchase({ ...page, validFrom: undefined })?.validFrom).toBeNull();
    expect(parsePurchase({ ...page, validFrom: "2028-02-29" })?.validFrom).toBe("2028-02-29");
  });

  it("refuses what would break the license or does not come from the page", () => {
    for (const bad of [
      null,
      "Ada",
      { ...page, name: "" },
      { ...page, name: "   " },
      { ...page, name: "x".repeat(201) },
      { ...page, name: "Ada\nLovelace" },
      { ...page, organization: "Engines\u0000AG" },
      { ...page, organization: "x".repeat(201) },
      { ...page, organization: 42 },
      { ...page, email: "ada@example" },
      { ...page, email: "x<victim@example.com>" },
      { ...page, validFrom: "2026-13-01" },
      { ...page, validFrom: "2027-02-30" },
      { ...page, validFrom: "15.01.2027" },
      { ...page, validFrom: "2027-01-15T00:00:00Z" },
    ]) {
      expect(parsePurchase(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});

describe("reading a form body", () => {
  const post = (body: string) => new Request("https://example.test/", { method: "POST", body });

  it("reads JSON up to the size limit and refuses anything bigger or broken", async () => {
    expect(await readJsonBody(post('{"email":"ada@example.com"}'), 100)).toEqual({
      ok: true,
      body: { email: "ada@example.com" },
    });
    expect(await readJsonBody(post(`{"note":"${"x".repeat(200)}"}`), 100)).toEqual({ ok: false });
    // Bytes, not characters: 40 umlauts are 80 bytes.
    expect(await readJsonBody(post(`"${"ä".repeat(40)}"`), 60)).toEqual({ ok: false });
    expect(await readJsonBody(post("not json"), 100)).toEqual({ ok: false });
  });

  it("refuses a body that says it is too big without reading it", async () => {
    const text = vi.fn(async () => "{}");
    const req = { headers: new Headers({ "content-length": "999999" }), text } as unknown as Request;
    expect(await readJsonBody(req, 100)).toEqual({ ok: false });
    expect(text).not.toHaveBeenCalled();
  });

  it("allows each form a few kilobytes at most", () => {
    for (const form of FORMS) expect(MAX_BODY_BYTES[form]).toBeLessThanOrEqual(32 * 1024);
  });

  it("escapes what a visitor typed before it goes into a mail", () => {
    expect(escapeHtml(`<a href="x">Ada & 'Co'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Ada &amp; &#39;Co&#39;&lt;/a&gt;",
    );
  });
});

describe("where Stripe sends a buyer back to", () => {
  it("our site and local development only; anything else goes to our site", () => {
    expect(returnOrigin("https://letpeople.work")).toBe("https://letpeople.work");
    expect(returnOrigin("https://www.letpeople.work")).toBe("https://www.letpeople.work");
    expect(returnOrigin("http://localhost:5173")).toBe("http://localhost:5173");
    for (const hostile of [
      "https://letpeople.work.evil.example",
      "https://evil-letpeople.work",
      "http://letpeople.work",
      "https://letpeople.work:8443",
      "https://letpeople.work/",
      "http://localhost.evil.example:80",
      "null",
      "",
      null,
    ]) {
      expect(returnOrigin(hostile), String(hostile)).toBe("https://letpeople.work");
    }
  });
});

describe("the database part, supabase/migrations/0012_mail_quota.sql", () => {
  const sql = migrationSql;

  it("knows the same forms as the code", () => {
    const lists = [...sql.matchAll(/form (?:not )?in \(([^)]*)\)/g)].map((match) =>
      match[1].split(",").map((entry) => entry.trim().replace(/'/g, "")).sort(),
    );
    expect(lists.length).toBeGreaterThanOrEqual(2);
    for (const list of lists) expect(list).toEqual([...FORMS, "create-payment"].sort());
  });

  it("gives the browser key no way in: RLS on, no grants, the function for the service role only", () => {
    expect(sql).toMatch(/alter table public\.mail_quota_events enable row level security;/);
    expect(sql).toMatch(/revoke all on table public\.mail_quota_events from anon, authenticated;/);
    expect(sql).toMatch(/revoke all on sequence public\.mail_quota_events_id_seq from anon, authenticated;/);
    expect(sql).not.toMatch(/create policy/i);
    expect(sql).toMatch(
      /revoke all on function public\.take_mail_quota\(text, text, text, int, int, int\)\s+from public, anon, authenticated;/,
    );
    expect(sql).toMatch(
      /grant execute on function public\.take_mail_quota\(text, text, text, int, int, int\)\s+to service_role;/,
    );
    expect(sql).not.toMatch(/grant [^;]*to (anon|authenticated|public)/i);
  });

  it("answers ok, last or busy, and says last only for the call that takes the last unit", () => {
    expect(sql).toMatch(/\) returns text\s+language plpgsql/);
    expect(sql).not.toMatch(/return (true|false);/);
    expect(sql).toMatch(/return 'busy';/);
    expect(sql).toMatch(/if calls_in_all \+ 1 = p_overall then\s+return 'last';\s+end if;\s+return 'ok';/);
    // 'last' comes after the unit is stored, so it is said once per window.
    expect(sql.indexOf("return 'last'")).toBeGreaterThan(sql.indexOf("insert into public.mail_quota_events"));
  });

  it("counts inside a lock, so two calls cannot both take the last unit", () => {
    const lock = sql.indexOf("pg_advisory_xact_lock");
    expect(lock).toBeGreaterThan(0);
    expect(lock).toBeLessThan(sql.indexOf("select count(*)"));
    expect(sql.indexOf("select count(*)")).toBeLessThan(sql.indexOf("insert into public.mail_quota_events"));
  });

  it("keeps a code for at most one day, also when nobody uses a form", () => {
    // Window and clean-up both 23 hours; the job runs every hour.
    const intervals = [...sql.matchAll(/interval '([^']+)'/g)].map((match) => match[1]);
    expect(intervals.length).toBeGreaterThanOrEqual(3);
    for (const interval of intervals) expect(interval).toBe("23 hours");
    expect(sql).toMatch(/select cron\.schedule\(\s*'mail-quota-cleanup',\s*'23 \* \* \* \*',/);
    expect(sql).toMatch(/notify pgrst, 'reload schema';/);
  });
});

describe("the functions that send mail", () => {
  const functions: Record<MailForm, { source: string; steps: string[] }> = {
    "capture-lead": { source: captureLeadSource, steps: ['.from("leads").insert(', "await sendResultsEmail("] },
    "request-trial": { source: requestTrialSource, steps: ['.from("leads").insert(', "await notifyTeam("] },
    "submit-survey": {
      source: submitSurveySource,
      steps: ['.from("responses").insert(', "await insertTrialLead(supabase", "await notifyTeam("],
    },
  };
  /** The request handler only: helpers above it may hold the same calls. */
  const handlerOf = (source: string) => {
    const start = source.indexOf("serve(async (req) => {");
    expect(start).toBeGreaterThan(0);
    return source.slice(start);
  };

  for (const form of FORMS) {
    const { source, steps } = functions[form];
    const handler = handlerOf(source);

    it(`${form}: takes its own quota before it stores or sends anything, and refuses when busy`, () => {
      const quota = handler.indexOf(`takeMailQuota(supabase, "${form}"`);
      expect(quota).toBeGreaterThan(0);
      for (const step of steps) {
        expect(handler.indexOf(step), step).toBeGreaterThan(quota);
      }
      expect(handler.indexOf(`readJsonBody(req, MAX_BODY_BYTES["${form}"])`)).toBeLessThan(quota);
      expect(handler).toContain('if (quota === "busy") return respond(BUSY, 429);');
      expect(handler).toMatch(/if \(quota === "error"\) \{[^}]*return respond\(UNAVAILABLE, 503\);/);
      expect(handler).toContain(`onLastUnit: () => notifyLimitReached("${form}", (key) => Deno.env.get(key)),`);
      if (form !== "submit-survey") {
        // The privacy text says these forms keep codes of both addresses.
        expect(handler).toContain('forwardedFor: req.headers.get("x-forwarded-for"),');
      }
      expect(source).not.toContain("await req.json()");
      expect(source).toContain("EMAIL_PATTERN,");
      expect(source).not.toMatch(/const EMAIL_PATTERN/);
    });
  }

  it("submit-survey: keeps no code, because the survey promises anonymity", () => {
    expect(handlerOf(submitSurveySource)).toMatch(
      /takeMailQuota\(supabase, "submit-survey", \{\s*email: null,\s*forwardedFor: null,/,
    );
  });

  it("never return an upstream error message to the browser", () => {
    const all = { ...Object.fromEntries(FORMS.map((form) => [form, functions[form].source])), "create-payment": createPaymentSource };
    for (const [name, source] of Object.entries(all)) {
      expect(source, name).not.toMatch(/JSON\.stringify\(\{\s*error:\s*\(?error/);
      expect(source, name).not.toMatch(/(respond|refuse)\([^)]*\.message/);
      expect(source, name).not.toMatch(/(respond|refuse)\(\s*\{\s*error:\s*(error|err|e)\b/);
      expect(source, name).toContain("respond(UNAVAILABLE, 500)");
    }
    expect(BUSY).toEqual({ error: "busy" });
    expect(UNAVAILABLE).toEqual({ error: "unavailable" });
  });

  it("create-payment: takes its quota before it asks Stripe for anything, and refuses when busy", () => {
    const handler = handlerOf(createPaymentSource);
    const quota = handler.indexOf('takeMailQuota(supabase, "create-payment"');
    expect(quota).toBeGreaterThan(0);
    expect(handler.indexOf("readJsonBody(req, MAX_BODY_BYTES)")).toBeLessThan(quota);
    expect(handler.indexOf("new Stripe(")).toBeGreaterThan(quota);
    expect(handler.indexOf("stripe.checkout.sessions.create(")).toBeGreaterThan(quota);
    expect(handler).toContain('if (quota === "busy") return respond(BUSY, 429);');
    expect(handler).toMatch(/if \(quota === "error"\) \{[^}]*return respond\(UNAVAILABLE, 503\);/);
    expect(handler).toMatch(
      /takeMailQuota\(supabase, "create-payment", \{\s*email: purchase\.email,\s*forwardedFor: req\.headers\.get\("x-forwarded-for"\),/,
    );
    expect(handler).toContain('onLastUnit: () => notifyLimitReached("create-payment", (key) => Deno.env.get(key)),');
    expect(createPaymentSource).toContain("parsePurchase,");
    expect(createPaymentSource).not.toMatch(/const parsePurchase/);
  });

  it("create-payment: never passes an existing Stripe customer, so the page shows nobody's saved details", () => {
    expect(createPaymentSource).not.toMatch(/customers\.(list|search|retrieve)/);
    const create = createPaymentSource.slice(createPaymentSource.indexOf("stripe.checkout.sessions.create("));
    const params = create.slice(0, create.indexOf("});"));
    expect(params).not.toMatch(/^\s*customer(_account)?\s*:/m);
    expect(params).toMatch(/^\s*customer_email: purchase\.email,/m);
  });

  it("create-payment: sends the buyer back through returnOrigin only", () => {
    expect(createPaymentSource).toContain('const origin = returnOrigin(req.headers.get("origin"));');
    expect(createPaymentSource).not.toContain('${req.headers.get("origin")}');
    expect(createPaymentSource).not.toMatch(/const returnOrigin/);
  });

  it("request-trial: escapes the team mail", () => {
    expect(requestTrialSource).toContain('html: `<pre>${escapeHtml(lines.join("\\n"))}</pre>`');
  });
});

describe("the privacy text says what the forms keep", () => {
  it("names the codes, how long they stay, and that the survey keeps none", () => {
    const bullet = legalInfoSource.match(
      /<li><strong>Assessment, trial request, survey and license purchase:<\/strong>[^<]*<\/li>/,
    );
    expect(bullet).not.toBeNull();
    expect(bullet?.[0]).toContain("one-way code made from your email address");
    expect(bullet?.[0]).toContain("network address, for at most one day");
    expect(bullet?.[0]).toContain("The survey keeps no such code");
    expect(bullet?.[0]).toContain("For the assessment, the trial request and the license purchase");
  });
});
