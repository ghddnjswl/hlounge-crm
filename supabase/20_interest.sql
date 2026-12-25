-- 20. 고객 관심 타입 (예: 84A) (한 번만 실행)
alter table public.customers add column if not exists interest text not null default '';
