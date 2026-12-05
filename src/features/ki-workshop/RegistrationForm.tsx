import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import LegalInfoDialog from "@/components/LegalInfoDialog";
import { prices } from "@/lib/pricing";
import { trackEvent } from "@/lib/plausible";
import { createEdgeFunctionRegistration } from "./adapters/edgeFunctionRegistration";
import type { Payment, RegistrationResult, WorkshopRegistration } from "./ports";
import { WORKSHOP } from "./workshop";

// The sign-up for the workshop. Sends the fields to register-workshop. Then,
// when a seat is free, either goes on to Stripe, where the person pays by card
// or TWINT, or holds the seat for an invoice that the team sends.
// Analytics get the step only, never a name or an address.

interface RegistrationFormProps {
  /** Injectable for tests; defaults to the real edge function. */
  registration?: WorkshopRegistration;
  /** Injectable for tests; defaults to leaving for the Stripe page. */
  goTo?: (url: string) => void;
}

const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
/** The server refuses a shorter address: it cannot carry an invoice. */
const MIN_BILLING_ADDRESS = 10;

const MESSAGES: Record<Exclude<RegistrationResult["kind"], "checkout" | "invoice-requested">, string> = {
  "already-paid": `Mit dieser E-Mail-Adresse bist du schon angemeldet. Fragen? Schreib uns an ${WORKSHOP.contact}.`,
  full: `Der Workshop ist ausgebucht. Schreib uns an ${WORKSHOP.contact}, dann setzen wir dich auf die Warteliste.`,
  "invoice-busy": `Per Rechnung sind heute schon viele Anmeldungen eingegangen. Zahle direkt mit Karte oder TWINT, oder schreib uns an ${WORKSHOP.contact}, dann schicken wir dir die Rechnung.`,
  busy: `Das hat gerade nicht geklappt. Versuch es in ein paar Minuten nochmals oder schreib uns an ${WORKSHOP.contact}.`,
  invalid: "Bitte prüfe deinen Namen, deine E-Mail-Adresse und, bei einer Rechnung, die Rechnungsadresse.",
  closed: `Die Anmeldung ist geschlossen. Möchtest du trotzdem dabei sein? Schreib uns an ${WORKSHOP.contact}.`,
};

