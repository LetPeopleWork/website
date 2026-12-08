-- Workshop «KI sinnvoll nutzen»: sign-up "per Rechnung" next to payment by
-- card or TWINT (Peter, 2026-12-05). Builds on 0007_workshop_registrations.sql.
--
-- An invoice sign-up holds its seat at once, with status 'invoice'. Nothing
-- goes to the participant automatically: the team checks the request (one
-- team mail per request), sends the invoice from Stripe, and later sets the
-- status to 'paid', or to 'cancelled' to free the seat.
--
-- Seats: 'paid' and 'invoice' count as taken. Open check-outs ('pending')
-- still do not, so nobody can block the workshop by starting check-outs.
-- An invoice request holds a seat without a payment, so they are limited:
-- at most 5 new ones in 24 hours, from all senders together (Peter,
-- 2026-12-05). The sender's network address can be faked; this limit does not
-- depend on it. A cancelled request still counts for its day. The team sees
-- each request, so it can cancel fakes.
--
-- Safe to run twice.

alter table public.workshop_registrations
  add column if not exists billing_address text
    check (billing_address is null or char_length(billing_address) <= 300);

-- Drop every check on status, whatever its name, so that no old check that
-- refuses 'invoice' can stay behind. The check on billing_address is not one
-- of them: it is dropped and added again below.
do $$
declare
  old_check record;
begin
  for old_check in
    select conname from pg_constraint
     where conrelid = 'public.workshop_registrations'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) like '%status%'
       and pg_get_constraintdef(oid) not like '%billing_address%'
  loop
    execute format('alter table public.workshop_registrations drop constraint %I', old_check.conname);
  end loop;
end $$;
alter table public.workshop_registrations
  add constraint workshop_registrations_status_check
    check (status in ('pending', 'invoice', 'paid', 'cancelled'));

-- Without an address the team cannot send the invoice.
alter table public.workshop_registrations
  drop constraint if exists workshop_registrations_invoice_address_check;
alter table public.workshop_registrations
  add constraint workshop_registrations_invoice_address_check
    check (status <> 'invoice' or billing_address is not null);

-- The 0007 version had no payment choice. Dropping it means a caller with the
-- old arguments gets an error, never a seat taken the old way.
drop function if exists public.start_workshop_registration(text, text, text, text, text, int, text);

-- Outcomes: 'started' (open check-out, with the new row's id), 'invoice-requested'
-- (seat held for an invoice, with the id), 'already-paid' (this email already
-- has a paid or invoiced seat), 'full', 'invoice-busy' (5 invoice requests in
-- the last 24 hours already), 'busy' (too many open sign-ups: 5 per sender or
-- 3 check-outs per email in the last hour, or 300 in all).
create or replace function public.start_workshop_registration(
  p_workshop text,
  p_name text,
  p_email text,
  p_company text,
  p_note text,
  p_seats int,
  p_client text,
  p_payment text,
  p_billing_address text
) returns table (outcome text, registration_id uuid)
language plpgsql
security invoker
set search_path = public
as $$
declare
  taken_seats int;
  open_in_all int;
  open_for_client int;
  open_for_email int;
  invoices_today int;
  new_id uuid;
begin
  if p_payment is null or p_payment not in ('checkout', 'invoice') then
    raise exception 'unknown payment %', p_payment using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('workshop_registrations:' || p_workshop));

  -- Check-outs left unpaid: see 0007 (Stripe retries a webhook for 3 days).
  delete from public.workshop_registrations
   where status = 'pending' and created_at < now() - interval '4 days';
  -- The network code is only for the limit of the last hour.
  update public.workshop_registrations set client_hash = null
   where client_hash is not null and created_at < now() - interval '1 day';

  if exists (
    select 1 from public.workshop_registrations
     where workshop = p_workshop and status in ('paid', 'invoice') and lower(email) = lower(p_email)
  ) then
    return query select 'already-paid'::text, null::uuid;
    return;
  end if;

  select count(*) into taken_seats
    from public.workshop_registrations
   where workshop = p_workshop and status in ('paid', 'invoice');
  if taken_seats >= p_seats then
    return query select 'full'::text, null::uuid;
    return;
  end if;

  -- Only invoice rows have a billing address, whatever their status now.
  if p_payment = 'invoice' then
    select count(*) into invoices_today
      from public.workshop_registrations
     where workshop = p_workshop
       and billing_address is not null
       and created_at > now() - interval '24 hours';
    if invoices_today >= 5 then
      return query select 'invoice-busy'::text, null::uuid;
      return;
    end if;
  end if;

  select count(*),
         count(*) filter (where client_hash = p_client),
         count(*) filter (where status = 'pending' and lower(email) = lower(p_email))
    into open_in_all, open_for_client, open_for_email
    from public.workshop_registrations
   where workshop = p_workshop
     and status in ('pending', 'invoice')
     and created_at > now() - interval '1 hour';
  if open_for_client >= 5 or open_for_email >= 3 or open_in_all >= 300 then
    return query select 'busy'::text, null::uuid;
    return;
  end if;

  if p_payment = 'invoice' then
    insert into public.workshop_registrations
      (workshop, name, email, company, note, client_hash, status, billing_address)
    values (p_workshop, p_name, p_email, p_company, p_note, p_client, 'invoice', p_billing_address)
    returning id into new_id;
    return query select 'invoice-requested'::text, new_id;
    return;
  end if;

  insert into public.workshop_registrations (workshop, name, email, company, note, client_hash)
  values (p_workshop, p_name, p_email, p_company, p_note, p_client)
  returning id into new_id;
  return query select 'started'::text, new_id;
end;
$$;

revoke all on function public.start_workshop_registration(text, text, text, text, text, int, text, text, text)
  from public, anon, authenticated;
grant execute on function public.start_workshop_registration(text, text, text, text, text, int, text, text, text)
  to service_role;
