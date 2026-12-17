-- 18. 직원(이능화)도 다른 사람에게 고객을 배정해서 새로 등록할 수 있게
drop policy if exists "customers insert" on public.customers;
create policy "customers insert" on public.customers for insert to authenticated
  with check (public.is_approved());
