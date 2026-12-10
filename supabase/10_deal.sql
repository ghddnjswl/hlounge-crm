-- 계약 단계 (동호지정 / 가계약 / 계약완료) (한 번만 실행)
alter table public.customers add column if not exists deal    text not null default '';
alter table public.customers add column if not exists deal_at timestamptz;
