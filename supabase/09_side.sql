-- 사이드(제3자에게 콜 넘김) 기능 (한 번만 실행)
alter table public.site_info add column if not exists kind       text not null default 'direct'; -- direct / side
alter table public.site_info add column if not exists side_name  text not null default '';
alter table public.site_info add column if not exists side_phone text not null default '';
alter table public.site_info add column if not exists side_fee   text not null default '';
alter table public.customers add column if not exists side_status text not null default '';     -- '' / 전달 / 방문 / 계약 / 취소
alter table public.customers add column if not exists side_at     timestamptz;
