-- 콜 알림 다시 울리기용 (한 번만 실행)
alter table public.customers add column if not exists call_alerts int not null default 0;
