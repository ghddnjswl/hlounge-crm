-- 계약완료 고객의 수수료 금액 (만원 단위) (한 번만 실행)
alter table public.customers add column if not exists fee_amount numeric;
