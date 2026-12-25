-- 19. 사이드 고객 수수료 비율 (90 / 70 %) (한 번만 실행)
alter table public.customers add column if not exists side_rate int;
