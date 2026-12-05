-- =====================================================================
-- 2단계: 휴대폰 알림 + 네이버 캘린더 자동 등록 (한 번만 실행)
-- Supabase → SQL Editor → New query → 전체 붙여넣기 → Run
-- =====================================================================

-- 휴대폰 알림 받을 기기 목록
create table if not exists public.push_subs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  endpoint    text not null unique,
  sub         jsonb not null,
  created_at  timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "push own" on public.push_subs;
create policy "push own" on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subs to authenticated;

-- 네이버 캘린더에 들어간 일정 주소 (예약 변경·취소 때 같은 일정을 고치려고)
alter table public.customers add column if not exists naver_href text not null default '';
alter table public.customers add column if not exists naver_status text not null default '';
