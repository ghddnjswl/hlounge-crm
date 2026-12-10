-- 팀원 누구나 다른 사람 고객에게 코멘트를 남길 수 있게 (한 번만 실행)
drop policy if exists "notes insert" on public.notes;
create policy "notes insert" on public.notes for insert to authenticated
  with check (public.is_approved() and author_id = auth.uid());
