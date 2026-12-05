// Sign-up for the workshop «KI sinnvoll nutzen». The form sends these fields
// to the register-workshop edge function and gets back where to go next.

/** "checkout": card or TWINT on Stripe now. "invoice": the team sends an invoice. */
export type Payment = "checkout" | "invoice";

export interface RegistrationInput {
  readonly name: string;
  readonly email: string;
  readonly company: string;
  readonly note: string;
  readonly payment: Payment;
  /** Needed for an invoice only; empty otherwise. */
  readonly billingAddress: string;
  readonly acceptTerms: boolean;
  /** The hidden field only bots fill in. */
  readonly website: string;
}

export type RegistrationResult =
  | { readonly kind: "checkout"; readonly url: string }
  /** The seat is held; the team sends the invoice. */
  | { readonly kind: "invoice-requested" }
  | { readonly kind: "already-paid" }
  | { readonly kind: "full" }
  /** Already 5 invoice requests in the last 24 hours: pay now, or write to the team. */
  | { readonly kind: "invoice-busy" }
  | { readonly kind: "busy" }
  /** The sign-up deadline has passed (the server's clock decides). */
  | { readonly kind: "closed" }
  | { readonly kind: "invalid" };

export interface WorkshopRegistration {
  /** Throws when the sign-up could not be processed at all. */
  register(input: RegistrationInput): Promise<RegistrationResult>;
}
