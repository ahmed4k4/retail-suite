# BIGGEST Retail Suite 2.4.1

نظام متكامل لإدارة نشاط الملابس متعدد الفروع، مع لوحة الإدارة والمتجر الإلكتروني ونقطة بيع محلية لكل فرع وخدمة نسخ احتياطي مستقلة. أعيد بناء المشروع من الصفر؛ ملفات الهوية فقط من النسخة القديمة موجودة في `assets/brand`.

## التطبيقات والحزم

- `apps/admin` — لوحة إدارة Next.js عربية RTL، دخول Supabase، إدارة المنتجات والمتغيرات والصور، التوريد والمخزون والتسويات والتحويلات والمبيعات والمرتجعات والطلبات والعملاء والفروع والموظفين والحصص والحضور والورديات والخزائن والمصروفات والتقارير والصلاحيات والتدقيق وإعدادات الأكواد.
- `apps/store` — واجهة بيع إلكتروني Fashion Editorial متجاوبة، تصنيفات ومنتجات ومقاسات وألوان وبحث وفرز ومفضلة وسلة وتجهيز طلب.
- `apps/api` — Cloudflare Worker + Hono لواجهات المتجر ومزامنة الفروع ورفع الصور وإدارة الفروع وإنشاء حسابات الموظفين دون بريد.
- `apps/branch-agent` — تطبيق Electron/Windows مع SQLite WAL، بحث SKU/باركود، بيع دون اتصال، وسائل دفع، عملاء، ورديات، حضور، مرتجعات، Outbox، مزامنة ونسخ محلي.
- `apps/server-agent` — خدمة Windows محلية للفحوصات، النسخ المشفر، التحقق من ملفات النسخ، الاحتفاظ الدوري وتصدير XLSX.
- `supabase/migrations` — المصدر الوحيد المعتمد لمخطط PostgreSQL وRLS ودوال الأعمال (Migration `0001`–`0020`).
- `packages/domain` — قواعد مشتركة للأكواد والمخزون والهاتف والصلاحيات والحضور والمزامنة.

## المتطلبات والتثبيت

- Node.js 22 LTS وCorepack وpnpm 10.
- قاعدة Supabase/PostgreSQL، Cloudflare Workers وR2 للصور، وجهاز Windows 10/11 لكل نقطة بيع.
- أنشئ `apps/admin/.env.local` و`apps/store/.env.local` من ملفات `.env.local.example` الموجودة داخل التطبيقين. انسخ `apps/api/.dev.vars.example` إلى `apps/api/.dev.vars` وضع أسرار الـ Worker هناك. ضع `SUPABASE_SECRET_KEY` في أسرار الـ Worker فقط، ولا تضعه في أي تطبيق متصفح. المفتاح القديم `SUPABASE_SERVICE_ROLE_KEY` مدعوم مؤقتًا للتوافق مع المشاريع القديمة.

```powershell
corepack enable
corepack prepare pnpm@10.20.0 --activate
pnpm install
```

لتشغيل كل تطبيق في نافذة Terminal منفصلة:

```powershell
pnpm dev:admin   # http://localhost:3000
pnpm dev:store   # http://localhost:3001
pnpm dev:api     # http://localhost:8787
pnpm dev:branch  # Electron + local API
pnpm dev:server  # Local backup service
```

## تهيئة قاعدة البيانات والتخزين

1. بعد `pnpm install`، سجّل الدخول واربط المشروع باستخدام `pnpm exec supabase login` ثم `pnpm exec supabase link --project-ref YOUR_REF`.
2. راجع ملفات `supabase/migrations` ثم افحص خطة الترحيل على مشروع Staging باستخدام `pnpm exec supabase db push --dry-run --remote`. بعد مراجعتها شغّل `pnpm db:push`؛ هذا الأمر يطبق مجموعة الترحيلات الوحيدة مباشرة على مشروع Supabase المرتبط ويستخدم `--remote` صراحةً. Migration 0015 تمنح `authenticated` صلاحية القراءة على الجداول المحمية بـRLS؛ Migration 0016 تغلق تهيئة المدير الأولى من المتصفح، و0017–0019 تضبط متجر الرجال بمقاسات كبيرة وصلاحيات تحرير الكتالوج وتواريخ تعديل المحتوى، و0020 تمنع نشر نصوص السياسات الإرشادية قبل اعتمادها. لا تعطل RLS.
3. أنشئ أول مستخدم Auth من Supabase Authentication → Users → Add user مع تفعيل Auto Confirm User (دون إرسال بريد)، ثم نفّذ `docs/CREATE-FIRST-SUPER-ADMIN.sql` في SQL Editor لإنشاء ملف `profiles` بدور `super_admin`.
4. أنشئ R2 bucket باسم `biggest-product-media`، واربطه باسم `PRODUCT_MEDIA` كما في `apps/api/wrangler.toml`. أضف دومين صور عام موثوق واضبط `R2_PUBLIC_URL` في أسرار الـ Worker وملف `.dev.vars`.
5. أنشئ فروعًا ومواقعها وخزائنها، ثم سجّل أجهزة الفروع ورموزها وتخصيصات البيع دون اتصال قبل تشغيل المزامنة.

## المهارات المطلوبة

يوجد المثبت في `scripts/install-skills.mjs` وإرشادات في `.agents/skills/README.md`. يلزم تشغيله من جهاز يملك اتصالًا بمصادر GitHub. لم تُضمّن نسخ خارجية غير متحقق منها ضمن هذا الأرشيف. أداة Headroom منفصلة عن صيغة مهارات SKILL.md؛ راجع تعليمات المشروع قبل إضافتها إلى بيئة الوكيل.

