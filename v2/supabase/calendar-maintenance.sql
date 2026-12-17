-- Run only after the calendar migration and Edge Function are deployed.
-- Vault entries ga_calendar_url and ga_calendar_cron_secret must exist.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'ga-calendar-maintenance',
  '*/5 * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'ga_calendar_url'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-calendar-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'ga_calendar_cron_secret')
      ),
      body := '{"action":"maintenance"}'::jsonb,
      timeout_milliseconds := 60000
    );
  $job$
);
