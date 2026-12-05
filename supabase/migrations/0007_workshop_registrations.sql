-- Sign-ups for the workshop «KI sinnvoll nutzen» (src/pages/KiWorkshop.tsx,
-- supabase/functions/register-workshop, supabase/functions/stripe-webhook).
--
-- The table holds personal data: name, email, and an optional company and
-- note. Only the edge functions reach it, with the service role:
--   * RLS is on and there is NO policy for anon or authenticated, and their
--     table grants are revoked. Sign-up is open on this Supabase project, so
--     "authenticated" means anybody with an email address: neither the public
--     key nor any signed-in account can read or write a single row.
--   * Seats go through start_workshop_registration(), which only the service
--     role may execute. It takes a lock per workshop, so the checks and the
--     insert cannot interleave.
-- The founders read the rows in the Supabase dashboard (Table Editor).
--
-- Retention: delete a workshop's rows 12 months after its last deep dive.
-- Unpaid rows go after 4 days (below). Payments stay in Stripe, which keeps
-- what Swiss commercial law requires.

create table if not exists public.workshop_registrations (
  id uuid primary key default gen_random_uuid(),
  workshop text not null,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 254),
  company text check (company is null or char_length(company) <= 120),
  note text check (note is null or char_length(note) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  stripe_session_id text unique,
  -- One-way code of the sender's network address (register-workshop), only
  -- to limit open sign-ups per sender. Cleared when the seat is paid.
  client_hash text check (client_hash is null or char_length(client_hash) <= 64),
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  -- Set once the participant's confirmation mail went out; until then the
  -- webhook answers Stripe with an error, so Stripe sends the event again.
  confirmation_sent_at timestamptz
);

create index if not exists workshop_registrations_workshop_status_idx
  on public.workshop_registrations (workshop, status, created_at);

alter table public.workshop_registrations enable row level security;
revoke all on table public.workshop_registrations from anon, authenticated;

-- One call per sign-up, before the Stripe Checkout Session is created.
-- Outcomes: 'started' (with the new row's id), 'already-paid' (this email has
-- a paid seat), 'full' (all seats are paid), 'busy' (too many open sign-ups:
-- 5 per sender or 3 per email in the last hour, or 300 in all as a backstop).
--
-- Only paid seats count towards 'full'. Counting open check-outs as well would
-- let anybody block the workshop by starting ten check-outs; the price of not
-- doing it is that two people paying for the last seat in the same minutes can
-- both get it. stripe-webhook flags that case in the team mail.
-- Known limit: a bot spread over many network addresses can still reach the
-- backstop. The next step would be a CAPTCHA such as Cloudflare Turnstile.
create or replace function public.start_workshop_registration(
  p_workshop text,
  p_name text,
  p_email text,
  p_company text,
  p_note text,
  p_seats int,
  p_client text
) returns table (outcome text, registration_id uuid)
language plpgsql
security invoker
set search_path = public
as $$
declare
  paid_seats int;
  open_in_all int;
  open_for_client int;
  open_for_email int;
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('workshop_registrations:' || p_workshop));

  -- Check-outs left unpaid. Stripe closes them after 35 minutes but retries a
  -- webhook for up to 3 days, so a row must outlive those retries; after 4
  -- days there is nothing left to wait for, and no reason to keep the data.
  delete from public.workshop_registrations
   where status = 'pending' and created_at < now() - interval '4 days';

  if exists (
    select 1 from public.workshop_registrations
     where workshop = p_workshop and status = 'paid' and lower(email) = lower(p_email)
  ) then
    return query select 'already-paid'::text, null::uuid;
    return;
  end if;

  select count(*) into paid_seats
    from public.workshop_registrations
   where workshop = p_workshop and status = 'paid';
  if paid_seats >= p_seats then
    return query select 'full'::text, null::uuid;
    return;
  end if;

  select count(*),
         count(*) filter (where client_hash = p_client),
         count(*) filter (where lower(email) = lower(p_email))
    into open_in_all, open_for_client, open_for_email
    from public.workshop_registrations
   where workshop = p_workshop and status = 'pending' and created_at > now() - interval '1 hour';
  -- A person retrying after a cancelled payment needs one or two more tries.
  if open_for_client >= 5 or open_for_email >= 3 or open_in_all >= 300 then
    return query select 'busy'::text, null::uuid;
    return;
  end if;

  insert into public.workshop_registrations (workshop, name, email, company, note, client_hash)
  values (p_workshop, p_name, p_email, p_company, p_note, p_client)
  returning id into new_id;

  return query select 'started'::text, new_id;
end;
$$;

revoke all on function public.start_workshop_registration(text, text, text, text, text, int, text)
  from public, anon, authenticated;
grant execute on function public.start_workshop_registration(text, text, text, text, text, int, text)
  to service_role;
