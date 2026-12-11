-- 개인 '할일' 목록 (지금은 이능화 님 화면에서 사용) (한 번만 실행)
create table if not exists public.user_pins (
  user_id     uuid not null default auth.uid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, customer_id)
);
alter table public.user_pins enable row level security;
drop policy if exists "pins own" on public.user_pins;
create policy "pins own" on public.user_pins for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_approved());
grant select, insert, delete on public.user_pins to authenticated;
