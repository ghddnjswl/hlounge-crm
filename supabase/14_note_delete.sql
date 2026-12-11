-- 상담기록 삭제: 쓴 사람 본인 또는 대표만 (한 번만 실행)
drop policy if exists "notes delete" on public.notes;
create policy "notes delete" on public.notes for delete to authenticated
  using (public.is_approved() and (author_id = auth.uid() or public.is_owner()));
grant delete on public.notes to authenticated;
