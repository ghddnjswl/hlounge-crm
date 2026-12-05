-- =====================================================================
-- 3단계: "다시 전화할 날" 콜 알림 (한 번만 실행)
-- Supabase → SQL Editor → New query → 전체 붙여넣기 → Run
-- (remind 기능을 먼저 올린 뒤 실행하세요)
-- =====================================================================

-- 고객마다 다음 콜 날짜·시간
alter table public.customers add column if not exists call_date date;
alter table public.customers add column if not exists call_time text not null default '';
alter table public.customers add column if not exists call_notified_at timestamptz;
alter table public.customers add column if not exists call_alerts int not null default 0;
create index if not exists customers_call_idx on public.customers(call_date);

-- 아침 요약을 하루 한 번만 보내려고 기록
create table if not exists public.digest_log (
  day      date not null,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  primary key (day, user_id)
);
alter table public.digest_log enable row level security;

-- 5분마다 remind 기능을 깨워서, 시간이 된 콜 알림을 보냄
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule(
  'crm-remind',
  '*/5 * * * *',
  $$ select net.http_post(
       url := 'https://vjaqsytzdlhhgqabhkhw.supabase.co/functions/v1/remind',
       headers := '{"Content-Type":"application/json"}'::jsonb,
       body := '{}'::jsonb
     ) $$
);

select jobname, schedule, active from cron.job;
