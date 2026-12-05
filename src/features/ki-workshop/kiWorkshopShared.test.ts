import { describe, expect, it } from "vitest";
import {
  KI_WORKSHOP,
  amountInPriceCurrency,
  MAX_BODY_BYTES,
  paymentLinkFor,
  readWorkshopMailConfig,
  renderInvoiceRequestNotice,
  workshopSessionTarget,
  clientFingerprint,
  corsHeadersFor,
  escapeHtml,
  parseRegistration,
  renderConfirmationFailedNotice,
  renderOrphanPaymentNotice,
  renderSecondPaymentNotice,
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

describe("paymentLinkFor", () => {
  const id = "3f2b8c1e-5a4d-4e6f-9a7b-1c2d3e4f5a6b";

  it("opens the workshop's own Payment Link with the sign-up's id, the email and German", () => {
    const url = new URL(paymentLinkFor(id, "anna@example.ch"));
    expect(`${url.origin}${url.pathname}`).toBe(KI_WORKSHOP.paymentLinkUrl);
    expect(url.protocol).toBe("https:");
    expect(url.hostname).toBe("buy.stripe.com");
    expect(url.searchParams.get("client_reference_id")).toBe(id);
    expect(url.searchParams.get("prefilled_email")).toBe("anna@example.ch");
    expect(url.searchParams.get("locale")).toBe("de");
  });

  it("encodes the email, so that it cannot add or change a parameter", () => {
    const url = new URL(paymentLinkFor(id, "a+b&locale=en@example.ch"));
    expect(url.searchParams.get("prefilled_email")).toBe("a+b&locale=en@example.ch");
    expect(url.searchParams.getAll("locale")).toEqual(["de"]);
    expect(url.searchParams.getAll("client_reference_id")).toEqual([id]);
  });
});

describe("workshopSessionTarget", () => {
  const id = "3f2b8c1e-5a4d-4e6f-9a7b-1c2d3e4f5a6b";
  const link = KI_WORKSHOP.paymentLinkId;

  it("finds the sign-up of a payment through the workshop's link", () => {
    expect(workshopSessionTarget({ payment_link: link, client_reference_id: id })).toEqual({ kind: "registration", id });
  });

  it("ignores sessions from another link or without a link", () => {
    expect(workshopSessionTarget({ payment_link: "plink_other", client_reference_id: id })).toEqual({ kind: "other" });
    expect(workshopSessionTarget({ payment_link: null, client_reference_id: id })).toEqual({ kind: "other" });
    expect(workshopSessionTarget({ client_reference_id: id })).toEqual({ kind: "other" });
  });

  it("gives the team a payment through the link that names no sign-up it knows", () => {
    expect(workshopSessionTarget({ payment_link: link })).toEqual({ kind: "orphan" });
    expect(workshopSessionTarget({ payment_link: link, client_reference_id: null })).toEqual({ kind: "orphan" });
    expect(workshopSessionTarget({ payment_link: link, client_reference_id: "reg-123" })).toEqual({ kind: "orphan" });
    expect(workshopSessionTarget({ payment_link: link, client_reference_id: `${id}x` })).toEqual({ kind: "orphan" });
    expect(workshopSessionTarget({ payment_link: link, client_reference_id: 42 })).toEqual({ kind: "orphan" });
  });
});

describe("readWorkshopMailConfig", () => {
  const env = (values: Record<string, string>) => (key: string) => values[key];
  const complete = {
    MAILGUN_API_KEY: "key",
    MAILGUN_API_BASE: "https://api.eu.mailgun.net",
    MAILGUN_DOMAIN: "lighthouse.letpeople.work",
    MAILGUN_FROM: "Lighthouse <no-reply@lighthouse.letpeople.work>",
  };

  it("sends through the site's Mailgun domain, from the workshop's own address", () => {
    expect(readWorkshopMailConfig(env(complete))).toEqual({
      apiKey: "key",
      apiBase: "https://api.eu.mailgun.net",
      domain: "lighthouse.letpeople.work",
      from: "LetPeopleWork <workshop@letpeople.work>",
    });
  });

  it("never shows the Lighthouse sender to a participant", () => {
    const config = readWorkshopMailConfig(env(complete));
    expect(config?.from).toBe(KI_WORKSHOP.mailFrom);
    expect(config?.from.toLowerCase()).not.toContain("lighthouse");
  });

  it("needs every setting", () => {
    for (const key of ["MAILGUN_API_KEY", "MAILGUN_API_BASE", "MAILGUN_DOMAIN"] as const) {
      const { [key]: _gone, ...rest } = complete;
      expect(readWorkshopMailConfig(env(rest))).toBeNull();
    }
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

  // Peter, 5 Dec 2026: the team mails close with one friendly line, not a
  // list of database steps. An invoice seat counts as taken whether it is
  // paid or not, so nobody has to change anything when an invoice is paid.
  it("counts invoice seats as taken and closes with a friendly hint", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    const mail = renderTeamNotice(registration, 4, 1, 2);
    expect(mail.text).toContain("Belegte Plätze: 4 von 10, davon 2 per Rechnung.");
    expect(mail.text).toContain(
      "Die Zahlung findest du in Stripe, Konto «Consulting & Workshops». Sagt jemand ab, geben wir den Platz wieder frei: in Supabase den Status auf «cancelled» setzen.",
    );
    expect(mail.text).not.toMatch(/Tabelle|noch nicht bezahlt|auf paid/);
  });

  it("asks the team to send the invoice, with the address, and says nothing is left to do once it is paid", () => {
    const mail = renderInvoiceRequestNotice(
      { name: "<b>Anna</b>", email: "anna@example.ch", company: "Muster AG", note: null, billingAddress: "Muster AG\n8001 Zürich" },
      3,
    );
    expect(mail.subject).toBe("Rechnung senden: KI-Workshop, <b>Anna</b> (3/10)");
    expect(mail.text).toContain("Rechnungsadresse:\nMuster AG\n8001 Zürich");
    expect(mail.text).toContain("CHF 500");
    expect(mail.text).toContain(
      "Ist die Rechnung bezahlt, ist nichts weiter zu tun. Sagt die Person ab oder ist die Anmeldung nicht echt, geben wir den Platz wieder frei: in Supabase den Status auf «cancelled» setzen.",
    );
    expect(mail.text).not.toMatch(/Tabelle|auf paid/);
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

  it("raises no alarm when a person paid the right price in another currency", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    const inEuro = { amount_total: 53120, currency: "eur", currency_conversion: { amount_total: 50000, source_currency: "chf", fx_rate: "1.0624" } };
    const facts = amountInPriceCurrency(inEuro);
    expect(facts).toEqual({ amountTotal: 50000, currency: "chf", paidAs: "EUR 531.20" });
    const mail = renderTeamNotice(registration, 3, 1, 0, facts);
    expect(mail.subject).not.toContain("BETRAG");
    expect(mail.text).toContain("Die Person zahlte in ihrer Währung: EUR 531.20. Stripe zahlt in CHF aus.");
  });

  it("still raises the alarm when the converted price is wrong", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    const facts = amountInPriceCurrency({ amount_total: 106, currency: "eur", currency_conversion: { amount_total: 100, source_currency: "chf" } });
    expect(renderTeamNotice(registration, 3, 1, 0, facts).subject.startsWith("BETRAG PRÜFEN: ")).toBe(true);
  });

  it("takes Stripe's own amount when there was no conversion, or its data is broken", () => {
    expect(amountInPriceCurrency({ amount_total: 50000, currency: "chf" })).toEqual({ amountTotal: 50000, currency: "chf" });
    expect(amountInPriceCurrency({ amount_total: 50000, currency: "chf", currency_conversion: null })).toEqual({ amountTotal: 50000, currency: "chf" });
    expect(amountInPriceCurrency({ amount_total: 53120, currency: "eur", currency_conversion: { amount_total: "50000", source_currency: "chf" } })).toEqual({
      amountTotal: 53120,
      currency: "eur",
    });
    expect(amountInPriceCurrency({})).toEqual({ amountTotal: null, currency: null });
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

  it("tells the team to refund when the same sign-up paid again, with both sessions", () => {
    const person = { name: "<b>Anna</b>", email: "anna@example.ch", company: null, note: null };
    const mail = renderSecondPaymentNotice(person, "cs_first", "cs_second");
    expect(mail.subject).toBe("DOPPELT BEZAHLT: KI-Workshop, <b>Anna</b>");
    expect(mail.text).toContain("Erste Zahlung, Stripe Checkout Session: cs_first");
    expect(mail.text).toContain("Weitere Zahlung, Stripe Checkout Session: cs_second");
    expect(mail.text).toContain("zurückerstatten (Konto Consulting & Workshops)");
    expect(mail.html).toContain("&lt;b&gt;Anna&lt;/b&gt;");
    expect(renderSecondPaymentNotice(person, null, "cs_second").text).toContain("von Hand auf paid gesetzt");
  });

  it("tells the team to write by hand when the confirmation never went out", () => {
    const mail = renderConfirmationFailedNotice({ name: "<b>Anna</b>", email: "anna@example.ch" }, "cs_test_2", 6);
    expect(mail.subject).toBe("KI-Workshop: Bestätigung an <b>Anna</b> nicht versandt");
    expect(mail.text).toContain("anna@example.ch ging seit 6 Stunden nicht raus");
    expect(mail.text).toContain("cs_test_2");
  });
});
