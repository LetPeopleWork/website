-- Removes the sign-ups from the live test of 5 December 2026 (one CHF 1 TWINT
-- payment, refunded in Stripe, plus unpaid tries). They used the team inbox
-- as participant address, which no real participant uses. Without this, the
-- refunded test would hold one of the 10 seats. Safe to run twice.
delete from public.workshop_registrations
 where workshop = 'ki-sinnvoll-nutzen-2027-02-05'
   and lower(email) = 'kiworkshop@letpeople.work'
returning status;