const RegistrationForm = ({ registration, goTo }: RegistrationFormProps) => {
  const service = useMemo(() => registration ?? createEdgeFunctionRegistration(), [registration]);
  const leave = goTo ?? ((url: string) => window.location.assign(url));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState<Payment>("checkout");
  const [billingAddress, setBillingAddress] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [invoiceRequested, setInvoiceRequested] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const byInvoice = payment === "invoice";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return setMessage("Bitte gib deinen Vor- und Nachnamen ein.");
    if (!EMAIL_PATTERN.test(email.trim())) return setMessage("Bitte gib eine gültige E-Mail-Adresse ein.");
    if (byInvoice && billingAddress.trim().length < MIN_BILLING_ADDRESS) {
      return setMessage("Bitte gib die Rechnungsadresse ein: Firma oder Name, Strasse und Nummer, PLZ und Ort.");
    }
    if (!acceptTerms) return setMessage("Bitte bestätige die Abmeldebedingungen und die Datenschutzerklärung.");

    setMessage(null);
    setSending(true);
    trackEvent("KI workshop", { action: "register-submit", payment });
    try {
      const result = await service.register({
        name: name.trim(),
        email: email.trim(),
        company: company.trim(),
        note: note.trim(),
        payment,
        billingAddress: byInvoice ? billingAddress.trim() : "",
        acceptTerms,
        website,
      });
      if (result.kind === "checkout") {
        trackEvent("KI workshop", { action: "checkout-open" });
        leave(result.url);
        return;
      }
      trackEvent("KI workshop", { action: `register-${result.kind}` });
      if (result.kind === "invoice-requested") setInvoiceRequested(true);
      else setMessage(MESSAGES[result.kind]);
    } catch {
      setMessage(MESSAGES.busy);
    }
    setSending(false);
  };

  if (invoiceRequested) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-lg bg-primary/5 p-4 text-sm leading-relaxed" data-testid="ki-invoice-requested">
        <p className="font-medium">Danke, wir halten deinen Platz.</p>
        <p>
          Wir prüfen deine Angaben und schicken dir in den nächsten Tagen die Rechnung über {prices.kiWorkshopPerPerson}{" "}
          an {email.trim()}. Die Rechnung ist deine Bestätigung. Fragen? Schreib uns an {WORKSHOP.contact}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4" data-testid="ki-form">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ki-name">Vor- und Nachname</Label>
        <Input id="ki-name" autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ki-email">E-Mail</Label>
        <Input
          id="ki-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ki-company">
          Firma <span className="font-normal text-muted-foreground">(freiwillig)</span>
        </Label>
        <Input
          id="ki-company"
          autoComplete="organization"
          maxLength={120}
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ki-note">
          Was kostet dich im Alltag Zeit? <span className="font-normal text-muted-foreground">(freiwillig)</span>
        </Label>
        <Textarea id="ki-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        <p className="text-xs text-muted-foreground">Hilft uns, das Vorgespräch vorzubereiten.</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Wie möchtest du zahlen?</legend>
        <RadioGroup value={payment} onValueChange={(value) => setPayment(value as Payment)} className="gap-2">
          <div className="flex items-start gap-3">
            <RadioGroupItem id="ki-pay-checkout" value="checkout" className="mt-0.5" />
            <Label htmlFor="ki-pay-checkout" className="text-sm font-normal leading-relaxed">
              Jetzt bezahlen, mit Karte oder TWINT
            </Label>
          </div>
          <div className="flex items-start gap-3">
            <RadioGroupItem id="ki-pay-invoice" value="invoice" className="mt-0.5" />
            <Label htmlFor="ki-pay-invoice" className="text-sm font-normal leading-relaxed">
              Per Rechnung, zum Beispiel über deine Firma
            </Label>
          </div>
        </RadioGroup>
      </fieldset>

      {byInvoice && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ki-billing">Rechnungsadresse</Label>
          <Textarea
            id="ki-billing"
            rows={4}
            maxLength={300}
            autoComplete="street-address"
            placeholder={"Firma oder Name\nStrasse und Nummer\nPLZ und Ort"}
            value={billingAddress}
            onChange={(e) => setBillingAddress(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Mit Referenz oder Bestellnummer, falls deine Firma eine braucht.</p>
        </div>
      )}

      {/* Only bots fill this in. Off screen, out of the tab order, not announced. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="ki-website">Bitte leer lassen</label>
        <input
          id="ki-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="flex items-start gap-3">
        <Checkbox
          id="ki-terms"
          className="mt-0.5"
          checked={acceptTerms}
          onCheckedChange={(checked) => setAcceptTerms(checked === true)}
        />
        <Label htmlFor="ki-terms" className="text-sm font-normal leading-relaxed">
          Ich akzeptiere die Abmeldebedingungen und habe die{" "}
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="font-medium text-primary underline underline-offset-4"
          >
            Datenschutzerklärung
          </button>{" "}
          (Englisch) gelesen.
        </Label>
      </div>

      {message && (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      )}

      <Button type="submit" size="lg" disabled={sending} className="rounded-full">
        {sending ? "Einen Moment …" : byInvoice ? "Platz reservieren" : "Weiter zur Zahlung"}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {byInvoice
          ? `Wir halten deinen Platz und schicken dir in den nächsten Tagen die Rechnung über ${prices.kiWorkshopPerPerson}; sie ist deine Bestätigung.`
          : `Du zahlst ${prices.kiWorkshopPerPerson} über Stripe, mit Karte oder TWINT. Dein Platz ist sicher, sobald die Zahlung durch ist; dann bekommst du eine Bestätigung per E-Mail.`}{" "}
        Deine Angaben nutzen wir nur für diesen Workshop und löschen sie spätestens 12 Monate danach.
      </p>

      <LegalInfoDialog open={privacyOpen} onOpenChange={setPrivacyOpen} defaultTab="privacy" />
    </form>
  );
};

export default RegistrationForm;
