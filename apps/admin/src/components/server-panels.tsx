'use client';

import { useEffect, useState } from 'react';
import { Copy, Plus, Users } from 'lucide-react';
import ServerTable, { Col, FilterDef } from './data-table';
import { Field, Modal, Panel } from './dashboard-panels';
import { normalizeEgypt } from '@/lib/phone';

const money = (minor: unknown) => new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(Number(minor || 0) / 100);
const when = (v: unknown) => v ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(String(v))) : '—';
const dash = (v: unknown) => v == null || v === '' ? '—' : String(v);
const ADMIN_ROLES = ['super_admin', 'admin', 'accountant'];

/* ------------------------------------------------------------------ Sales */
export function SalesPanel({ db, companyId, role }: { db: any; companyId: string; role: string }) {
  const [branches, setBranches] = useState<{ value: string; label: string }[]>([]);
  const [open, setOpen] = useState<any>(null);
  useEffect(() => { db.from('branches').select('id,name').eq('company_id', companyId).order('name').then((r: any) => setBranches((r.data || []).map((b: any) => ({ value: b.id, label: b.name })))); }, [db, companyId]);
  const filters: FilterDef[] = [
    { key: 'branch', label: 'الفرع', kind: 'select', column: 'branch_id', options: branches },
    { key: 'status', label: 'الحالة', kind: 'select', column: 'status', options: [{ value: 'posted', label: 'مرحّلة' }, { value: 'void', label: 'ملغاة' }] },
    { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'occurred_at' },
    { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'occurred_at' },
  ];
  const columns: Col[] = [
    { key: 'no', header: 'رقم الفاتورة', sort: 'invoice_no', render: (r) => <b className="code-text">{r.invoice_no}</b>, exportValue: (r) => r.invoice_no },
    { key: 'branch', header: 'الفرع', render: (r) => dash(r.branches?.name), exportValue: (r) => r.branches?.name },
    { key: 'cust', header: 'العميل', render: (r) => dash(r.customers?.name), exportValue: (r) => r.customers?.name },
    { key: 'qty', header: 'القطع', render: (r) => (r.sale_lines || []).reduce((n: number, l: any) => n + Number(l.quantity || 0), 0), exportValue: (r) => (r.sale_lines || []).reduce((n: number, l: any) => n + Number(l.quantity || 0), 0) },
    { key: 'total', header: 'الإجمالي', sort: 'total_minor', render: (r) => <b>{money(r.total_minor)}</b>, exportValue: (r) => Number(r.total_minor) / 100 },
    { key: 'paid', header: 'المدفوع', sort: 'paid_minor', render: (r) => money(r.paid_minor), exportValue: (r) => Number(r.paid_minor) / 100 },
    { key: 'status', header: 'الحالة', sort: 'status', render: (r) => <span className={`state ${r.status === 'posted' ? 'green' : 'grey'}`}>{r.status === 'posted' ? 'مرحّلة' : r.status}</span>, exportValue: (r) => r.status },
    { key: 'date', header: 'التاريخ', sort: 'occurred_at', render: (r) => when(r.occurred_at), exportValue: (r) => r.occurred_at },
  ];
  return (
    <>
      <Panel title="فواتير المبيعات" sub="الفواتير المرحّلة من نقاط البيع (دون فواتير التدريب). الفاتورة المرحّلة لا تُعدَّل؛ التصحيح يتم عبر المرتجعات.">
        <ServerTable db={db} table="sales" select="id,invoice_no,total_minor,paid_minor,discount_minor,status,occurred_at,branches(name),customers(name,phone_last4),sale_lines(quantity,unit_price_minor,discount_minor,variants(sku,size,color_name,models(name)))"
          base={[['company_id', 'eq', companyId], ['training', 'eq', false]]} columns={columns} filters={filters} searchColumns={['invoice_no']} searchPlaceholder="رقم الفاتورة…"
          defaultSort={{ column: 'occurred_at', asc: false }} onRowClick={setOpen} exportName="sales" canExport={ADMIN_ROLES.includes(role)} emptyTitle="لا توجد فواتير" emptyHint="ستظهر الفواتير هنا بعد مزامنة نقاط البيع." />
      </Panel>
      {open && (
        <Modal title={`فاتورة ${open.invoice_no}`} onClose={() => setOpen(null)}>
          <dl className="kv"><dt>الفرع</dt><dd>{dash(open.branches?.name)}</dd><dt>العميل</dt><dd>{dash(open.customers?.name)}</dd><dt>التاريخ</dt><dd>{when(open.occurred_at)}</dd><dt>الخصم</dt><dd>{money(open.discount_minor)}</dd><dt>الإجمالي</dt><dd><b>{money(open.total_minor)}</b></dd><dt>المدفوع</dt><dd>{money(open.paid_minor)}</dd></dl>
          <div className="table-scroll srv-table"><table className="pro-table"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th></tr></thead><tbody>
            {(open.sale_lines || []).map((l: any, i: number) => <tr key={i}><td data-label="الصنف">{l.variants?.models?.name} <span className="code-text">{l.variants?.sku}</span><br /><small>{l.variants?.color_name} · {l.variants?.size}</small></td><td data-label="الكمية">{l.quantity}</td><td data-label="السعر">{money(l.unit_price_minor)}</td></tr>)}
          </tbody></table></div>
        </Modal>
      )}
    </>
  );
}

