-- Removes the two sign-ups from the live demo of 5 December 2026: one on the
-- invoice path, one through the Payment Link with a single-use 100% code
-- (CHF 0, no money moved). They used two test addresses that no real
-- participant uses. Without this, the demo would hold two of the 10 seats.
-- Safe to run twice.
delete from public.workshop_registrations
 where workshop = 'ki-sinnvoll-nutzen-2027-02-05'
   and lower(email) in ('test-anmeldung@letpeople.work', 'test-zahlung@letpeople.work')
returning email, status;