## حدود الإصدار الحالي

هذه نسخة تطوير متقدمة وليست إصدار ERP معتمدًا للإنتاج. تم تنفيذ واجهات ووظائف أساسية كثيرة، لكن يلزم إعداد الأسرار والبنية السحابية وتشغيل جميع migrations واختبارات تكامل على staging. المزامنة تغطي تدفقات البداية (البيع والعميل والمرتجع والحضور والورديات) ولا تغطي بعد كل أنواع الحركات والإعدادات. برنامج الفرع يحتاج تسجيل الأجهزة وتخصيص الحصص، واختبار تعارض أجهزة متعددة، وبناء مثبت Windows وتكامل طابعة حرارية حقيقي. خادم النسخ يأخذ نسخ PostgreSQL محليًا مهيأً ولا ينفذ بعد مزامنة سحابية كاملة إلى نسخة محلية. المتجر يحتاج ربط الدومين والدفع والتوصيل ومراقبة الطلبات، وميزات ETA وMeta وWhatsApp الرسمية تحتاج مزودًا ومفاتيح واعتمادًا. راجع `docs/IMPLEMENTATION-STATUS.md` و`docs/GO-LIVE-CHECKLIST.md` قبل بيانات الإنتاج.

## إصلاح إعداد Supabase وإنشاء حساب الإدارة

راجع `docs/ADMIN-SUPABASE-SETUP.md`. يمكنك إنشاء ملف إعداد الإدارة تفاعليًا باستخدام `pnpm setup:admin-env` من PowerShell، أو نسخه يدويًا كما هو موضح في الدليل. ملف البيئة الخاص بلوحة الإدارة هو `apps/admin/.env.local` وليس `.env` في جذر المشروع؛ المتجر يستخدم `apps/store/.env.local`. يدعم Admin مفتاح Supabase الجديد `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` والاسم القديم `NEXT_PUBLIC_SUPABASE_ANON_KEY`. ويستخدم Worker المفتاح السري الجديد `SUPABASE_SECRET_KEY` مع دعم `SUPABASE_SERVICE_ROLE_KEY` للمشاريع القديمة فقط. تم إغلاق التسجيل الذاتي. يُنشأ أول Super Admin يدويًا عبر Auth Users + SQL موضح في `docs/CREATE-FIRST-SUPER-ADMIN.sql`. بعد ذلك ينشئ السوبر أدمن ومدير النظام حسابات الموظفين من لوحة الإدارة باستخدام Worker و`auth.admin.createUser` مع `email_confirm: true` دون إرسال بريد. Migration 0016 تلغي صلاحية استدعاء مسار التهيئة القديم من المتصفح.

## صفحات المتجر

الرئيسية، كل المنتجات، وصل حديثًا، فهرس المجموعات وصفحاتها، البحث والفلترة، تفاصيل المنتج، المفضلة، الحقيبة، إتمام الطلب، متابعة الطلب، من نحن، تواصل معنا، الشحن والاستبدال، ودليل المقاسات. 

## قواعد كتالوج BIGGEST

- المتجر مخصص لملابس الرجال بمقاسات كبيرة فقط (`audience=men`, `fit_segment=big_tall`). يفرض ذلك Trigger في قاعدة البيانات، ويمنع API عرض غير ذلك.
- لا يُنشَر أي موديل تلقائيًا. يجب مراجعة الاسم والتصنيف والصور والمتغيرات والسعر وبيانات SEO والمخزون ثم تفعيل `published`. Migration `0018` تجعل الموديلات الموجودة مسودات للمراجعة لمرة واحدة.
- بيانات الموقع والفروع والعناوين وأرقام الهاتف وواتساب وروابط فيسبوك وإنستجرام وتيك توك ويوتيوب والسياسات والتنقل والفوتر ودليل المقاسات قابلة للتحرير حسب مجموعات الصلاحيات من صفحة `بيانات المتجر والبراند`.
- لا يحتوي المتجر على كتالوج أو مخزون تجريبي ثابت. كتالوج المنتجات والصور والأسعار والتوفر تُقرأ من Supabase وR2 عبر API. يلزم إدخال منتجات BIGGEST الحقيقية ورفع صورها الأصلية أو المرخصة. لا يتم نسخ صور أو أسعار أو أوصاف من متاجر منافسة.
- في الإنتاج، `NEXT_PUBLIC_STORE_URL` إلزامي ويجب أن يكون HTTPS؛ يمنع التطبيق بناء canonical أو sitemap على localhost.
- راجع `docs/STOREFRONT-CONTENT-MANAGEMENT.md` قبل إدخال محتوى المتجر ونشر أول موديل.


## إصلاحات Windows ومسارات التطوير

تم فصل Metadata الخاصة بمسار `/account` إلى Server Layout، وأصبحت الصفحة نفسها Client Component. تستورد لوحة الإدارة جميع الوحدات التشغيلية من `apps/admin/src/components/dashboard-panels.tsx`. يعالج Server Agent غياب `pg_dump` برسالة واضحة ويبحث في `PATH` ومسارات PostgreSQL القياسية في Windows، ويمكن تثبيت مساره عبر `PG_DUMP_PATH`. لإصلاح Electron وبناء نقطة البيع وتشغيل اختبار النسخ الاحتياطي اتبع الأوامر خطوة بخطوة في `docs/WINDOWS-DEVELOPMENT-TROUBLESHOOTING.md`.
