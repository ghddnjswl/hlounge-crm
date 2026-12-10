-- 통화 결과(부재중 횟수) 기록용 (한 번만 실행)
alter table public.customers add column if not exists call_miss int not null default 0;