/* -------------------------------------------------------------- Customers */
function Duplicates({ db, onClose, onMerged }: { db: any; onClose: () => void; onMerged: () => void }) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keep, setKeep] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setLoading(true); setError('');
    const { data, error: e } = await db.rpc('find_duplicate_customers');
    if (e) setError(e.message); else setRows(data || []);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const groups: Record<string, any[]> = rows.reduce((acc: Record<string, any[]>, r: any) => { (acc[r.group_key] ||= []).push(r); return acc; }, {} as Record<string, any[]>);

  async function merge(groupKey: string) {
    const list = groups[groupKey]; const survivor = keep[groupKey];
    if (!survivor) { setError('اختر السجل الذي سيبقى أولًا.'); return; }
    if (reason.trim().length < 5) { setError('اكتب سبب الدمج (٥ أحرف على الأقل).'); return; }
    if (!window.confirm('سيُدمج التكرار في السجل المختار. الفواتير المرحّلة تبقى كما هي (لا تُعدَّل)، والطلبات تُنقل. متابعة؟')) return;
    setBusy(true); setError('');
    for (const r of list.filter((x: any) => x.customer_id !== survivor)) {
      const { error: e } = await db.rpc('merge_customers', { p_keep: survivor, p_drop: r.customer_id, p_reason: reason.trim() });
      if (e) { setError(e.message); setBusy(false); return; }
    }
    setBusy(false); onMerged(); await load();
  }

  return (
    <Modal title="كشف العملاء المكررين" onClose={onClose}>
      <p className="form-hint">يُعدّ العميلان مكررين إذا تطابق آخر ١٠ أرقام من الهاتف، أو تطابق الاسم مع آخر ٤ أرقام. الدمج لا يحذف شيئًا ويُسجَّل في سجل النشاط.</p>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="loading-line"><span />جارٍ الفحص…</div> : Object.keys(groups).length === 0 ? <div className="empty-row"><b>لا توجد تكرارات</b><small>قاعدة العملاء نظيفة.</small></div> : (
        <>
          <label className="form-field"><span>سبب الدمج</span><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثال: نفس العميل سجّل برقمين" /></label>
          {Object.entries(groups).map(([k, list]) => (
            <div key={k} className="dup-group">
              {list.map((r: any) => (
                <label key={r.customer_id} className={`dup-row ${keep[k] === r.customer_id ? 'chosen' : ''}`}>
                  <input type="radio" name={k} checked={keep[k] === r.customer_id} onChange={() => setKeep((p) => ({ ...p, [k]: r.customer_id }))} />
                  <span><b>{r.name}</b> <span dir="ltr" className="code-text">{r.phone_normalized}</span><small>{dash(r.governorate)} · {Number(r.online_orders)} طلب · {Number(r.sales)} فاتورة · {when(r.created_at)}</small></span>
                </label>
              ))}
              <button type="button" className="table-action" disabled={busy || !keep[k]} onClick={() => merge(k)}><Copy size={13} /> دمج في السجل المختار</button>
            </div>
          ))}
        </>
      )}
    </Modal>
  );
}

