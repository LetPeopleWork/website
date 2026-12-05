// Facts of the workshop «KI sinnvoll nutzen» that the page shows. The edge
// functions take the same facts from supabase/_shared/kiWorkshop.ts;
// workshop.parity.test.ts keeps the two equal.

export const WORKSHOP = {
  dateLabel: "Freitag, 5. Februar 2027",
  timeLabel: "09:00 bis 13:00 Uhr",
  placeShort: "Flex Kalkbreite, Zürich",
  placeLabel: "Flex Kalkbreite, Kalkbreitestrasse 6, 8003 Zürich",
  seats: 10,
  contact: "training@letpeople.work",
  /** Sign-up closes at the end of Wednesday 3 February, Swiss time (CET). */
  closesAtIso: "2027-02-03T23:00:00Z",
  closesLabel: "Mittwoch, 3. Februar 2027",
  cancellation: [
    "Bis 7 Tage vorher (29. Januar 2027) kannst du dich kostenlos abmelden und bekommst den ganzen Betrag zurück.",
    "Danach erstatten wir nichts mehr, aber eine andere Person kann deinen Platz übernehmen.",
  ],
  guarantee: "Findet garantiert statt.",
} as const;

/**
 * The sign-up form on the page. On since 5 Dec 2026 (Peter: live without a
 * test payment first): migrations 0009 and 0010 are applied, the Payment Link
 * and the webhook to workshop-webhook exist in the Stripe account "Consulting
 * & Workshops", and the webhook's signing secret is in Supabase as
 * STRIPE_WORKSHOP_WEBHOOK_SECRET (set through the workflow
 * set-workshop-webhook-secret.yml). Turned off, the page shows the mail path,
 * and /ki-sinnvoll-nutzen/?vorschau=anmeldung still shows the form.
 */
export const REGISTRATION_OPEN = true;

/** The page hides the form at the deadline; the server refuses it then too. */
export const signUpClosed = (nowMs: number): boolean => nowMs >= Date.parse(WORKSHOP.closesAtIso);
export const PREVIEW_PARAM = "vorschau";
export const PREVIEW_VALUE = "anmeldung";
