-- Расписание: каждые 10 минут бот проверяет, кому напомнить и не пора ли начать новую неделю.
-- Перед запуском замените PROJECT_REF и WEBHOOK_SECRET на свои значения.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'sobralis-tick',
  '*/10 * * * *',
  $$ select net.http_post(
       url := 'https://PROJECT_REF.supabase.co/functions/v1/sobralis/tick?key=WEBHOOK_SECRET',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb
     ); $$
);
