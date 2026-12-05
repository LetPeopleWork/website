import { describe, expect, it } from "vitest";
import {
  CARD_ONLY,
  KI_WORKSHOP,
  MAX_BODY_BYTES,
  checkoutSessionForm,
  readWorkshopMailConfig,
  renderInvoiceRequestNotice,
  stripeRefusedTwint,
  clientFingerprint,
  corsHeadersFor,
  escapeHtml,
  parseRegistration,
  renderConfirmationFailedNotice,
  renderOrphanPaymentNotice,
  renderParticipantConfirmation,
  renderTeamNotice,
  routeCheckoutSession,
  signUpOpen,
} from "@shared/kiWorkshop";

const valid = {
  name: "Anna Muster",
  email: "anna@example.ch",
  company: "Muster AG",
  note: "Protokolle schreiben",
  acceptTerms: true,
  website: "",
};

describe("parseRegistration", () => {
  it("accepts a complete sign-up and trims it", () => {
    expect(parseRegistration({ ...valid, name: "  Anna   Muster ", email: " anna@example.ch " })).toEqual({
      kind: "ok",
      value: {
        name: "Anna Muster",
        email: "anna@example.ch",
        company: "Muster AG",
        note: "Protokolle schreiben",
        payment: "checkout",
        billingAddress: null,
      },
    });
  });

  it("takes an invoice only with a billing address, and keeps its lines", () => {
    const address = "Muster AG\nBahnhofstrasse 1\n8001 Zürich";
    expect(parseRegistration({ ...valid, payment: "invoice", billingAddress: ` ${address} ` })).toEqual({
      kind: "ok",
      value: expect.objectContaining({ payment: "invoice", billingAddress: address }),
    });
    expect(parseRegistration({ ...valid, payment: "invoice" })).toEqual({ kind: "invalid" });
    expect(parseRegistration({ ...valid, payment: "invoice", billingAddress: "Bern" })).toEqual({ kind: "invalid" });
    expect(parseRegistration({ ...valid, payment: "invoice", billingAddress: "A".repeat(301) })).toEqual({
      kind: "invalid",
    });
  });

  it("ignores a billing address when the person pays now, and refuses an unknown payment", () => {
    const parsed = parseRegistration({ ...valid, payment: "checkout", billingAddress: "Muster AG, 8001 Zürich" });
    expect(parsed).toEqual({ kind: "ok", value: expect.objectContaining({ billingAddress: null }) });
    expect(parseRegistration({ ...valid, payment: "bitcoin" })).toEqual({ kind: "invalid" });
  });

  it("treats company and note as optional", () => {
    const parsed = parseRegistration({ name: "Anna Muster", email: "anna@example.ch", acceptTerms: true });
    expect(parsed).toEqual({
      kind: "ok",
      value: {
        name: "Anna Muster",
        email: "anna@example.ch",
        company: null,
        note: null,
        payment: "checkout",
        billingAddress: null,
      },
    });
  });

  it.each([
    ["no object", null],
    ["an array", [valid]],
    ["terms not accepted", { ...valid, acceptTerms: false }],
    ["terms as a string", { ...valid, acceptTerms: "true" }],
    ["no name", { ...valid, name: "" }],
    ["a one-letter name", { ...valid, name: "A" }],
    ["a name that is too long", { ...valid, name: "A".repeat(121) }],
    ["no email", { ...valid, email: undefined }],
    ["an email without a domain", { ...valid, email: "anna@" }],
    ["an email with markup", { ...valid, email: "<script>@x.ch" }],
    ["a note that is too long", { ...valid, note: "x".repeat(1001) }],
    ["a company that is not text", { ...valid, company: 42 }],
  ])("refuses %s", (_label, body) => {
    expect(parseRegistration(body)).toEqual({ kind: "invalid" });
  });

  it("recognises a filled hidden field as a bot, before anything else is checked", () => {
    expect(parseRegistration({ website: "http://spam.example" })).toEqual({ kind: "bot" });
  });

  it("removes line breaks and control characters from one-line fields, keeps paragraphs in the note", () => {
    const parsed = parseRegistration({ ...valid, name: "Anna\r\nBcc: x@y.z", note: "Eins\n\nZwei\u0007" });
    expect(parsed.kind).toBe("ok");
    if (parsed.kind !== "ok") return;
    expect(parsed.value.name).toBe("Anna Bcc: x@y.z");
    expect(parsed.value.note).toBe("Eins\n\nZwei");
  });

  it("allows a body of a few kilobytes at most", () => {
    expect(MAX_BODY_BYTES).toBeLessThanOrEqual(8 * 1024);
  });
});

