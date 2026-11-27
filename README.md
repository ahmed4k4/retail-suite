# BIGGEST Retail Suite 2.1.0

نظام متكامل لإدارة نشاط الملابس متعدد الفروع، مع لوحة الإدارة والمتجر الإلكتروني ونقطة بيع محلية لكل فرع وخدمة نسخ احتياطي مستقلة. أعيد بناء المشروع من الصفر؛ ملفات الهوية فقط من النسخة القديمة موجودة في `assets/brand`.

## التطبيقات والحزم

- `apps/admin` — لوحة إدارة Next.js عربية RTL، دخول Supabase، إدارة المنتجات والمتغيرات والصور، التوريد والمخزون والتسويات والتحويلات والمبيعات والمرتجعات والطلبات والعملاء والفروع والموظفين والحصص والحضور والورديات والخزائن والمصروفات والتقارير والصلاحيات والتدقيق وإعدادات الأكواد.
- `apps/store` — واجهة بيع إلكتروني Fashion Editorial متجاوبة، تصنيفات ومنتجات ومقاسات وألوان وبحث وفرز ومفضلة وسلة وتجهيز طلب.
- `apps/api` — Cloudflare Worker + Hono لواجهات المتجر ومزامنة الفروع ورفع الصور وإدارة الفروع ودعوات الموظفين.
- `apps/branch-agent` — تطبيق Electron/Windows مع SQLite WAL، بحث SKU/باركود، بيع دون اتصال، وسائل دفع، عملاء، ورديات، حضور، مرتجعات، Outbox، مزامنة ونسخ محلي.
- `apps/server-agent` — خدمة Windows محلية للفحوصات، النسخ المشفر، التحقق من ملفات النسخ، الاحتفاظ الدوري وتصدير XLSX.
- `packages/database/migrations` — مخطط PostgreSQL وRLS ودوال الأعمال والإصدارات `0001` إلى `0012`.
- `packages/domain` — قواعد مشتركة للأكواد والمخزون والهاتف والصلاحيات والحضور والمزامنة.

## المتطلبات والتثبيت

- Node.js 22 LTS وCorepack وpnpm 10.
- قاعدة Supabase/PostgreSQL، Cloudflare Workers وR2 للصور، وجهاز Windows 10/11 لكل نقطة بيع.
- انسخ `.env.example` إلى `.env` واضبط إعدادات البرامج المحلية. انسخ `apps/api/.dev.vars.example` إلى `apps/api/.dev.vars` وضع أسرار الـ Worker هناك. لا ترفع أي أسرار إلى Git ولا تضع `SUPABASE_SERVICE_ROLE_KEY` في المتصفح.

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

1. أنشئ مشروع Supabase ثم نفّذ `supabase link --project-ref YOUR_REF`.
2. راجع كل الملفات في `packages/database/migrations` ثم طبّقها على بيئة اختبار أولًا باستخدام `pnpm db:push`.
3. أنشئ حساب المالك من Supabase Auth ثم أنشئ صف `profiles` المطابق لدوره `super_admin` باستخدام UUID حساب Auth. راجع `docs/DEPLOYMENT.md`.
4. أنشئ R2 bucket باسم `biggest-product-media`، واربطه باسم `PRODUCT_MEDIA` كما في `apps/api/wrangler.toml`. أضف دومين صور عام موثوق واضبط `R2_PUBLIC_URL` في أسرار الـ Worker وملف `.dev.vars`.
5. أنشئ فروعًا ومواقعها وخزائنها، ثم سجّل أجهزة الفروع ورموزها وتخصيصات البيع دون اتصال قبل تشغيل المزامنة.

## المهارات المطلوبة

يوجد المثبت في `scripts/install-skills.mjs` وإرشادات في `.agents/skills/README.md`. يلزم تشغيله من جهاز يملك اتصالًا بمصادر GitHub. لم تُضمّن نسخ خارجية غير متحقق منها ضمن هذا الأرشيف. أداة Headroom منفصلة عن صيغة مهارات SKILL.md؛ راجع تعليمات المشروع قبل إضافتها إلى بيئة الوكيل.

## حدود الإصدار الحالي

هذه نسخة تطوير متقدمة وليست إصدار ERP معتمدًا للإنتاج. تم تنفيذ واجهات ووظائف أساسية كثيرة، لكن يلزم إعداد الأسرار والبنية السحابية وتشغيل جميع migrations واختبارات تكامل على staging. المزامنة تغطي تدفقات البداية (البيع والعميل والمرتجع والحضور والورديات) ولا تغطي بعد كل أنواع الحركات والإعدادات. برنامج الفرع يحتاج تسجيل الأجهزة وتخصيص الحصص، واختبار تعارض أجهزة متعددة، وبناء مثبت Windows وتكامل طابعة حرارية حقيقي. خادم النسخ يأخذ نسخ PostgreSQL محليًا مهيأً ولا ينفذ بعد مزامنة سحابية كاملة إلى نسخة محلية. المتجر يحتاج ربط الدومين والدفع والتوصيل ومراقبة الطلبات، وميزات ETA وMeta وWhatsApp الرسمية تحتاج مزودًا ومفاتيح واعتمادًا. راجع `docs/IMPLEMENTATION-STATUS.md` و`docs/GO-LIVE-CHECKLIST.md` قبل بيانات الإنتاج.
