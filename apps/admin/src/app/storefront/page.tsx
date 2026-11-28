'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Clock3, Eye, RefreshCw, Save, ShieldCheck, Store, UserPlus, X } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';

type SettingKey = 'brand'|'homepage'|'contact'|'policies'|'seo'|'size_guide'|'navigation'|'branches'|'catalog';
type Profile = { id: string; company_id: string; full_name: string; role: string };
type SettingRow = { id: string; setting_key: SettingKey; value: any; version: number; published: boolean; updated_at: string };
type GrantRow = { id: string; profile_id: string; setting_key: SettingKey; expires_at: string; revoked_at: string | null; profiles?: { full_name: string; role: string } };
const groups: Array<{ key: SettingKey; title: string; description: string; example: any }> = [
  { key: 'catalog', title: 'كتالوج وتصنيفات الملابس', description: 'إدارة تصنيفات المتجر وروابطها وصورها وترتيبها وظهورها العام. تحرير تفاصيل كل موديل يتم من وحدة المنتجات.', example: {} },
  { key: 'brand', title: 'هوية البراند', description: 'الاسم التجاري، الشعار، الوصف، العبارة التعريفية وبيانات البلد والعملة.', example: { name: 'BIGGEST', tagline: 'ملابس رجالي بمقاسات كبيرة', description: 'الوصف الرسمي للعلامة التجارية.', logoUrl: '/brand/logo-black.png', country: 'مصر', currency: 'EGP' } },
  { key: 'homepage', title: 'الصفحة الرئيسية', description: 'الشريط الإعلاني، عنوان وصورة الواجهة، عناوين الأقسام ورسائل الثقة.', example: { announcement: 'رسالة الشريط العلوي', heroEyebrow: 'BIG & TALL MENSWEAR', heroTitle: 'العنوان الرئيسي', heroDescription: 'وصف الواجهة', heroImageUrl: 'https://your-image-domain/hero.webp', featuredTitle: 'اختيارات BIGGEST', newArrivalsTitle: 'أحدث الموديلات', trustLine: 'رسالة موجزة عن المتجر', promiseOneTitle: 'تفاصيل التوصيل', promiseOneText: 'راجع سياسة الشحن المعتمدة قبل الطلب', promiseTwoTitle: 'دليل المقاسات', promiseTwoText: 'قارن قياسات القطعة قبل الاختيار', promiseThreeTitle: 'توفر واضح', promiseThreeText: 'تحقق من المقاس واللون قبل الطلب', featureTitle: 'المقاس المناسب جزء من الأناقة', featureDescription: 'اكتب وصفًا حقيقيًا لفلسفة البراند', newsletterTitle: 'ملابس رجالي بمقاسات كبيرة', newsletterDescription: 'تواصل مع فريق خدمة العملاء للاستفسار عن المقاس أو التوفر' } },
  { key: 'contact', title: 'التواصل والحسابات الرسمية', description: 'الهاتف، واتساب، البريد، فيسبوك، إنستجرام، تيك توك، يوتيوب والخرائط.', example: { phone: '+20...', whatsapp: '+20...', email: 'support@your-domain.com', facebookUrl: 'https://facebook.com/your-page', instagramUrl: 'https://instagram.com/your-page', tiktokUrl: '', youtubeUrl: '', mapsUrl: '' } },
  { key: 'policies', title: 'الشحن والاستبدال والاسترجاع', description: 'نصوص السياسات الفعلية التي تظهر للعملاء. لا تُنشر شروط غير معتمدة.', example: { shipping: 'سياسة الشحن المعتمدة', exchange: 'سياسة الاستبدال المعتمدة', returns: 'سياسة الاسترجاع المعتمدة', payment: 'طرق الدفع المعتمدة', lastUpdated: '2026-11-28' } },
  { key: 'seo', title: 'SEO وبيانات البحث', description: 'عنوان الموقع والوصف وصورة Open Graph وحساب X. تُستخدم أيضًا في خرائط الموقع وبيانات المشاركة.', example: { siteTitle: 'BIGGEST | ملابس رجالي مقاسات كبيرة', description: 'وصف حقيقي للمنتجات والخدمات التي يقدمها المتجر.', ogImageUrl: 'https://your-image-domain/og.webp', twitterHandle: '@biggest' } },
  { key: 'size_guide', title: 'دليل المقاسات الرجالي الكبيرة', description: 'المقاسات والقياسات بالسنتيمتر. أدخل القياسات التي تم أخذها من عينات الملابس الفعلية فقط.', example: { unit: 'cm', note: 'طريقة قياس القطعة', sizes: ['2XL','3XL','4XL','5XL','6XL','7XL','8XL'], rows: [{ size: '2XL', chest: '', waist: '', length: '', shoulder: '' }] } },
  { key: 'navigation', title: 'قائمة التنقل', description: 'الروابط الظاهرة في رأس المتجر. يجب أن يبدأ الرابط الداخلي بعلامة /.', example: { links: [{ label: 'الرئيسية', href: '/' }, { label: 'كل المنتجات', href: '/shop' }, { label: 'المجموعات', href: '/collections' }, { label: 'دليل المقاسات', href: '/size-guide' }], footerLinks: [{ label: 'كل المنتجات', href: '/shop', group: 'shop' }, { label: 'تواصل معنا', href: '/contact', group: 'service' }, { label: 'من نحن', href: '/about', group: 'brand' }] } },
  { key: 'branches', title: 'الفروع وعناوينها', description: 'أضف تفاصيل الفروع باستخدام كود الفرع الموجود في إدارة الفروع؛ لا تُعرض الفروع غير المفعّلة أو التي لم تضف تفاصيلها.', example: { showBranches: true, intro: 'زوروا أقرب فرع BIGGEST.', items: [{ code: 'CAI-01', visible: true, address: 'العنوان الفعلي للفرع', phone: '+20...', whatsappNumber: '+20...', mapsUrl: 'https://maps.google.com/...', openingHours: { saturday: '10:00-22:00' } }] } },
];
const defaultValue = (key: SettingKey) => groups.find(group => group.key === key)?.example ?? {};