describe("routeCheckoutSession", () => {
  it("keeps workshop payments away from license generation", () => {
    expect(routeCheckoutSession({ kind: "ki-workshop", registration_id: "r1" })).toBe("ki-workshop");
  });

  it("leaves license purchases, which carry no kind, on the license path", () => {
    expect(routeCheckoutSession({ customer_name: "A", customer_email: "a@b.ch" })).toBe("license");
    expect(routeCheckoutSession(null)).toBe("license");
  });
});

describe("checkoutSessionForm", () => {
  const registration = { name: "Anna Muster", email: "anna@example.ch", company: null, note: null };
  const now = Date.UTC(2026, 11, 10, 9, 0, 0);
  const form = checkoutSessionForm(registration, "reg-123", now);

  it("charges CHF 500 once, by card or TWINT and nothing else", () => {
    expect(form.get("mode")).toBe("payment");
    expect(form.get("payment_method_types[0]")).toBe("card");
    expect(form.get("payment_method_types[1]")).toBe("twint");
    expect(form.has("payment_method_types[2]")).toBe(false);
    expect(form.get("line_items[0][price_data][currency]")).toBe("chf");
    expect(form.get("adaptive_pricing[enabled]")).toBe("false");
    expect(form.get("line_items[0][price_data][unit_amount]")).toBe("50000");
    expect(form.get("line_items[0][quantity]")).toBe("1");
  });

  it("marks the session as a workshop sign-up and never carries the license keys", () => {
    expect(form.get("metadata[kind]")).toBe("ki-workshop");
    expect(form.get("metadata[registration_id]")).toBe("reg-123");
    expect(form.get("client_reference_id")).toBe("reg-123");
    expect([...form.keys()].some((key) => /customer_name|metadata\[customer_email\]/.test(key))).toBe(false);
  });

  it("returns to our own page, never to an address the request named", () => {
    expect(form.get("success_url")).toBe(`${KI_WORKSHOP.pageUrl}?anmeldung=bezahlt#anmelden`);
    expect(form.get("cancel_url")).toBe(`${KI_WORKSHOP.pageUrl}?anmeldung=abgebrochen#anmelden`);
  });

  it("offers card only when asked to, for the case that Stripe refuses TWINT", () => {
    const cardOnly = checkoutSessionForm(registration, "reg-123", now, CARD_ONLY);
    expect(cardOnly.get("payment_method_types[0]")).toBe("card");
    expect(cardOnly.has("payment_method_types[1]")).toBe(false);
    expect(cardOnly.get("line_items[0][price_data][unit_amount]")).toBe("50000");
  });

  // Stripe refuses less than 30 minutes from its own clock; 35 leaves room for drift.
  it("closes the session after 35 minutes", () => {
    expect(Number(form.get("expires_at"))).toBe(now / 1000 + 35 * 60);
  });
});

describe("stripeRefusedTwint", () => {
  it("recognises Stripe's answer while TWINT is not available (5 December 2026)", () => {
    const answer = {
      error: {
        message: "The payment method type provided: twint is invalid. Please ensure the provided type is activated in your dashboard.",
        param: "payment_method_types",
        type: "invalid_request_error",
      },
    };
    expect(stripeRefusedTwint(400, answer)).toBe(true);
    expect(stripeRefusedTwint(400, { error: { message: "twint is invalid" } })).toBe(true);
  });

  it("does not retry for other errors", () => {
    expect(stripeRefusedTwint(400, { error: { param: "customer_email", message: "Invalid email" } })).toBe(false);
    expect(stripeRefusedTwint(401, { error: { message: "twint" } })).toBe(false);
    expect(stripeRefusedTwint(400, null)).toBe(false);
  });
});

