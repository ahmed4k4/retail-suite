-- BIGGEST — إصلاح خطأ تسجيل الدخول:  POST /auth/v1/token?grant_type=password  500 (Internal Server Error)
-- شغّله في Supabase → SQL Editor (آمن ويمكن تكراره). لا يحذف أي بيانات.
-- السبب الأشهر: مستخدمون أُنشئوا بـ SQL وأعمدة الـ token عندهم NULL، فيفشل GoTrue عند قراءة الصف ويرد 500.
-- لو استمر الخطأ بعد التشغيل: Dashboard → Logs → Auth، وانظر آخر سطر error (هو السبب الحقيقي).

-- 1) تشخيص (قبل الإصلاح)
select 'مستخدمون بأعمدة token فارغة' as check_name, count(*) as n from auth.users
 where confirmation_token is null or recovery_token is null or email_change_token_new is null or email_change is null
    or email_change_token_current is null or phone_change is null or phone_change_token is null or reauthentication_token is null
union all
select 'مستخدمون بدون هوية (identity)', count(*) from auth.users u where not exists (select 1 from auth.identities i where i.user_id = u.id)
union all
select 'Triggers مخصصة على auth.users (يجب أن تكون 0)', count(*) from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;

-- 2) إصلاح أعمدة token الفارغة
do $$
declare col text;
begin
  foreach col in array array['confirmation_token','recovery_token','email_change_token_new','email_change','email_change_token_current','phone_change','phone_change_token','reauthentication_token'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = col) then
      execute format('update auth.users set %1$I = '''' where %1$I is null', col);
    end if;
  end loop;
end $$;

-- 3) إنشاء هوية email لأي مستخدم ليس له هوية
insert into auth.identities(id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false), 'email', u.id::text, now(), now(), now()
from auth.users u
where u.email is not null and not exists (select 1 from auth.identities i where i.user_id = u.id);

-- 4) حسابات الديمو: تأكيد البريد + إعادة ضبط كلمة المرور إلى Demo#2026-biggest
update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()),
       encrypted_password = crypt('Demo#2026-biggest', gen_salt('bf')), aud = 'authenticated', role = 'authenticated'
 where email like 'demo.%@biggest.test';

-- 5) النتيجة: كل حساب ديمو + دوره في النظام (يجب ألا يكون عمود has_profile فارغًا)
select u.email, p.role, p.active, (p.id is not null) as has_profile
from auth.users u left join public.profiles p on p.id = u.id
where u.email like 'demo.%@biggest.test' order by u.email;
