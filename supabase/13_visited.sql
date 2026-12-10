-- 방문 여부 (한 번만 실행)
alter table public.customers add column if not exists visited_at timestamptz;
-- 예전에 '방문 완료'를 눌렀던 고객은 자동으로 방문함 처리
update public.customers c set visited_at = v.t
  from (select customer_id, max(created_at) t from public.notes where kind = 'visit' group by customer_id) v
 where v.customer_id = c.id and c.visited_at is null;
