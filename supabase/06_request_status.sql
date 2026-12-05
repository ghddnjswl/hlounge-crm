-- 요청 확인·처리 표시용 (한 번만 실행)
alter table public.customers add column if not exists todo_seen_at timestamptz;
alter table public.customers add column if not exists todo_done_at timestamptz;
alter table public.customers add column if not exists todo_last text not null default '';
