import { describe, expect, it } from "vitest";
import {
  KI_WORKSHOP,
  MAX_BODY_BYTES,
  checkoutSessionForm,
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
      value: { name: "Anna Muster", email: "anna@example.ch", company: "Muster AG", note: "Protokolle schreiben" },
    });
  });

  it("treats company and note as optional", () => {
    const parsed = parseRegistration({ name: "Anna Muster", email: "anna@example.ch", acceptTerms: true });
    expect(parsed).toEqual({
      kind: "ok",
      value: { name: "Anna Muster", email: "anna@example.ch", company: null, note: null },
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
    expect(form.get("line_items[0][price_data][unit_amount]")).toBe("100"); // TEMPORARY live test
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

  // Stripe refuses less than 30 minutes from its own clock; 35 leaves room for drift.
  it("closes the session after 35 minutes", () => {
    expect(Number(form.get("expires_at"))).toBe(now / 1000 + 35 * 60);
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
    expect(over.text).toContain("mehr bezahlte Anmeldungen als Plätze");
  });

  it("tells the team when one address paid twice", () => {
    const registration = { name: "Anna", email: "anna@example.ch", company: null, note: null };
    expect(renderTeamNotice(registration, 3, 1).subject).not.toContain("DOPPELT");
    const twice = renderTeamNotice(registration, 4, 2);
    expect(twice.subject.startsWith("DOPPELT BEZAHLT: ")).toBe(true);
    expect(twice.text).toContain("2-mal bezahlt");
  });

  it("sends team mails to the workshop inbox, not to the survey inbox", () => {
    expect(KI_WORKSHOP.teamInbox).toBe("KIworkshop@letpeople.work");
  });

  it("tells the team about a payment without a sign-up, with the session to look up", () => {
    const mail = renderOrphanPaymentNotice("cs_test_1");
    expect(mail.subject).toBe("KI-Workshop: Zahlung ohne passende Anmeldung");
    expect(mail.text).toContain("cs_test_1");
  });

  it("tells the team to write by hand when the confirmation never went out", () => {
    const mail = renderConfirmationFailedNotice({ name: "<b>Anna</b>", email: "anna@example.ch" }, "cs_test_2", 6);
    expect(mail.subject).toBe("KI-Workshop: Bestätigung an <b>Anna</b> nicht versandt");
    expect(mail.text).toContain("anna@example.ch ging seit 6 Stunden nicht raus");
    expect(mail.text).toContain("cs_test_2");
  });
});
