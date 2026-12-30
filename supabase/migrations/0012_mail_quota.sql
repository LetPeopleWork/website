-- Daily limits for the public forms whose functions send mail: capture-lead,
-- request-trial and submit-survey, and for the licence purchase,
-- create-payment, which opens Stripe check-out pages (Peter, 2026-12-30). The
-- functions call take_mail_quota before they store, send or ask Stripe for
-- anything; the limits themselves are in supabase/_shared/publicForms.ts
-- (MAIL_LIMITS, PAYMENT_LIMITS).
--
--   * One row per call that was let through: the form, a one-way code of the
--     email address and of the sender's network address (HMAC with a server
--     secret, made in the function; never the address itself), and the time.
--     The survey stores neither code (it promises anonymity), only the time.
--   * Counted over the last 23 hours, per form. Rows older than that are
--     deleted on each call and by an hourly pg_cron job (like 0010), so a
--     code never stays longer than one day, even when nobody uses a form.
--   * RLS is on and there is NO policy for anon or authenticated, and their
--     table grants are revoked: only the service role (the functions) reads
--     or writes. Sign-up is open on this project, so "authenticated" means
--     anyone.
--   * The function takes a lock per form, so two calls at the same moment
--     cannot both take the last unit.
--
-- Run it before the functions that call it are deployed: until then, those
-- functions refuse every call (they treat a missing check as "no").
--
-- Safe to run twice.

create table if not exists public.mail_quota_events (
  id bigint generated always as identity primary key,
  form text not null check (form in ('capture-lead', 'request-trial', 'submit-survey', 'create-payment')),
  email_hash text check (email_hash is null or char_length(email_hash) <= 64),
  sender_hash text check (sender_hash is null or char_length(sender_hash) <= 64),
  created_at timestamptz not null default now()
);

create index if not exists mail_quota_events_form_created_at
  on public.mail_quota_events (form, created_at);

alter table public.mail_quota_events enable row level security;
revoke all on table public.mail_quota_events from anon, authenticated;
revoke all on sequence public.mail_quota_events_id_seq from anon, authenticated;
grant select, insert, delete on table public.mail_quota_events to service_role;

-- 'ok': the call may go on, and one unit is taken. 'last': the same, and this
-- was the last unit of the form's overall limit (the function mails the team
-- once). 'busy': a limit is reached (per email, per sender, or overall),
-- nothing is taken.
create or replace function public.take_mail_quota(
  p_form text,
  p_email_hash text,
  p_sender_hash text,
  p_per_email int,
  p_per_sender int,
  p_overall int
) returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  calls_in_all int;
  calls_for_email int;
  calls_for_sender int;
begin
  if p_form is null or p_form not in ('capture-lead', 'request-trial', 'submit-survey', 'create-payment') then
    raise exception 'unknown form %', p_form using errcode = '22023';
  end if;
  if p_per_email is null or p_per_sender is null or p_overall is null
     or p_per_email < 1 or p_per_sender < 1 or p_overall < 1 then
    raise exception 'limits must be positive' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('mail_quota_events:' || p_form));

  delete from public.mail_quota_events where created_at < now() - interval '23 hours';

  select count(*),
         count(*) filter (where p_email_hash is not null and email_hash = p_email_hash),
         count(*) filter (where p_sender_hash is not null and sender_hash = p_sender_hash)
    into calls_in_all, calls_for_email, calls_for_sender
    from public.mail_quota_events
   where form = p_form
     and created_at > now() - interval '23 hours';

  if calls_in_all >= p_overall
     or calls_for_email >= p_per_email
     or calls_for_sender >= p_per_sender then
    return 'busy';
  end if;

  insert into public.mail_quota_events (form, email_hash, sender_hash)
  values (p_form, p_email_hash, p_sender_hash);
  if calls_in_all + 1 = p_overall then
    return 'last';
  end if;
  return 'ok';
end;
$$;

revoke all on function public.take_mail_quota(text, text, text, int, int, int)
  from public, anon, authenticated;
grant execute on function public.take_mail_quota(text, text, text, int, int, int)
  to service_role;

-- The hourly clean-up. cron.schedule replaces a job with the same name.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'mail-quota-cleanup',
  '23 * * * *',
  $job$
    delete from public.mail_quota_events where created_at < now() - interval '23 hours';
  $job$
);

-- Let the API see the new function at once.
notify pgrst, 'reload schema';