export function CustomersPanel({ db, companyId, role }: { db: any; companyId: string; role: string }) {
  const [refresh, setRefresh] = useState(0);
  const [create, setCreate] = useState(false);
  const [dups, setDups] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', governorate: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canManage = ['super_admin', 'admin'].includes(role);

  async function save() {
    const phone = normalizeEgypt(form.phone);
    if (phone.length < 12 || form.name.trim().length < 2) { setError('تحقق من الاسم ورقم الهاتف (١٠ أرقام على الأقل بعد الصفر).'); return; }
    setBusy(true); setError('');
    const exists = await db.from('customers').select('id,name').eq('company_id', companyId).eq('phone_normalized', phone).maybeSingle();
    if (exists.data) { setError(`هذا الرقم مسجل بالفعل باسم «${exists.data.name}».`); setBusy(false); return; }
    const { error: e } = await db.from('customers').insert({ company_id: companyId, name: form.name.trim(), phone_normalized: phone, phone_last4: phone.slice(-4), governorate: form.governorate.trim() || null, source: 'admin' });
    setBusy(false);
    if (e) { setError(e.message); return; }
    setCreate(false); setForm({ name: '', phone: '', governorate: '' }); setRefresh((n) => n + 1);
  }

  const columns: Col[] = [
    { key: 'name', header: 'الاسم', sort: 'name', render: (r) => <b>{r.name}</b>, exportValue: (r) => r.name },
    { key: 'phone', header: 'الهاتف', render: (r) => <span dir="ltr" className="code-text">{r.phone_normalized}</span>, exportValue: (r) => r.phone_normalized },
    { key: 'gov', header: 'المحافظة', sort: 'governorate', render: (r) => dash(r.governorate), exportValue: (r) => r.governorate },
    { key: 'src', header: 'المصدر', sort: 'source', render: (r) => dash(r.source), exportValue: (r) => r.source },
    { key: 'created', header: 'تاريخ التسجيل', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
  ];
  const filters: FilterDef[] = [
    { key: 'gov', label: 'المحافظة', kind: 'text', column: 'governorate' },
    { key: 'src', label: 'المصدر', kind: 'select', column: 'source', options: [{ value: 'admin', label: 'لوحة الإدارة' }, { value: 'store', label: 'المتجر' }, { value: 'pos', label: 'نقطة البيع' }] },
    { key: 'from', label: 'سُجّل من', kind: 'date_from', column: 'created_at' },
    { key: 'to', label: 'سُجّل حتى', kind: 'date_to', column: 'created_at' },
  ];
  return (
    <>
      <Panel title="ملفات العملاء" sub="رقم الهاتف المطبَّع هو هوية العميل، لذلك لا يتكرر. استخدم كشف التكرار لاكتشاف نفس العميل بأرقام مختلفة.">
        <ServerTable db={db} table="customers" select="id,name,phone_normalized,phone_last4,governorate,source,created_at"
          base={[['company_id', 'eq', companyId], ['merged_into', 'is', null]]} columns={columns} filters={filters} searchColumns={['name', 'phone_normalized']} searchPlaceholder="اسم أو رقم هاتف…"
          defaultSort={{ column: 'created_at', asc: false }} refreshKey={refresh} exportName="customers" canExport={ADMIN_ROLES.includes(role)} emptyTitle="لا يوجد عملاء" emptyHint="أضف أول عميل أو انتظر أول طلب من المتجر."
          toolbar={<>{canManage && <button type="button" className="secondary-action" onClick={() => setDups(true)}><Copy size={14} /> كشف التكرار</button>}<button type="button" className="primary-action compact" onClick={() => setCreate(true)}><Plus size={15} /> عميل جديد</button></>} />
      </Panel>
      {create && (
        <Modal title="إضافة عميل" onClose={() => setCreate(false)}>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <div className="form-grid">
            <Field label="اسم العميل"><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
            <Field label="رقم الهاتف"><input inputMode="tel" dir="ltr" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="01012345678" /></Field>
            <Field label="المحافظة"><input value={form.governorate} onChange={(e) => setForm((f) => ({ ...f, governorate: e.target.value }))} /></Field>
          </div>
          <button type="button" className="primary-action" disabled={busy} onClick={save}>حفظ العميل <Users size={16} /></button>
        </Modal>
      )}
      {dups && <Duplicates db={db} onClose={() => setDups(false)} onMerged={() => setRefresh((n) => n + 1)} />}
    </>
  );
}

/* ------------------------------------------------------------------ Audit */
export function AuditPanel({ db, companyId, role }: { db: any; companyId: string; role: string }) {
  const [open, setOpen] = useState<any>(null);
  const filters: FilterDef[] = [
    { key: 'action', label: 'العملية', kind: 'text', column: 'action' },
    { key: 'entity', label: 'الكيان', kind: 'text', column: 'entity' },
    { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'created_at' },
    { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'created_at' },
  ];
  const columns: Col[] = [
    { key: 'action', header: 'العملية', sort: 'action', render: (r) => <span className="code-text">{r.action}</span>, exportValue: (r) => r.action },
    { key: 'entity', header: 'الكيان', sort: 'entity', render: (r) => r.entity, exportValue: (r) => r.entity },
    { key: 'id', header: 'المعرّف', render: (r) => <span className="code-text" dir="ltr">{dash(r.entity_id).slice(0, 18)}</span>, exportValue: (r) => r.entity_id },
    { key: 'user', header: 'المستخدم', render: (r) => dash(r.profiles?.full_name), exportValue: (r) => r.profiles?.full_name },
    { key: 'change', header: 'التغيير', render: (r) => (r.before_data || r.after_data) ? <button type="button" className="table-action" onClick={(e) => { e.stopPropagation(); setOpen(r); }}>عرض قبل/بعد</button> : '—' },
    { key: 'date', header: 'التاريخ', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
  ];
  return (
    <>
      <Panel title="سجل النشاط والتدقيق" sub="أثر لا يُعدَّل للعمليات المهمة: المستخدم والوقت والقيم قبل التغيير وبعده">
        <ServerTable db={db} table="audit_logs" select="id,action,entity,entity_id,created_at,before_data,after_data,profiles(full_name)" base={[['company_id', 'eq', companyId]]}
          columns={columns} filters={filters} searchColumns={['action', 'entity', 'entity_id']} searchPlaceholder="عملية أو كيان أو معرّف…" defaultSort={{ column: 'created_at', asc: false }}
          exportName="audit-log" canExport={['super_admin', 'admin'].includes(role)} emptyTitle="لا توجد سجلات" />
      </Panel>
      {open && (
        <Modal title={open.action} onClose={() => setOpen(null)}>
          <div className="audit-diff"><div><h4>قبل</h4><pre className="audit-json">{open.before_data ? JSON.stringify(open.before_data, null, 2) : '—'}</pre></div><div><h4>بعد</h4><pre className="audit-json">{open.after_data ? JSON.stringify(open.after_data, null, 2) : '—'}</pre></div></div>
        </Modal>
      )}
    </>
  );
}
