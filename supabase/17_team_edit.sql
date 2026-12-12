-- 대표·직원 모두 모든 고객 정보를 수정할 수 있게 (한 번만 실행)
-- 삭제는 지금처럼 담당자 본인 또는 대표만
drop policy if exists "customers update" on public.customers;
create policy "customers update" on public.customers for update to authenticated
  using (public.is_approved())
  with check (public.is_approved());
