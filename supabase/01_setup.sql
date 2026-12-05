-- =====================================================================
-- 에이치라운지 분양 고객관리 : 데이터베이스 설정 (한 번만 실행)
-- Supabase → SQL Editor → New query → 전체 붙여넣기 → Run
-- =====================================================================

-- 1) 팀원 정보 ---------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '',
  role        text not null default 'staff' check (role in ('owner','staff')),
  approved    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- 회원가입하면 팀원 정보가 자동으로 생겨요 (대표 승인 전에는 아무것도 못 봐요)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 권한 확인용 함수
create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select approved from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'owner' and approved from public.profiles where id = auth.uid()), false)
$$;

-- 2) 고객 ---------------------------------------------------------------
create table if not exists public.customers (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references public.profiles(id),   -- 담당자
  name          text not null,
  phone         text not null default '',
  grade         text not null default '',      -- 하이엔드 / 일반
  site          text not null default '',      -- 현장명
  birth         text not null default '',      -- 6자리
  addr          text not null default '',      -- 거주지
  stage         text not null default '관심고객', -- 관심고객 / 방문예약
  visit_date    date,
  visit_time    text not null default '',      -- HH:MM
  heat          text not null default '',      -- A B C D
  last_memo     text not null default '',
  todo          text not null default '',      -- 대표 요청
  todo_at       timestamptz,
  created_by    uuid references public.profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists customers_owner_idx on public.customers(owner_id);
create index if not exists customers_visit_idx on public.customers(visit_date);

-- 3) 통화 메모 · 기록 ---------------------------------------------------
create table if not exists public.notes (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers(id) on delete cascade,
  kind         text not null default 'memo',   -- memo / call / request / done
  body         text not null,
  author_id    uuid references public.profiles(id) default auth.uid(),
  created_at   timestamptz not null default now()
);
create index if not exists notes_customer_idx on public.notes(customer_id, created_at desc);

-- 4) 보안 규칙 (로그인 + 대표 승인된 팀원만) -------------------------------
alter table public.profiles  enable row level security;
alter table public.customers enable row level security;
alter table public.notes     enable row level security;

drop policy if exists "profiles read"        on public.profiles;
drop policy if exists "profiles self update" on public.profiles;
drop policy if exists "profiles owner update" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_approved());
create policy "profiles self update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()) and approved = (select approved from public.profiles where id = auth.uid()));
create policy "profiles owner update" on public.profiles for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- 고객: 승인된 팀원은 모두 볼 수 있고, 수정은 담당자 본인 또는 대표
drop policy if exists "customers read"   on public.customers;
drop policy if exists "customers insert" on public.customers;
drop policy if exists "customers update" on public.customers;
drop policy if exists "customers delete" on public.customers;
create policy "customers read" on public.customers for select to authenticated
  using (public.is_approved());
create policy "customers insert" on public.customers for insert to authenticated
  with check (public.is_approved() and (owner_id = auth.uid() or public.is_owner()));
create policy "customers update" on public.customers for update to authenticated
  using (public.is_approved() and (owner_id = auth.uid() or public.is_owner()))
  with check (public.is_approved() and (owner_id = auth.uid() or public.is_owner()));
create policy "customers delete" on public.customers for delete to authenticated
  using (public.is_approved() and (owner_id = auth.uid() or public.is_owner()));

-- 메모: 승인된 팀원은 모두 읽고, 담당자·대표는 쓸 수 있어요
drop policy if exists "notes read"   on public.notes;
drop policy if exists "notes insert" on public.notes;
create policy "notes read" on public.notes for select to authenticated
  using (public.is_approved());
create policy "notes insert" on public.notes for insert to authenticated
  with check (public.is_approved() and author_id = auth.uid() and exists (
    select 1 from public.customers c where c.id = customer_id
      and (c.owner_id = auth.uid() or public.is_owner())));

grant select, insert, update, delete on public.customers to authenticated;
grant select, insert on public.notes to authenticated;
grant select, update on public.profiles to authenticated;

-- 5) 실시간 반영 (누가 저장하면 다른 사람 화면에도 바로 보이게) ------------
do $$ begin
  alter publication supabase_realtime add table public.customers;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.notes;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null; end $$;