describe("readWorkshopMailConfig", () => {
  const env = (values: Record<string, string>) => (key: string) => values[key];
  const complete = {
    MAILGUN_API_KEY: "key",
    MAILGUN_API_BASE: "https://api.eu.mailgun.net",
    WORKSHOP_MAILGUN_DOMAIN: "mail.letpeople.work",
    WORKSHOP_MAIL_FROM: "LetPeopleWork <workshop@letpeople.work>",
    MAILGUN_DOMAIN: "lighthouse.letpeople.work",
  };

  it("uses the workshop's own domain and sender, not the Lighthouse ones", () => {
    expect(readWorkshopMailConfig(env(complete))).toEqual({
      apiKey: "key",
      apiBase: "https://api.eu.mailgun.net",
      domain: "mail.letpeople.work",
      from: "LetPeopleWork <workshop@letpeople.work>",
    });
  });

  it("refuses to send from the Lighthouse domain, and needs every setting", () => {
    expect(readWorkshopMailConfig(env({ ...complete, WORKSHOP_MAILGUN_DOMAIN: "lighthouse.letpeople.work" }))).toBeNull();
    expect(
      readWorkshopMailConfig(env({ ...complete, WORKSHOP_MAIL_FROM: "no-reply@lighthouse.letpeople.work" })),
    ).toBeNull();
    const { WORKSHOP_MAIL_FROM: _from, ...noSender } = complete;
    expect(readWorkshopMailConfig(env(noSender))).toBeNull();
  });

  it("refuses the Lighthouse domain or sender even under another name", () => {
    const lighthouse = { ...complete, MAILGUN_DOMAIN: "mg.letpeople.work", MAILGUN_FROM: "LetPeopleWork <hello@letpeople.work>" };
    expect(readWorkshopMailConfig(env(lighthouse))).not.toBeNull();
    expect(readWorkshopMailConfig(env({ ...lighthouse, WORKSHOP_MAILGUN_DOMAIN: "MG.letpeople.work " }))).toBeNull();
    expect(
      readWorkshopMailConfig(env({ ...lighthouse, WORKSHOP_MAIL_FROM: "LetPeopleWork <hello@letpeople.work>" })),
    ).toBeNull();
  });
});

describe("signUpOpen", () => {
  it("takes sign-ups until the end of Wednesday 3 February, Swiss time, and none after", () => {
    const deadline = Date.parse(KI_WORKSHOP.closesAtIso);
    expect(signUpOpen(Date.UTC(2026, 11, 10))).toBe(true);
    expect(signUpOpen(deadline - 1)).toBe(true);
    expect(signUpOpen(deadline)).toBe(false);
    expect(signUpOpen(Date.UTC(2027, 1, 5, 8))).toBe(false);
  });
});

describe("clientFingerprint", () => {
  it("gives the same sender the same code, and never contains the address", async () => {
    const first = await clientFingerprint("203.0.113.7, 10.0.0.1", "secret");
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(await clientFingerprint("203.0.113.7", "secret")).toBe(first);
    expect(first).not.toContain("203");
  });

  it("gives another sender, or the same sender under another key, another code", async () => {
    const first = await clientFingerprint("203.0.113.7", "secret");
    expect(await clientFingerprint("203.0.113.8", "secret")).not.toBe(first);
    expect(await clientFingerprint("203.0.113.7", "other")).not.toBe(first);
  });

  // Otherwise everybody without the header would share one limit and block each other.
  it("gives no code without an address", async () => {
    expect(await clientFingerprint(null, "secret")).toBeNull();
    expect(await clientFingerprint(" ", "secret")).toBeNull();
  });
});

describe("corsHeadersFor", () => {
  it("answers our own site and local development", () => {
    expect(corsHeadersFor("https://letpeople.work")["Access-Control-Allow-Origin"]).toBe("https://letpeople.work");
    expect(corsHeadersFor("http://localhost:5192")["Access-Control-Allow-Origin"]).toBe("http://localhost:5192");
  });

  it("does not echo any other origin", () => {
    expect(corsHeadersFor("https://evil.example")["Access-Control-Allow-Origin"]).toBe("https://letpeople.work");
    expect(corsHeadersFor("https://letpeople.work.evil.example")["Access-Control-Allow-Origin"]).toBe(
      "https://letpeople.work",
    );
  });
});