export default function StorefrontSettingsPage() {
  const [db] = useState(() => getSupabase());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; full_name: string; role: string }>>([]);
  const [grants, setGrants] = useState<GrantRow[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryForm, setCategoryForm] = useState<any>({ id: '', name: '', slug: '', description: '', cover_image_url: '', storefront_visible: true, sort_order: '100', active: true });
  const [selected, setSelected] = useState<SettingKey>('brand');
  const [jsonText, setJsonText] = useState('');
  const [targetProfile, setTargetProfile] = useState('');
  const [grantKey, setGrantKey] = useState<SettingKey>('brand');
  const [grantHours, setGrantHours] = useState('2');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [canEdit, setCanEdit] = useState<Record<string, boolean>>({});

  const selectedGroup = useMemo(() => groups.find(group => group.key === selected)!, [selected]);
  const activeGrants = useMemo(() => grants.filter(grant => !grant.revoked_at && new Date(grant.expires_at).getTime() > Date.now()), [grants]);

  const load = useCallback(async () => {
    if (!db) { setError('إعداد Supabase غير مكتمل. راجع apps/admin/.env.local.'); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session?.user) { setError('سجّل الدخول من لوحة الإدارة أولًا.'); setLoading(false); return; }
      const userId = sessionData.session.user.id;
      const { data: me, error: meError } = await db.from('profiles').select('id,company_id,full_name,role').eq('id', userId).eq('active', true).maybeSingle();
      if (meError) throw meError;
      if (!me) throw new Error('لا يوجد ملف موظف نشط لهذا الحساب.');
      setProfile(me);
      const [{ data: settingRows, error: settingsError }, { data: grantRows, error: grantsError }, { data: employeeRows, error: employeesError }, { data: categoryRows, error: categoriesError }] = await Promise.all([
        db.from('storefront_settings').select('id,setting_key,value,version,published,updated_at').eq('company_id', me.company_id).order('setting_key'),
        db.from('storefront_edit_grants').select('id,profile_id,setting_key,expires_at,revoked_at,profiles:profiles!storefront_edit_grants_profile_id_fkey(full_name,role)').eq('company_id', me.company_id).order('created_at', { ascending: false }),
        db.from('profiles').select('id,full_name,role').eq('company_id', me.company_id).eq('active', true).order('full_name'),
        db.from('categories').select('id,name,slug,description,cover_image_url,storefront_visible,sort_order,active').eq('company_id', me.company_id).order('sort_order').order('name'),
      ]);
      if (settingsError) throw settingsError;
      if (grantsError) throw grantsError;
      if (employeesError) throw employeesError;
      if (categoriesError) throw categoriesError;
      setSettings(settingRows || []); setGrants((grantRows || []) as unknown as GrantRow[]); setEmployees(employeeRows || []); setCategories(categoryRows || []);
      const activeGrantRows = (grantRows || []).filter((grant: any) => grant.profile_id === userId && !grant.revoked_at && new Date(grant.expires_at).getTime() > Date.now());
      const permissions: Record<string, boolean> = {};
      for (const group of groups) permissions[group.key] = me.role === 'super_admin' || activeGrantRows.some((grant: any) => grant.setting_key === group.key);
      setCanEdit(permissions);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر تحميل إعدادات المتجر والصلاحيات.');
    } finally { setLoading(false); }
  }, [db]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const row = settings.find(item => item.setting_key === selected);
    const baseValue = defaultValue(selected);
    const value = row?.value && typeof row.value === 'object' && !Array.isArray(row.value) ? { ...baseValue, ...row.value } : baseValue;
    setJsonText(JSON.stringify(value, null, 2));
  }, [settings, selected]);

  async function saveSetting() {
    if (!db || !profile) return;
    setBusy(true); setError(''); setSuccess('');
    try {
      const value = JSON.parse(jsonText);
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('يجب أن تكون البيانات كائن JSON وليس نصًا أو قائمة.');
      const { error: saveError } = await db.from('storefront_settings').upsert({ company_id: profile.company_id, setting_key: selected, value, published: true, created_by: profile.id, updated_by: profile.id }, { onConflict: 'company_id,setting_key' });
      if (saveError) throw saveError;
      setSuccess('تم حفظ بيانات المتجر. ستظهر التغييرات بعد تحديث كاش المتجر خلال دقائق قليلة.');
      await load();
    } catch (reason) {
      setError(reason instanceof SyntaxError ? 'صيغة JSON غير صحيحة. راجع الفواصل وعلامات الاقتباس.' : reason instanceof Error ? reason.message : 'تعذر حفظ الإعدادات.');
    } finally { setBusy(false); }
  }

  async function saveCategory() {
    if (!profile || !canEdit.catalog) return;
    setBusy(true); setError(''); setSuccess('');
    try {
      const payload = {
        name: String(categoryForm.name || '').trim(),
        slug: String(categoryForm.slug || '').trim().toLowerCase(),
        description: String(categoryForm.description || ''),
        cover_image_url: String(categoryForm.cover_image_url || ''),
        storefront_visible: !!categoryForm.storefront_visible,
        sort_order: Math.max(0, Math.min(10000, Number(categoryForm.sort_order) || 100)),
        active: !!categoryForm.active,
      };
      if (payload.name.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) throw new Error('أدخل اسمًا صحيحًا ورابطًا إنجليزيًا مثل shirts أو polo-shirts.');
      if (payload.cover_image_url && !/^https:\/\//i.test(payload.cover_image_url)) throw new Error('رابط صورة التصنيف يجب أن يبدأ بـ HTTPS.');
      const { data: sessionData } = await db.auth.getSession();
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787'}/v1/admin/categories${categoryForm.id ? `/${categoryForm.id}` : ''}`, {
        method: categoryForm.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionData.session?.access_token || ''}` },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || result.error || 'تعذر حفظ التصنيف.');
      setSuccess(categoryForm.id ? 'تم تحديث التصنيف.' : 'تم إنشاء التصنيف.');
      setCategoryForm({ id: '', name: '', slug: '', description: '', cover_image_url: '', storefront_visible: true, sort_order: '100', active: true });
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تعذر حفظ التصنيف.'); }
    finally { setBusy(false); }
  }

  async function grantEdit() {
    if (!db || !profile || !targetProfile) return;
    setBusy(true); setError(''); setSuccess('');
    try {
      const hours = Math.max(1, Math.min(24, Number(grantHours) || 1));
      const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
      const { error: grantError } = await db.from('storefront_edit_grants').upsert({ company_id: profile.company_id, profile_id: targetProfile, setting_key: grantKey, granted_by: profile.id, expires_at: expiresAt, revoked_at: null }, { onConflict: 'company_id,profile_id,setting_key' });
      if (grantError) throw grantError;
      setSuccess('تم فتح صلاحية التعديل مؤقتًا للمجموعة المحددة.');
      setTargetProfile(''); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تعذر منح الصلاحية.'); }
    finally { setBusy(false); }
  }

  async function revokeGrant(id: string) {
    if (!db) return;
    setBusy(true); setError(''); setSuccess('');
    const { error: revokeError } = await db.from('storefront_edit_grants').update({ revoked_at: new Date().toISOString() }).eq('id', id);
    if (revokeError) setError(revokeError.message); else { setSuccess('تم إيقاف صلاحية التعديل.'); await load(); }
    setBusy(false);
  }

  const canManageGrants = profile?.role === 'super_admin' || (profile?.role === 'admin' && canEdit[grantKey]);
  const visibleEmployees = employees.filter(employee => employee.id !== profile?.id);
  if (loading) return <main className="admin-content"><div className="content-loading">جارٍ تحميل إعدادات المتجر والصلاحيات…</div></main>;

  return <main className="admin-content storefront-admin-page">
    <div className="page-intro"><div><span className="eyebrow">BIGGEST STOREFRONT CONTROL</span><h1>بيانات المتجر والبراند</h1><p>إدارة هوية BIGGEST ومحتوى المتجر والفروع وروابط التواصل وبيانات SEO وصلاحيات التحرير.</p></div><div className="intro-actions"><Link href="/" className="secondary-action"><ArrowRight size={15}/> لوحة الإدارة</Link><button className="secondary-action" onClick={() => void load()}><RefreshCw size={15}/> تحديث البيانات</button></div></div>
    {error && <div className="notice error">{error}</div>}{success && <div className="notice success"><Check size={15}/>{success}</div>}
    {!profile && <div className="data-panel"><div className="panel-heading"><b>يلزم تسجيل الدخول</b></div><div style={{padding:20}}><Link href="/" className="primary-action">العودة إلى تسجيل الدخول</Link></div></div>}
    {profile && <>
      <div className="storefront-control-grid">
        <aside className="data-panel storefront-groups"><div className="panel-heading"><div><b>مجموعات البيانات</b><small>الصلاحية حسب كل مجموعة</small></div></div>{groups.map(group=><button key={group.key} className={selected===group.key?'active':''} onClick={()=>setSelected(group.key)}><span>{group.title}</span>{canEdit[group.key] ? <Check size={15}/> : <ShieldCheck size={15}/>}</button>)}</aside>
        <section className="data-panel storefront-editor"><div className="panel-heading"><div><b>{selectedGroup.title}</b><small>{selectedGroup.description}</small></div><span className="soft-tag">{canEdit[selected] ? 'يمكنك التعديل' : 'تحتاج صلاحية لهذه المجموعة'}</span></div>{selected==='catalog' ? <div className="storefront-editor-body"><div className="storefront-json-help"><Eye size={16}/><span>هذه التصنيفات هي التي تظهر للمتسوقين. لا تظهر التصنيفات المخفية أو غير النشطة. أضف اسمًا واضحًا ورابطًا إنجليزيًا وصورة مملوكة للعلامة أو مرخصة لها.</span></div><div className="category-admin-form"><label>اسم التصنيف<input value={categoryForm.name} onChange={event=>setCategoryForm({...categoryForm,name:event.target.value})} placeholder="تيشيرتات رجالي بمقاسات كبيرة" disabled={!canEdit.catalog}/></label><label>الرابط المختصر<input dir="ltr" value={categoryForm.slug} onChange={event=>setCategoryForm({...categoryForm,slug:event.target.value})} placeholder="mens-big-tall-tshirts" disabled={!canEdit.catalog}/></label><label>صورة التصنيف HTTPS<input dir="ltr" value={categoryForm.cover_image_url} onChange={event=>setCategoryForm({...categoryForm,cover_image_url:event.target.value})} placeholder="https://..." disabled={!canEdit.catalog}/></label><label>ترتيب الظهور<input type="number" min="0" max="10000" value={categoryForm.sort_order} onChange={event=>setCategoryForm({...categoryForm,sort_order:event.target.value})} disabled={!canEdit.catalog}/></label><label className="category-wide">وصف التصنيف<textarea value={categoryForm.description} onChange={event=>setCategoryForm({...categoryForm,description:event.target.value})} disabled={!canEdit.catalog}/></label><label className="category-toggle"><input type="checkbox" checked={categoryForm.storefront_visible} onChange={event=>setCategoryForm({...categoryForm,storefront_visible:event.target.checked})} disabled={!canEdit.catalog}/> إظهار للمتسوقين</label><label className="category-toggle"><input type="checkbox" checked={categoryForm.active} onChange={event=>setCategoryForm({...categoryForm,active:event.target.checked})} disabled={!canEdit.catalog}/> التصنيف نشط</label><div className="category-actions"><button className="primary-action" onClick={saveCategory} disabled={busy||!canEdit.catalog}><Save size={15}/>{categoryForm.id?'حفظ تعديل التصنيف':'إضافة تصنيف'}</button>{categoryForm.id&&<button className="secondary-action" onClick={()=>setCategoryForm({id:'',name:'',slug:'',description:'',cover_image_url:'',storefront_visible:true,sort_order:'100',active:true})}>إلغاء التعديل</button>}</div></div><div className="storefront-category-list">{categories.map(category=><article key={category.id}><div><b>{category.name}</b><small dir="ltr">/{category.slug} · ترتيب {category.sort_order}</small><p>{category.description || 'بدون وصف'}</p></div><span className={`state ${category.active&&category.storefront_visible?'green':'grey'}`}>{!category.active?'غير نشط':category.storefront_visible?'ظاهر':'مخفي'}</span><button className="secondary-action" disabled={!canEdit.catalog} onClick={()=>setCategoryForm({...categoryForm,...category,sort_order:String(category.sort_order??100)})}>تعديل</button></article>)}{!categories.length&&<p className="form-hint">لا توجد تصنيفات حاليًا. أضف أول تصنيف رجالي كبير من النموذج.</p>}</div></div> : <div className="storefront-editor-body"><div className="storefront-json-help"><Eye size={16}/><span>يتم تخزين هذه البيانات في Supabase وتظهر في المتجر عبر API. لا تضع كلمات مرور أو مفاتيح سرية هنا. يجب أن تكون روابط الصور والحسابات العامة HTTPS.</span></div><SettingFields jsonText={jsonText} onChange={setJsonText} disabled={!canEdit[selected]}/><div className="storefront-editor-actions"><small>الإصدار الحالي: {settings.find(item=>item.setting_key===selected)?.version || 0}</small><button className="primary-action" onClick={saveSetting} disabled={busy||!canEdit[selected]}><Save size={16}/>{busy?'جارٍ الحفظ…':'حفظ بيانات المجموعة'}</button></div><details><summary>عرض قالب البيانات الكامل (JSON)</summary><pre dir="ltr">{JSON.stringify(selectedGroup.example,null,2)}</pre></details></div>}</section>
      </div>
      <section className="data-panel storefront-grant-panel"><div className="panel-heading"><div><b>صلاحيات تعديل بيانات المتجر</b><small>امنح صلاحية مؤقتة لمجموعة واحدة، بحد أقصى 24 ساعة.</small></div><span className="soft-tag">{activeGrants.length} صلاحية نشطة</span></div><div className="storefront-grant-form"><label>الموظف<select value={targetProfile} onChange={event=>setTargetProfile(event.target.value)}><option value="">اختر الموظف</option>{visibleEmployees.map(employee=><option key={employee.id} value={employee.id}>{employee.full_name} · {employee.role}</option>)}</select></label><label>مجموعة البيانات<select value={grantKey} onChange={event=>setGrantKey(event.target.value as SettingKey)}>{groups.map(group=><option key={group.key} value={group.key}>{group.title}</option>)}</select></label><label>المدة بالساعات<input type="number" min="1" max="24" value={grantHours} onChange={event=>setGrantHours(event.target.value)}/></label><button className="primary-action" onClick={grantEdit} disabled={busy||!targetProfile||!canManageGrants}><UserPlus size={15}/> فتح صلاحية التعديل</button></div>{!canManageGrants&&<p className="form-hint">السوبر أدمن يستطيع منح الصلاحيات. مدير النظام يمكنه منح صلاحية داخل المجموعة المسموح له بتعديلها فقط.</p>}<div className="storefront-grants-list">{grants.map(grant=><div key={grant.id}><span><b>{grant.profiles?.full_name || 'موظف'}</b><small>{groups.find(group=>group.key===grant.setting_key)?.title || grant.setting_key} · ينتهي {new Date(grant.expires_at).toLocaleString('ar-EG')}</small></span><span className={`state ${!grant.revoked_at&&new Date(grant.expires_at).getTime()>Date.now()?'green':'grey'}`}>{grant.revoked_at?'موقوف':new Date(grant.expires_at).getTime()>Date.now()?'نشط':'منتهي'}</span>{!grant.revoked_at&&new Date(grant.expires_at).getTime()>Date.now()&&(profile.role==='super_admin'||profile.role==='admin')&&<button onClick={()=>void revokeGrant(grant.id)} disabled={busy} aria-label="إيقاف الصلاحية"><X size={15}/></button>}</div>)}</div></section>
    </>}
    <footer className="page-footer"><span>BIGGEST · STOREFRONT CONTENT MANAGEMENT</span><span><Clock3 size={12}/> الصلاحيات تنتهي تلقائيًا في الموعد المحدد.</span></footer>
  </main>;
}


const fieldLabels: Record<string, string> = {
  name: 'اسم البراند', tagline: 'العبارة التعريفية', description: 'الوصف الرسمي', logoUrl: 'رابط الشعار', country: 'الدولة', currency: 'العملة',
  announcement: 'الشريط الإعلاني', heroEyebrow: 'عنوان صغير أعلى الواجهة', heroTitle: 'عنوان الواجهة الرئيسي', heroDescription: 'وصف الواجهة', heroImageUrl: 'رابط صورة الواجهة', featuredTitle: 'عنوان المنتجات المميزة', newArrivalsTitle: 'عنوان الجديد', trustLine: 'رسالة الثقة', promiseOneTitle: 'عنوان ميزة 1', promiseOneText: 'وصف ميزة 1', promiseTwoTitle: 'عنوان ميزة 2', promiseTwoText: 'وصف ميزة 2', promiseThreeTitle: 'عنوان ميزة 3', promiseThreeText: 'وصف ميزة 3', featureTitle: 'عنوان القسم التعريفي', featureDescription: 'وصف القسم التعريفي', newsletterTitle: 'عنوان الشريط الختامي', newsletterDescription: 'وصف الشريط الختامي',
  phone: 'رقم الهاتف', whatsapp: 'رقم واتساب الدولي', email: 'البريد الإلكتروني', facebookUrl: 'رابط Facebook', instagramUrl: 'رابط Instagram', tiktokUrl: 'رابط TikTok', youtubeUrl: 'رابط YouTube', mapsUrl: 'رابط خرائط Google',
  shipping: 'سياسة الشحن', exchange: 'سياسة الاستبدال', returns: 'سياسة الاسترجاع', payment: 'طرق الدفع', lastUpdated: 'تاريخ آخر تحديث',
  siteTitle: 'عنوان الموقع في Google', ogImageUrl: 'صورة المشاركة Open Graph', twitterHandle: 'حساب X', unit: 'وحدة القياس', note: 'ملاحظات دليل المقاسات',
  links: 'روابط القائمة الرئيسية JSON', footerLinks: 'روابط التذييل JSON', showBranches: 'إظهار الفروع', intro: 'مقدمة صفحة الفروع', items: 'بيانات الفروع JSON', sizes: 'المقاسات المعتمدة (افصل بينها بفاصلة)', rows: 'جدول قياسات الملابس JSON',
};
function SettingFields({ jsonText, onChange, disabled }: { jsonText: string; onChange: (value: string) => void; disabled: boolean }) {
  let value: Record<string, any> = {};
  let invalid = false;
  try { const parsed = JSON.parse(jsonText); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) invalid = true; else value = parsed; }
  catch { invalid = true; }
  const update = (key: string, next: unknown) => onChange(JSON.stringify({ ...value, [key]: next }, null, 2));
  const scalarEntries = Object.entries(value).filter(([, item]) => item === null || ['string','number','boolean'].includes(typeof item));
  const complexEntries = Object.entries(value).filter(([, item]) => item !== null && typeof item === 'object');
  return <div className="setting-fields">
    {invalid && <div className="notice error">صيغة JSON الحالية غير صحيحة. افتح المحرر المتقدم وأصلحها قبل الحفظ.</div>}
    {!invalid && <div className="setting-fields-grid">{scalarEntries.map(([key,item]) => <label key={key} className={['description','heroDescription','announcement','shipping','exchange','returns','payment','note','promiseOneText','promiseTwoText','promiseThreeText','featureDescription','newsletterDescription'].includes(key) ? 'setting-field-wide' : ''}>{fieldLabels[key] || key}{typeof item === 'boolean' ? <span className="setting-boolean"><input type="checkbox" checked={item} disabled={disabled} onChange={event=>update(key,event.target.checked)}/> تفعيل</span> : typeof item === 'number' ? <input type="number" value={item} disabled={disabled} onChange={event=>update(key,Number(event.target.value)||0)}/> : ['description','heroDescription','announcement','shipping','exchange','returns','payment','note','promiseOneText','promiseTwoText','promiseThreeText','featureDescription','newsletterDescription'].includes(key) ? <textarea value={String(item ?? '')} disabled={disabled} onChange={event=>update(key,event.target.value)}/> : <input dir={/(Url|Handle|email|phone|whatsapp|logo)/i.test(key) ? 'ltr' : 'auto'} value={String(item ?? '')} disabled={disabled} onChange={event=>update(key,event.target.value)}/>}</label>)}</div>}
    {complexEntries.map(([key,item]) => <details className="setting-complex-field" key={key}><summary>{fieldLabels[key] || key} · {Array.isArray(item) ? `${item.length} عنصر` : 'إعدادات متداخلة'}</summary>{key === 'sizes' && Array.isArray(item) && item.every(x=>typeof x==='string') ? <label>المقاسات مفصولة بفواصل<input value={item.join(', ')} disabled={disabled} onChange={event=>update(key,event.target.value.split(',').map(x=>x.trim()).filter(Boolean))}/></label> : <textarea dir="ltr" spellCheck={false} defaultValue={JSON.stringify(item,null,2)} disabled={disabled} onBlur={event=>{try { const parsed=JSON.parse(event.target.value); update(key,parsed); } catch { /* Invalid nested JSON stays visible for correction. */ }}} aria-label={fieldLabels[key] || key}/>}</details>)}
    <details className="setting-complex-field"><summary>المحرر المتقدم للبيانات كاملة (JSON)</summary><textarea dir="ltr" spellCheck={false} value={jsonText} disabled={disabled} onChange={event=>onChange(event.target.value)} aria-label="بيانات المتجر بصيغة JSON"/></details>
  </div>;
}
