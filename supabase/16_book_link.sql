-- 고객 전용 방문예약 링크 (한 번만 실행)
-- 고객마다 추측할 수 없는 예약 코드가 하나씩 생겨요. 기존 고객에도 자동으로 채워집니다.
alter table public.customers
  add column if not exists book_token text not null default substr(replace(gen_random_uuid()::text,'-',''),1,16);
create unique index if not exists customers_book_token_idx on public.customers(book_token);
alter table public.customers add column if not exists booked_by_link_at timestamptz;
