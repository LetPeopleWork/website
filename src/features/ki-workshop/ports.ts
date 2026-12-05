// Sign-up for the workshop «KI sinnvoll nutzen». The form sends these fields
// to the register-workshop edge function and gets back where to go next.

export interface RegistrationInput {
  readonly name: string;
  readonly email: string;
  readonly company: string;
  readonly note: string;
  readonly acceptTerms: boolean;
  /** The hidden field only bots fill in. */
  readonly website: string;
}

export type RegistrationResult =
  | { readonly kind: "checkout"; readonly url: string }
  | { readonly kind: "already-paid" }
  | { readonly kind: "full" }
  | { readonly kind: "busy" }
  /** The sign-up deadline has passed (the server's clock decides). */
  | { readonly kind: "closed" }
  | { readonly kind: "invalid" };

export interface WorkshopRegistration {
  /** Throws when the sign-up could not be processed at all. */
  register(input: RegistrationInput): Promise<RegistrationResult>;
}
