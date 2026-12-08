-- Workshop sign-ups: clean up on a schedule, not only at the next sign-up
-- (review, 2026-12-05). The privacy text promises that the one-way code of
-- the network address goes after one day and that unpaid check-outs go after
-- four days. start_workshop_registration (0009) also does both, but only when
-- somebody signs up; in a quiet week, or after the sign-up deadline, nothing
-- would run. pg_cron, Supabase's scheduler, runs the same clean-up every hour.
--
-- The code is cleared after 23 hours, so that with the hourly run it never
-- stays longer than a day. The limits only use codes of the last hour.
--
-- Safe to run twice: cron.schedule replaces a job with the same name.

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'workshop-registrations-cleanup',
  '17 * * * *',
  $job$
    delete from public.workshop_registrations
     where status = 'pending' and created_at < now() - interval '4 days';
    update public.workshop_registrations set client_hash = null
     where client_hash is not null and created_at < now() - interval '23 hours';
  $job$
);
