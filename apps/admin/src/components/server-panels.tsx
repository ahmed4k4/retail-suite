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

/* ------------------------------------------------- Stock / transfers / money */
const TRANSFER_STATUS: Record<string, string> = { draft: 'مسودة', approved: 'معتمد', preparing: 'قيد التجهيز', in_transit: 'في الطريق', partially_received: 'استلام جزئي', completed: 'مكتمل', cancelled: 'ملغي' };

export function StockTable({ db, companyId, locations, refreshKey, role }: { db: any; companyId: string; locations: { id: string; name: string }[]; refreshKey: number; role: string }) {
  const columns: Col[] = [
    { key: 'loc', header: 'الموقع', render: (r) => dash(r.locations?.name), exportValue: (r) => r.locations?.name },
    { key: 'sku', header: 'SKU', render: (r) => <b className="code-text">{dash(r.variants?.sku)}</b>, exportValue: (r) => r.variants?.sku },
    { key: 'model', header: 'الموديل', render: (r) => dash(r.variants?.models?.name), exportValue: (r) => r.variants?.models?.name },
    { key: 'var', header: 'المقاس / اللون', render: (r) => `${dash(r.variants?.size)} / ${dash(r.variants?.color_name)}`, exportValue: (r) => `${r.variants?.size} / ${r.variants?.color_name}` },
    { key: 'on', header: 'الرصيد الفعلي', sort: 'on_hand', render: (r) => <span className={Number(r.on_hand) <= 0 ? 'score-negative' : ''}>{Number(r.on_hand || 0)}</span>, exportValue: (r) => Number(r.on_hand || 0) },
    { key: 'res', header: 'المحجوز', sort: 'reserved', render: (r) => Number(r.reserved || 0), exportValue: (r) => Number(r.reserved || 0) },
    { key: 'av', header: 'المتاح', sort: 'available_quantity', render: (r) => <b>{Number(r.available_quantity ?? (Number(r.on_hand || 0) - Number(r.reserved || 0)))}</b>, exportValue: (r) => Number(r.available_quantity ?? 0) },
  ];
  const filters: FilterDef[] = [
    { key: 'loc', label: 'الموقع', kind: 'select', column: 'location_id', options: locations.map((l) => ({ value: l.id, label: l.name })) },
    { key: 'sku', label: 'SKU', kind: 'text', column: 'variants.sku' },
    { key: 'size', label: 'المقاس', kind: 'text', column: 'variants.size' },
  ];
  return <ServerTable db={db} table="inventory_balances" select="location_id,variant_id,on_hand,reserved,available_quantity,locations(name),variants!inner(sku,size,color_name,models(name,code))" base={[['company_id', 'eq', companyId]]}
    columns={columns} filters={filters} defaultSort={{ column: 'on_hand', asc: true }} rowKey={(r) => `${r.location_id}:${r.variant_id}`} refreshKey={refreshKey} exportName="stock-balances" canExport={ADMIN_ROLES.includes(role) || role === 'stock_keeper'}
    emptyTitle="لا توجد أرصدة" emptyHint="تظهر الأرصدة بعد إدخال بضاعة أو تسوية مخزون." rowClassName={(r) => Number(r.on_hand) <= 0 ? 'row-alert' : undefined} />;
}