describe("emails", () => {
  it("confirms date, place and the cancellation terms to the participant", () => {
    const mail = renderParticipantConfirmation({ name: "Anna" });
    expect(mail.subject).toBe("Anmeldung bestätigt: KI sinnvoll nutzen, Freitag, 5. Februar 2027");
    expect(mail.text).toContain("Freitag, 5. Februar 2027, 09:00 bis 13:00 Uhr");
    expect(mail.text).toContain(KI_WORKSHOP.placeLabel);
    for (const line of KI_WORKSHOP.cancellation) expect(mail.text).toContain(line);
    expect(mail.text).toContain("Findet garantiert statt.");
    expect(mail.text).toContain("Vorgespräch");
  });

  it("escapes what the participant typed in the HTML part", () => {
    const mail = renderParticipantConfirmation({ name: '<img src=x onerror="alert(1)">' });
    expect(mail.html).not.toContain("<img");
    expect(mail.html).toContain("&lt;img");
    expect(escapeHtml(`a&b"'`)).toBe("a&amp;b&quot;&#39;");
  });

  it("tells the team the seat count and shouts when the workshop is overbooked", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    expect(renderTeamNotice(registration, 3).subject).toBe("Anmeldung KI-Workshop: Anna (3/10)");
    const over = renderTeamNotice(registration, 11);
    expect(over.subject.startsWith("ÜBERBUCHT: ")).toBe(true);
    expect(over.text).toContain("mehr belegte Plätze als vorhanden");
  });

  it("counts open invoices as taken seats and says so", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    const mail = renderTeamNotice(registration, 4, 1, 2);
    expect(mail.text).toContain("Belegte Plätze: 4 von 10, davon 2 per Rechnung noch nicht bezahlt.");
    expect(mail.text).toContain("Konto Consulting & Workshops");
  });

  it("asks the team to send the invoice, with the address, and to set the status", () => {
    const mail = renderInvoiceRequestNotice(
      { name: "<b>Anna</b>", email: "anna@example.ch", company: "Muster AG", note: null, billingAddress: "Muster AG\n8001 Zürich" },
      3,
    );
    expect(mail.subject).toBe("Rechnung senden: KI-Workshop, <b>Anna</b> (3/10)");
    expect(mail.text).toContain("Rechnungsadresse:\nMuster AG\n8001 Zürich");
    expect(mail.text).toContain("CHF 500");
    expect(mail.text).toContain("status auf paid setzen");
    expect(mail.text).toContain("keine E-Mail an diese Person");
    expect(mail.html).toContain("&lt;b&gt;Anna&lt;/b&gt;");
    expect(mail.html).not.toContain("<b>Anna</b>");
  });

  it("tells the team when one address paid twice", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    expect(renderTeamNotice(registration, 3, 1).subject).not.toContain("DOPPELT");
    const twice = renderTeamNotice(registration, 4, 2);
    expect(twice.subject.startsWith("DOPPELT BEZAHLT: ")).toBe(true);
    expect(twice.text).toContain("2-mal bezahlt");
  });

  it("tells the team when the same address also holds a seat per invoice", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    expect(renderTeamNotice(registration, 4, 1, 1, { invoicesFromThisEmail: 0 }).subject).not.toContain("DOPPELT");
    const both = renderTeamNotice(registration, 4, 1, 1, { invoicesFromThisEmail: 1 });
    expect(both.subject.startsWith("DOPPELT ANGEMELDET: ")).toBe(true);
    expect(both.text).toContain("auch einen Platz per Rechnung");
    expect(both.text).toContain("Rechnung nicht senden oder in Stripe stornieren");
  });

  it("tells the team when Stripe took another amount than the price", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    expect(renderTeamNotice(registration, 3, 1, 0, { amountTotal: 50000, currency: "chf" }).subject).not.toContain("BETRAG");
    const cheap = renderTeamNotice(registration, 3, 1, 0, { amountTotal: 100, currency: "chf" });
    expect(cheap.subject.startsWith("BETRAG PRÜFEN: ")).toBe(true);
    expect(cheap.text).toContain("Stripe meldet CHF 1.00, der Preis ist CHF 500.");
    expect(renderTeamNotice(registration, 3, 1, 0, { amountTotal: 50000, currency: "eur" }).text).toContain("EUR 500.00");
    expect(renderTeamNotice(registration, 3, 1, 0, { amountTotal: null, currency: null }).text).toContain(
      "Stripe meldet keinen Betrag",
    );
  });

  it("sends team mails to the workshop inbox, not to the survey inbox", () => {
    expect(KI_WORKSHOP.teamInbox).toBe("KIworkshop@letpeople.work");
  });

  it("tells the team about a payment without a sign-up, with the session to look up", () => {
    const mail = renderOrphanPaymentNotice("cs_test_1");
    expect(mail.subject).toBe("KI-Workshop: Zahlung ohne passende Anmeldung");
    expect(mail.text).toContain("cs_test_1");
    expect(mail.text).toContain("Stripe-Konto: Consulting & Workshops");
    expect(renderOrphanPaymentNotice("cs_test_1", "Lighthouse").text).toContain("Stripe-Konto: Lighthouse");
  });

  it("tells the team to write by hand when the confirmation never went out", () => {
    const mail = renderConfirmationFailedNotice({ name: "<b>Anna</b>", email: "anna@example.ch" }, "cs_test_2", 6);
    expect(mail.subject).toBe("KI-Workshop: Bestätigung an <b>Anna</b> nicht versandt");
    expect(mail.text).toContain("anna@example.ch ging seit 6 Stunden nicht raus");
    expect(mail.text).toContain("cs_test_2");
  });
});
