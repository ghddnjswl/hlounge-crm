-- =====================================================================
-- 대표(홍원지) 계정을 '대표'로 지정 (사이트에서 회원가입한 뒤 한 번만 실행)
-- 아래 이메일을 대표님이 가입할 때 쓴 이메일로 바꾼 뒤 Run
-- =====================================================================
update public.profiles
set role = 'owner', approved = true, name = '홍원지'
where id = (select id from auth.users where email = '여기에_대표님_가입_이메일');

select name, role, approved from public.profiles;
