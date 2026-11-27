# إصلاح إعداد Supabase وإنشاء أول حساب مدير

هذا الدليل مخصص للنسخة متعددة التطبيقات. تطبيق لوحة الإدارة هو مشروع Next.js مستقل داخل `apps/admin`، ولذلك يقرأ ملف البيئة من مجلد التطبيق الذي يحتوي `package.json`، وليس من `src`.

## 1) إنشاء ملف إعداد الإدارة

من PowerShell داخل مجلد المشروع الرئيسي شغّل:

```powershell
pnpm setup:admin-env
```

أو أنشئ الملف يدويًا بنسخ:

```powershell
Copy-Item apps/admin/.env.local.example apps/admin/.env.local
```

ثم ضع القيم الحقيقية:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_API_URL=http://localhost:8787
```

في المشاريع القديمة يمكن استخدام المفتاح العام القديم بدل سطر Publishable:

```dotenv
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

لا تضع `service_role` أو `sb_secret_...` في ملف الإدارة، ولا ترسلها في المتصفح. المفتاح العام `sb_publishable_...` هو الاختيار المفضل، و`anon` القديم مدعوم للتوافق.

**من أين تحصل على القيم؟**

Supabase Dashboard → مشروع BIGGEST → Project Settings → API. انسخ Project URL، ثم انسخ Publishable key من API Keys. إذا كان المشروع قديمًا ولم يظهر Publishable key، استخدم anon public key. لا تستخدم Secret key.

## 2) تطبيق تحديث قاعدة البيانات

تحتاج قاعدة البيانات إلى migrations من `0001` حتى `0014` بالترتيب. Migration رقم `0013` يضيف إنشاء أول Super Admin بشكل آمن، و`0014` يضيف فهرس تتبع الطلبات.

من جذر المشروع:

```powershell
pnpm exec supabase login
pnpm exec supabase link --project-ref YOUR_PROJECT_REF
pnpm exec supabase db push --dry-run --remote
pnpm db:push
```

يقوم `pnpm db:push` بمزامنة الملفات الأصلية من `packages/database/migrations` إلى مسار Supabase CLI القياسي `supabase/migrations`، ثم يشغّل `supabase db push --remote` صراحةً على المشروع المرتبط ويطلب تأكيدك. أضفنا Supabase CLI `3.4.0` كاعتماد محلي للمشروع لتجنب الاعتماد على تثبيت عام غير معروف. في CLI v3 أصبح `db push` يستهدف البيئة المحلية افتراضيًا؛ لذلك لا تحذف `--remote` من أمر النشر. لا تستخدم `--yes` أثناء التشغيل اليدوي؛ راجع التغييرات ووافق عليها بنفسك. استخدم مشروع Staging عند الاختبار أولًا، واحتفظ بنسخة احتياطية قبل أي ترحيل لقاعدة إنتاجية.

## 3) تفعيل البريد في Supabase Auth

من Supabase Dashboard:

- Authentication → Providers → Email: تأكد أن Email provider مفعّل.
- Authentication → Settings / Sign In: فعّل السماح بالتسجيل بالبريد الإلكتروني أثناء إنشاء الحساب الأول.
- لو كان Email confirmations مفعّلًا، افتح رسالة التأكيد واضغط الرابط من نفس المتصفح. يوجد زر لإعادة إرسال رسالة التأكيد في شاشة إنشاء الحساب عند الحاجة. سيعيدك إلى `/auth/callback`.
- Authentication → URL Configuration: أضف `http://localhost:3000/auth/callback` إلى Redirect URLs للتطوير، وأضف رابط النطاق الإنتاجي الصحيح قبل النشر.

لا أنصح بإيقاف تأكيد البريد في الإنتاج. يمكن تفعيله في بيئة التطوير فقط لتسريع أول اختبار. فعّل Email Signups فقط أثناء إعداد أول مدير ومن بيئة موثوقة، ثم عطّل التسجيل العام فور نجاح التهيئة؛ لا تترك نافذة التسجيل الأول مفتوحة على موقع عام.

## 4) إنشاء حساب السوبر أدمن

بعد تطبيق migrations وضبط ملف البيئة:

```powershell
pnpm dev:admin
```

افتح `http://localhost:3000`، ثم اختر «إنشاء حساب المدير الأول». أدخل الاسم والبريد وكلمة مرور لا تقل عن 10 أحرف.

