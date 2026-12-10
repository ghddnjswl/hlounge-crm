-- 예약 확인 문자용: 담당자 휴대폰 번호, 현장별 모델하우스 주소 (한 번만 실행)
alter table public.profiles add column if not exists phone text not null default '';

create table if not exists public.site_info (
  site       text primary key,
  mh_addr    text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_info enable row level security;
drop policy if exists "site_info read"   on public.site_info;
drop policy if exists "site_info insert" on public.site_info;
drop policy if exists "site_info update" on public.site_info;
create policy "site_info read"   on public.site_info for select to authenticated using (public.is_approved());
create policy "site_info insert" on public.site_info for insert to authenticated with check (public.is_approved());
create policy "site_info update" on public.site_info for update to authenticated using (public.is_approved()) with check (public.is_approved());
grant select, insert, update on public.site_info to authenticated;
