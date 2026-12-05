import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import LegalInfoDialog from "@/components/LegalInfoDialog";
import { prices } from "@/lib/pricing";
import { trackEvent } from "@/lib/plausible";
import { createEdgeFunctionRegistration } from "./adapters/edgeFunctionRegistration";
import type { RegistrationResult, WorkshopRegistration } from "./ports";
import { WORKSHOP } from "./workshop";

// The sign-up for the workshop. Sends the fields to register-workshop and,
// when a seat is free, goes on to Stripe, where the person pays by card or TWINT.
// Analytics get the step only, never a name or an address.

interface RegistrationFormProps {
  /** Injectable for tests; defaults to the real edge function. */
  registration?: WorkshopRegistration;
  /** Injectable for tests; defaults to leaving for the Stripe page. */
  goTo?: (url: string) => void;
}

const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

const MESSAGES: Record<Exclude<RegistrationResult["kind"], "checkout">, string> = {
  "already-paid": `Mit dieser E-Mail-Adresse bist du schon angemeldet. Fragen? Schreib uns an ${WORKSHOP.contact}.`,
  full: `Der Workshop ist ausgebucht. Schreib uns an ${WORKSHOP.contact}, dann setzen wir dich auf die Warteliste.`,
  busy: `Das hat gerade nicht geklappt. Versuch es in ein paar Minuten nochmals oder schreib uns an ${WORKSHOP.contact}.`,
  invalid: "Bitte prüfe deinen Namen und deine E-Mail-Adresse.",
  closed: `Die Anmeldung ist geschlossen. Möchtest du trotzdem dabei sein? Schreib uns an ${WORKSHOP.contact}.`,
};

const RegistrationForm = ({ registration, goTo }: RegistrationFormProps) => {
  const service = useMemo(() => registration ?? createEdgeFunctionRegistration(), [registration]);
  const leave = goTo ?? ((url: string) => window.location.assign(url));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [note, setNote] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return setMessage("Bitte gib deinen Vor- und Nachnamen ein.");
    if (!EMAIL_PATTERN.test(email.trim())) return setMessage("Bitte gib eine gültige E-Mail-Adresse ein.");
    if (!acceptTerms) return setMessage("Bitte bestätige die Abmeldebedingungen und die Datenschutzerklärung.");

    setMessage(null);
    setSending(true);
    trackEvent("KI workshop", { action: "register-submit" });
    try {
      const result = await service.register({
        name: name.trim(),
        email: email.trim(),
        company: company.trim(),
        note: note.trim(),
        acceptTerms,
        website,
      });
      if (result.kind === "checkout") {
        trackEvent("KI workshop", { action: "checkout-open" });
        leave(result.url);
        return;
      }
      trackEvent("KI workshop", { action: `register-${result.kind}` });
      setMessage(MESSAGES[result.kind]);
    } catch {
      setMessage(MESSAGES.busy);
    }
    setSending(false);
  };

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
        {sending ? "Einen Moment …" : "Weiter zur Zahlung"}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Du zahlst {prices.kiWorkshopPerPerson} über Stripe, mit Karte oder TWINT. Dein Platz ist sicher, sobald die Zahlung
        durch ist; dann bekommst du eine Bestätigung per E-Mail. Deine Angaben nutzen wir nur für diesen Workshop
        und löschen sie spätestens 12 Monate danach.
      </p>

      <LegalInfoDialog open={privacyOpen} onOpenChange={setPrivacyOpen} defaultTab="privacy" />
    </form>
  );
};

export default RegistrationForm;