- إذا كان تأكيد البريد متوقفًا في بيئة التطوير، ينشأ الحساب وملف `profiles` مباشرة.
- إذا كان تأكيد البريد مفعّلًا، افتح رسالة التأكيد. عند عودتك، تنفذ تهيئة أول مدير بعد نجاح التحقق.
- إذا سبق إنشاء حساب Auth ولم يُنشأ له صف `profiles`، لا تحاول التسجيل بالبريد نفسه مرة ثانية. سجّل الدخول بالحساب الموجود؛ ستظهر شاشة «استكمال إعداد حساب المدير» لتكوين ملف السوبر أدمن إذا لم يوجد مدير أول بعد.
- تهيئة أول Super Admin مسموحة مرة واحدة فقط. بعد ذلك لا يوجد تسجيل عام للمديرين؛ أنشئ الموظفين من شاشة الفروع والموظفين عبر دعوة الإدارة.

Migration `0013_first_admin_bootstrap.sql` لا يستخدم Service Role في المتصفح. الإجراء `bootstrap_first_admin` يتطلب جلسة Auth صحيحة، ويقفل عملية التهيئة بقفل قاعدة بيانات حتى لا يستطيع مستخدمان الفوز بالتهيئة الأولى في نفس الوقت.

## 5) تشغيل API والفرع والمتجر

- الإدارة تقرأ `apps/admin/.env.local`.
- المتجر يقرأ `apps/store/.env.local`؛ انسخ `apps/store/.env.local.example` واضبط API URL ورقم WhatsApp.
- الـ Worker يقرأ `apps/api/.dev.vars` محليًا. انقل `SUPABASE_SECRET_KEY` إلى Worker Secrets عند النشر. لا تضعه في أي ملف `NEXT_PUBLIC_*`. المفتاح السري الحديث `sb_secret_...` هو المفضل، ويظل الاسم القديم مدعومًا مؤقتًا للتوافق.
- اضبط `STORE_COMPANY_ID` على UUID الشركة المزروعة، واضبط `STORE_LOCATION_ID` على مخزون الموقع الذي اخترته في إعداد سياسة مخزون المتجر. الطلبات لن تُحجز دون موقع مخزون صحيح.

## 6) تشخيص الخطأ

| الرسالة | السبب المحتمل | الحل |
| --- | --- | --- |
| إعداد اتصال لوحة الإدارة | Next لم يجد URL أو المفتاح | راجع `apps/admin/.env.local` ثم أعد تشغيل `pnpm dev:admin` |
| Invalid API key | تم نسخ مفتاح خاطئ أو مقطوع | استخدم Publishable أو anon public الخاص بنفس المشروع |
| البريد مسجل بالفعل | يوجد مستخدم Auth سابق بنفس البريد | استخدم تسجيل الدخول بنفس الحساب؛ إذا لم يكن له صف `profiles` فسيحاول النظام تهيئة أول مدير بعد تسجيل الدخول |
| البريد لم تصل له رسالة التفعيل | قد يكون إعداد SMTP أو حد إرسال الرسائل هو السبب | افحص Spam، واستخدم إعادة الإرسال، وتأكد من إعداد SMTP في Supabase للإنتاج |
| Email not confirmed | تأكيد البريد لم يكتمل | افتح رسالة Supabase ثم عد إلى رابط callback |
| function bootstrap_first_admin does not exist | Migration 0013 لم تُطبق | نفّذ `pnpm db:sync` ثم `pnpm db:push` |
| RUN_DATABASE_MIGRATIONS_FIRST | قاعدة BIGGEST لم يتم تجهيزها | طبّق migrations من 0001 إلى 0014 بالترتيب |
| FIRST_ADMIN_ALREADY_EXISTS | يوجد Super Admin بالفعل | لا تستخدم التسجيل العام؛ ادخل بحساب الإدارة أو اطلب دعوة |
| الحساب غير مرتبط بملف موظف | Auth user موجود دون Profile | سجّل الدخول بالحساب الموجود؛ سيحاول النظام إنشاء ملف أول مدير إذا لم يكن هناك Super Admin، وإلا اطلب دعوة من الإدارة |
| Invalid API key | تم نسخ مفتاح غير مطابق للمشروع | انسخ Publishable key وProject URL من نفس مشروع Supabase، دون مسافات أو اقتباسات |
| Redirect URL not allowed | رابط callback غير مضاف لقائمة السماح | أضف `http://localhost:3000/auth/callback` إلى Redirect URLs |
| تعذر الاتصال بـ Supabase | مشكلة شبكة أو DNS | افتح رابط Project URL وتحقق من الإنترنت وDNS قبل إعادة التجربة |

بعد تعديل ملف البيئة، أوقف خادم Next.js وأعد تشغيله. متغيرات `NEXT_PUBLIC_*` تُضمّن في حزمة العميل أثناء البناء، لذلك تغييرها يتطلب إعادة تشغيل التطوير أو إعادة البناء في الإنتاج.