export function TransfersTable({ db, companyId, refreshKey, canAct, onApprove, onDispatch, onReceive }: { db: any; companyId: string; refreshKey: number; canAct: boolean; onApprove: (id: string) => void; onDispatch: (id: string) => void; onReceive: (row: any) => void }) {
  const columns: Col[] = [
    { key: 'doc', header: 'المستند', sort: 'document_no', render: (r) => <b className="code-text">{r.document_no}</b>, exportValue: (r) => r.document_no },
    { key: 'from', header: 'من', render: (r) => dash(r.from?.name), exportValue: (r) => r.from?.name },
    { key: 'to', header: 'إلى', render: (r) => dash(r.to?.name), exportValue: (r) => r.to?.name },
    { key: 'status', header: 'الحالة', sort: 'status', render: (r) => <span className={`state ${r.status === 'completed' ? 'green' : r.status === 'cancelled' ? 'red' : r.status === 'draft' ? 'grey' : 'amber'}`}>{TRANSFER_STATUS[r.status] || r.status}</span>, exportValue: (r) => TRANSFER_STATUS[r.status] },
    { key: 'lines', header: 'الأصناف', render: (r) => (r.transfer_lines || []).length, exportValue: (r) => (r.transfer_lines || []).length },
    { key: 'qty', header: 'مرسل / مستلم', render: (r) => { const s = (r.transfer_lines || []).reduce((n: number, l: any) => n + Number(l.quantity_sent || 0), 0); const g = (r.transfer_lines || []).reduce((n: number, l: any) => n + Number(l.quantity_received || 0), 0); return `${s} / ${g}`; } },
    { key: 'created', header: 'التاريخ', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
    { key: 'act', header: 'الإجراءات', render: (r) => {
      if (!canAct) return '—';
      const receiveLines = (r.transfer_lines || []).map((l: any) => ({ variantId: l.variant_id, quantity: Math.max(0, Number(l.quantity_sent || 0) - Number(l.quantity_received || 0)) })).filter((l: any) => l.quantity > 0);
      return <div className="model-row-actions" onClick={(e) => e.stopPropagation()}>
        {r.status === 'draft' && <button type="button" className="secondary-action" onClick={() => onApprove(r.id)}>اعتماد</button>}
        {['approved', 'preparing'].includes(r.status) && <button type="button" className="secondary-action" onClick={() => onDispatch(r.id)}>إرسال</button>}
        {['in_transit', 'partially_received'].includes(r.status) && <button type="button" className="secondary-action" disabled={!receiveLines.length} onClick={() => onReceive({ ...r, receiveLines })}>تسجيل الاستلام</button>}
      </div>; } },
  ];
  const filters: FilterDef[] = [
    { key: 'status', label: 'الحالة', kind: 'select', column: 'status', options: Object.entries(TRANSFER_STATUS).map(([value, label]) => ({ value, label })) },
    { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'created_at' }, { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'created_at' },
  ];
  return <ServerTable db={db} table="transfers" select="id,document_no,status,created_at,from:locations!transfers_from_location_fkey(name),to:locations!transfers_to_location_fkey(name),transfer_lines(variant_id,quantity_sent,quantity_received)"
    base={[['company_id', 'eq', companyId]]} columns={columns} filters={filters} searchColumns={['document_no']} searchPlaceholder="رقم المستند…" defaultSort={{ column: 'created_at', asc: false }} refreshKey={refreshKey} exportName="transfers" canExport emptyTitle="لا توجد تحويلات" />;
}

export function ExpensesTable({ db, companyId, refreshKey, branches, role }: { db: any; companyId: string; refreshKey: number; branches: { id: string; name: string }[]; role: string }) {
  const columns: Col[] = [
    { key: 'branch', header: 'الفرع', render: (r) => dash(r.branches?.name), exportValue: (r) => r.branches?.name },
    { key: 'cat', header: 'التصنيف', sort: 'category', render: (r) => r.category, exportValue: (r) => r.category },
    { key: 'amt', header: 'القيمة', sort: 'amount_minor', render: (r) => <b>{money(r.amount_minor)}</b>, exportValue: (r) => Number(r.amount_minor) / 100 },
    { key: 'desc', header: 'البيان', render: (r) => dash(r.description), exportValue: (r) => r.description },
    { key: 'date', header: 'التاريخ', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
  ];
  const filters: FilterDef[] = [
    { key: 'branch', label: 'الفرع', kind: 'select', column: 'branch_id', options: branches.map((b) => ({ value: b.id, label: b.name })) },
    { key: 'cat', label: 'التصنيف', kind: 'text', column: 'category' },
    { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'created_at' }, { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'created_at' },
  ];
  return <ServerTable db={db} table="expenses" select="id,category,amount_minor,description,created_at,branches(name)" base={[['company_id', 'eq', companyId]]} columns={columns} filters={filters}
    searchColumns={['category', 'description']} searchPlaceholder="تصنيف أو بيان…" defaultSort={{ column: 'created_at', asc: false }} refreshKey={refreshKey} exportName="expenses" canExport={ADMIN_ROLES.includes(role)} emptyTitle="لا توجد مصروفات" />;
}

export function ReturnsTable({ db, refreshKey, role }: { db: any; refreshKey: number; role: string }) {
  const columns: Col[] = [
    { key: 'doc', header: 'رقم المستند', sort: 'document_no', render: (r) => <b className="code-text">{r.document_no}</b>, exportValue: (r) => r.document_no },
    { key: 'branch', header: 'الفرع', render: (r) => dash(r.branches?.name), exportValue: (r) => r.branches?.name },
    { key: 'sale', header: 'الفاتورة الأصلية', render: (r) => <span className="code-text">{dash(r.sales?.invoice_no || r.original_sale_id)}</span>, exportValue: (r) => r.sales?.invoice_no },
    { key: 'reason', header: 'السبب', render: (r) => dash(r.reason), exportValue: (r) => r.reason },
    { key: 'qty', header: 'القطع', render: (r) => (r.return_lines || []).reduce((n: number, l: any) => n + Number(l.quantity || 0), 0), exportValue: (r) => (r.return_lines || []).reduce((n: number, l: any) => n + Number(l.quantity || 0), 0) },
    { key: 'refund', header: 'المسترد', render: (r) => money((r.return_lines || []).reduce((n: number, l: any) => n + Number(l.refund_minor || 0), 0)), exportValue: (r) => (r.return_lines || []).reduce((n: number, l: any) => n + Number(l.refund_minor || 0), 0) / 100 },
    { key: 'date', header: 'التاريخ', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
  ];
  return <ServerTable db={db} table="returns" select="id,document_no,reason,created_at,original_sale_id,branches(name),sales!returns_original_sale_id_fkey(invoice_no),return_lines(quantity,refund_minor)" columns={columns}
    filters={[{ key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'created_at' }, { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'created_at' }]}
    searchColumns={['document_no', 'reason']} searchPlaceholder="رقم المستند أو السبب…" defaultSort={{ column: 'created_at', asc: false }} refreshKey={refreshKey} exportName="returns" canExport={ADMIN_ROLES.includes(role)} emptyTitle="لا توجد مرتجعات" />;
}

export function ShiftsPanel({ db, role }: { db: any; role: string }) {
  const [branches, setBranches] = useState<{ value: string; label: string }[]>([]);
  useEffect(() => { db.from('branches').select('id,name').order('name').then((r: any) => setBranches((r.data || []).map((b: any) => ({ value: b.id, label: b.name })))); }, [db]);
  const columns: Col[] = [
    { key: 'cashier', header: 'الكاشير', render: (r) => <b>{dash(r.profiles?.full_name)}</b>, exportValue: (r) => r.profiles?.full_name },
    { key: 'branch', header: 'الفرع', render: (r) => dash(r.branches?.name), exportValue: (r) => r.branches?.name },
    { key: 'open', header: 'فتح الوردية', sort: 'opened_at', render: (r) => when(r.opened_at), exportValue: (r) => r.opened_at },
    { key: 'close', header: 'إغلاق الوردية', sort: 'closed_at', render: (r) => r.closed_at ? when(r.closed_at) : <span className="state amber">مفتوحة</span>, exportValue: (r) => r.closed_at },
    { key: 'op', header: 'رصيد البداية', render: (r) => money(r.opening_cash_minor), exportValue: (r) => Number(r.opening_cash_minor) / 100 },
    { key: 'act', header: 'النقد الفعلي', render: (r) => r.closed_at ? money(r.actual_cash_minor) : '—', exportValue: (r) => r.actual_cash_minor == null ? '' : Number(r.actual_cash_minor) / 100 },
    { key: 'var', header: 'فرق الخزينة', sort: 'variance_minor', render: (r) => r.closed_at ? <b className={Number(r.variance_minor) < 0 ? 'score-negative' : Number(r.variance_minor) > 0 ? 'score-positive' : ''}>{money(r.variance_minor)}</b> : '—', exportValue: (r) => r.variance_minor == null ? '' : Number(r.variance_minor) / 100 },
  ];
  return (
    <Panel title="ورديات الكاشير" sub="الورديات المفتوحة والمغلقة وفروق الخزينة (الفرق = النقد الفعلي − المتوقع)">
      <ServerTable db={db} table="cash_shifts" select="id,cashier_id,opened_at,closed_at,opening_cash_minor,actual_cash_minor,variance_minor,profiles(full_name),branches(name)" columns={columns}
        filters={[{ key: 'branch', label: 'الفرع', kind: 'select', column: 'branch_id', options: branches }, { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'opened_at' }, { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'opened_at' }]}
        defaultSort={{ column: 'opened_at', asc: false }} exportName="cash-shifts" canExport={ADMIN_ROLES.includes(role)} emptyTitle="لا توجد ورديات" emptyHint="تظهر الورديات بعد أول فتح وردية من نقطة البيع." />
    </Panel>
  );
}

/* ---------------------------------------------------- Intake / model pager */
export function IntakeTable({ db, companyId, locations, refreshKey, role }: { db: any; companyId: string; locations: { id: string; name: string }[]; refreshKey: number; role: string }) {
  const columns: Col[] = [
    { key: 'doc', header: 'رقم المستند', sort: 'document_no', render: (r) => <b className="code-text">{r.document_no}</b>, exportValue: (r) => r.document_no },
    { key: 'loc', header: 'الموقع', render: (r) => dash(r.locations?.name), exportValue: (r) => r.locations?.name },
    { key: 'lines', header: 'الأصناف', render: (r) => (r.stock_intake_lines || []).map((l: any) => `${l.variants?.sku || ''} × ${l.quantity}`).join('، ') || '—', exportValue: (r) => (r.stock_intake_lines || []).map((l: any) => `${l.variants?.sku} x ${l.quantity}`).join(' | ') },
    { key: 'qty', header: 'إجمالي القطع', render: (r) => <b>{(r.stock_intake_lines || []).reduce((n: number, l: any) => n + Number(l.quantity || 0), 0)}</b>, exportValue: (r) => (r.stock_intake_lines || []).reduce((n: number, l: any) => n + Number(l.quantity || 0), 0) },
    { key: 'status', header: 'الحالة', sort: 'status', render: (r) => <span className={`state ${r.status === 'posted' ? 'green' : 'grey'}`}>{r.status === 'posted' ? 'معتمد' : dash(r.status)}</span>, exportValue: (r) => r.status },
    { key: 'date', header: 'التاريخ', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
  ];
  return <ServerTable db={db} table="stock_intakes" select="id,document_no,status,created_at,location_id,locations(name),stock_intake_lines(quantity,variants(sku,size,color_name))" base={[['company_id', 'eq', companyId]]}
    columns={columns} filters={[{ key: 'loc', label: 'الموقع', kind: 'select', column: 'location_id', options: locations.map((l) => ({ value: l.id, label: l.name })) }, { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'created_at' }, { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'created_at' }]}
    searchColumns={['document_no']} searchPlaceholder="رقم المستند…" defaultSort={{ column: 'created_at', asc: false }} refreshKey={refreshKey} exportName="stock-intakes" canExport={ADMIN_ROLES.includes(role) || role === 'stock_keeper'} emptyTitle="لا توجد مستندات إدخال" emptyHint="سجّل أول إدخال بضاعة من زر «إضافة»." />;
}

/** Search + numbered pager for the model gallery (the gallery itself keeps its card layout). */
export function ModelsPager({ page, setPage, search, setSearch, count, size, busy }: { page: number; setPage: (n: number) => void; search: string; setSearch: (s: string) => void; count: number; size: number; busy: boolean }) {
  const [text, setText] = useState(search);
  useEffect(() => { const t = window.setTimeout(() => { if (text !== search) { setSearch(text.replace(/[%,()*\\]/g, ' ').trim()); setPage(1); } }, 400); return () => window.clearTimeout(t); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(count / size));
  const from = count === 0 ? 0 : (page - 1) * size + 1; const to = Math.min(count, page * size);
  const win: (number | '…')[] = pages <= 7 ? Array.from({ length: pages }, (_, i) => i + 1) : [1, ...(page > 3 ? ['…' as const] : []), ...[page - 1, page, page + 1].filter((p) => p > 1 && p < pages), ...(page < pages - 2 ? ['…' as const] : []), pages];
  return (
    <div className="srv-toolbar models-pager">
      <label className="table-search"><input value={text} onChange={(e) => setText(e.target.value)} placeholder="بحث باسم الموديل أو كوده…" aria-label="بحث في الموديلات" /></label>
      <span className="srv-spacer" />
      <small>{count === 0 ? 'لا توجد موديلات' : `عرض ${from.toLocaleString('ar-EG')}–${to.toLocaleString('ar-EG')} من ${count.toLocaleString('ar-EG')}`}</small>
      <div className="srv-pages">
        <button type="button" className="table-action" disabled={page <= 1 || busy} onClick={() => setPage(page - 1)}>السابق</button>
        {win.map((p, i) => p === '…' ? <span key={`g${i}`} className="srv-gap">…</span> : <button key={p} type="button" className={`table-action ${p === page ? 'active' : ''}`} disabled={busy} onClick={() => setPage(p)}>{p.toLocaleString('ar-EG')}</button>)}
        <button type="button" className="table-action" disabled={page >= pages || busy} onClick={() => setPage(page + 1)}>التالي</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- Cashbox ledger */
const KIND_LABEL: Record<string, string> = { opening: 'رصيد افتتاحي', sale: 'مبيعات', expense: 'مصروف', income: 'إيراد', refund: 'مرتجع', transfer_in: 'تحويل وارد', transfer_out: 'تحويل صادر', closing_adjustment: 'تسوية إغلاق' };
const NEGATIVE = ['expense', 'refund', 'transfer_out'];

export function CashboxLedger({ db, refreshKey, role }: { db: any; refreshKey: number; role: string }) {
  const [balances, setBalances] = useState<any[]>([]);
  const [boxes, setBoxes] = useState<{ value: string; label: string }[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    db.rpc('admin_cashbox_balances').then((r: any) => { if (r.error) setError(r.error.message.includes('FORBIDDEN') ? '' : r.error.message); else { setBalances(r.data || []); setBoxes((r.data || []).map((b: any) => ({ value: b.cashbox_id, label: b.cashbox_name }))); } });
  }, [db, refreshKey]);
  if (!['super_admin', 'admin', 'accountant', 'branch_manager'].includes(role)) return null;
  const columns: Col[] = [
    { key: 'box', header: 'الخزينة', render: (r) => <b>{dash(r.cashboxes?.name)}</b>, exportValue: (r) => r.cashboxes?.name },
    { key: 'kind', header: 'النوع', sort: 'kind', render: (r) => KIND_LABEL[r.kind] || r.kind, exportValue: (r) => KIND_LABEL[r.kind] },
    { key: 'amt', header: 'القيمة', sort: 'amount_minor', render: (r) => <b className={NEGATIVE.includes(r.kind) ? 'score-negative' : 'score-positive'}>{NEGATIVE.includes(r.kind) ? '−' : ''}{money(r.amount_minor)}</b>, exportValue: (r) => (NEGATIVE.includes(r.kind) ? -1 : 1) * Number(r.amount_minor) / 100 },
    { key: 'reason', header: 'البيان', render: (r) => dash(r.reason), exportValue: (r) => r.reason },
    { key: 'by', header: 'المسؤول', render: (r) => dash(r.profiles?.full_name), exportValue: (r) => r.profiles?.full_name },
    { key: 'date', header: 'التاريخ', sort: 'created_at', render: (r) => when(r.created_at), exportValue: (r) => r.created_at },
  ];
  return (
    <>
      <Panel title="أرصدة الخزائن" sub="الرصيد = الافتتاحي + المبيعات والإيرادات والتحويلات الواردة − المصروفات والمرتجعات والتحويلات الصادرة">
        {error && <div className="inline-error">{error}</div>}
        <div className="table-scroll srv-table"><table className="pro-table"><thead><tr><th>الخزينة</th><th>الفرع</th><th>الرصيد</th><th>الحركات</th><th>آخر حركة</th></tr></thead><tbody>
          {balances.map((b) => <tr key={b.cashbox_id}><td data-label="الخزينة"><b>{b.cashbox_name}</b></td><td data-label="الفرع">{dash(b.branch_name)}</td><td data-label="الرصيد"><b className={Number(b.balance_minor) < 0 ? 'score-negative' : ''}>{money(b.balance_minor)}</b></td><td data-label="الحركات">{Number(b.movements)}</td><td data-label="آخر حركة">{when(b.last_movement)}</td></tr>)}
        </tbody></table>{balances.length === 0 && <div className="empty-row"><b>لا توجد خزائن</b></div>}</div>
      </Panel>
      <Panel title="سجل حركة الخزائن" sub="كل حركة نقدية مرتبطة بالمصروف أو المبيعات أو المرتجعات أو التحويل الذي أنشأها">
        <ServerTable db={db} table="cashbox_movements" select="id,kind,amount_minor,reason,created_at,cashbox_id,cashboxes(name),profiles(full_name)" columns={columns}
          filters={[{ key: 'box', label: 'الخزينة', kind: 'select', column: 'cashbox_id', options: boxes }, { key: 'kind', label: 'النوع', kind: 'select', column: 'kind', options: Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label })) }, { key: 'from', label: 'من تاريخ', kind: 'date_from', column: 'created_at' }, { key: 'to', label: 'إلى تاريخ', kind: 'date_to', column: 'created_at' }]}
          searchColumns={['reason']} searchPlaceholder="البيان…" defaultSort={{ column: 'created_at', asc: false }} refreshKey={refreshKey} exportName="cashbox-movements" canExport={ADMIN_ROLES.includes(role)} emptyTitle="لا توجد حركات" />
      </Panel>
    </>
  );
}

/* ------------------------------------------------- Failed branch events */
export function QuarantinePanel({ db, role }: { db: any; role: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => { const r = await db.rpc('admin_failed_outbox'); if (r.error) setError(r.error.message); else { setRows(r.data || []); setError(''); } };
  useEffect(() => { if (['super_admin', 'admin'].includes(role)) void load(); }, [db, role]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!['super_admin', 'admin'].includes(role)) return null;
  async function retry(id: string) {
    setBusy(true); setOk(''); setError('');
    const r = await db.rpc('retry_quarantined_outbox', { p_id: id });
    setBusy(false);
    if (r.error) setError(r.error.message); else { setOk(`أُعيدت معالجة قائمة الجهاز: ${r.data?.processed ?? 0} عملية، ${r.data?.quarantined ?? 0} ما زالت متعثرة.`); }
    await load();
  }
  return (
    <Panel title="عمليات الفروع المتعثرة" sub="عملية فشلت معالجتها في الخادم فعُزلت حتى لا تعطّل بقية مبيعات الفرع. أصلح السبب (مثل موظف أو موقع غير مهيأ) ثم أعد المعالجة.">
      {error && <div className="inline-error" role="alert">{error}</div>}
      {ok && <div className="notice success">{ok}</div>}
      <div className="table-scroll srv-table"><table className="pro-table"><thead><tr><th>الفرع</th><th>الجهاز</th><th>العملية</th><th>سبب الفشل</th><th>عُزلت في</th><th /></tr></thead><tbody>
        {rows.map((r) => <tr key={r.id}><td data-label="الفرع">{r.branch_name}</td><td data-label="الجهاز" dir="ltr">{r.device_id}</td><td data-label="العملية"><span className="code-text">{r.event_type}</span></td><td data-label="السبب">{dash(r.error)}</td><td data-label="عُزلت في">{when(r.quarantined_at)}</td><td><button type="button" className="table-action" disabled={busy} onClick={() => retry(r.id)}>إعادة المعالجة</button></td></tr>)}
      </tbody></table>{rows.length === 0 && <div className="empty-row"><b>لا توجد عمليات متعثرة</b><small>كل عمليات الفروع المستلمة تُعالَج بنجاح.</small></div>}</div>
    </Panel>
  );
}
