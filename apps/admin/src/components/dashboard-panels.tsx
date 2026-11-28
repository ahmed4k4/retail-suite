'use client';

import type { Dispatch, ReactNode, SetStateAction } from 'react';
import {
  ArrowDownToLine, Boxes, Check, Clock3, Plus, RefreshCw, ShieldCheck,
  Truck, Users, Wallet, X,
} from 'lucide-react';

 type Setter<T> = Dispatch<SetStateAction<T>>;
 type LocationOption = { id: string; name: string; kind?: string };
 type VariantOption = { id: string; sku: string; size?: string; color_name?: string; models?: { name?: string; code?: string } | null };

const money = (minor: unknown) => new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(Number(minor || 0) / 100);
const date = (value: unknown) => value ? new Date(String(value)).toLocaleString('ar-EG') : '—';
const text = (value: unknown, fallback = '—') => value == null || value === '' ? fallback : String(value);

function Panel({ title, sub, tools, children }: { title: string; sub?: string; tools?: ReactNode; children: ReactNode }) {
  return <section className="data-panel"><div className="panel-heading"><div><b>{title}</b>{sub && <small>{sub}</small>}</div>{tools}</div>{children}</section>;
}
function Table({ headers, rows, empty = 'لا توجد بيانات مسجلة حتى الآن' }: { headers: string[]; rows: ReactNode[][]; empty?: string }) {
  return <div className="table-scroll"><table className="pro-table"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell ?? '—'}</td>)}</tr>) : <tr><td colSpan={headers.length}><div className="empty-row"><Boxes size={21}/><b>{empty}</b><small>ستظهر البيانات هنا بعد تسجيل أول عملية.</small></div></td></tr>}</tbody></table></div>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="form-field"><span>{label}</span>{children}</label>;
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="form-modal" role="dialog" aria-modal="true" aria-label={title}><button type="button" className="modal-close" onClick={onClose} aria-label="إغلاق"><X size={18}/></button><span className="eyebrow">RECORD MANAGEMENT</span><h2>{title}</h2>{children}</div></div>;
}
function Status({ value }: { value: unknown }) {
  const status = text(value, 'غير محدد');
  const positive = ['posted', 'received', 'delivered', 'active', 'approved', 'closed', 'completed'].includes(status.toLowerCase());
  return <span className={`state ${positive ? 'green' : 'grey'}`}>{status}</span>;
}
function SelectOptions({ options, value, onChange, placeholder }: { options: { id: string; label: string }[]; value: string; onChange: (value: string) => void; placeholder: string }) {
  return <select value={value} onChange={(event) => onChange(event.target.value)}><option value="">{placeholder}</option>{options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select>;
}

export type IntakeForm = { location: string; documentNo: string; variant: string; quantity: string; reason: string };
export function Intake({ rows, locations, variants, form, setForm, showCreate, onClose, onSave }: {
  rows: any[]; locations: LocationOption[]; variants: VariantOption[]; form: IntakeForm; setForm: Setter<IntakeForm>; showCreate: boolean; onClose: () => void; onSave: () => void;
}) {
  return <>
    <Panel title="مستندات إدخال البضاعة" sub="سجل استلام البضاعة إلى مخازن الشركة مع الاحتفاظ برقم المستند والحركة"><Table headers={['رقم المستند','الموقع','الحالة','الأصناف','تاريخ الإنشاء']} rows={rows.map((row) => [<b className="code-text">{text(row.document_no)}</b>, text(row.locations?.name), <Status value={row.status}/>, (row.stock_intake_lines || []).reduce((sum: number, line: any) => sum + Number(line.quantity || 0), 0), date(row.created_at)])}/></Panel>
    {showCreate && <Modal title="إنشاء مستند إدخال بضاعة" onClose={onClose}><div className="form-grid">
      <Field label="المخزن المستلم"><SelectOptions options={locations.map((item) => ({ id: item.id, label: item.name }))} value={form.location} onChange={(location) => setForm((current) => ({ ...current, location }))} placeholder="اختر المخزن"/></Field>
      <Field label="الصنف / المقاس / اللون"><SelectOptions options={variants.map((item) => ({ id: item.id, label: `${item.sku} · ${item.models?.name || ''} · ${item.size || ''} · ${item.color_name || ''}` }))} value={form.variant} onChange={(variant) => setForm((current) => ({ ...current, variant }))} placeholder="اختر متغير المنتج"/></Field>
      <Field label="الكمية"><input type="number" min="1" step="1" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}/></Field>
      <Field label="رقم المستند (اختياري)"><input value={form.documentNo} onChange={(event) => setForm((current) => ({ ...current, documentNo: event.target.value }))} placeholder="يتم إنشاؤه تلقائيًا عند تركه فارغًا"/></Field>
      <Field label="ملاحظات"><textarea value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}/></Field>
    </div><p className="form-hint">سيتم ترحيل المستند عبر دالة قاعدة البيانات وتسجيل الحركة في دفتر المخزون.</p><button type="button" className="primary-action" disabled={!form.location || !form.variant || Number(form.quantity) < 1} onClick={onSave}>ترحيل مستند الإدخال <ArrowDownToLine size={16}/></button></Modal>}
  </>;
}

export type StockForm = { location: string; variant: string; quantityDelta: string; documentNo: string; reason: string };
export function Stock({ rows, locations, variants, form, setForm, showCreate, onClose, onSave }: {
  rows: any[]; locations: LocationOption[]; variants: VariantOption[]; form: StockForm; setForm: Setter<StockForm>; showCreate: boolean; onClose: () => void; onSave: () => void;
}) {
  const delta = Number(form.quantityDelta);
  const validDelta = Number.isInteger(delta) && delta !== 0 && form.reason.trim().length >= 3;
  return <>
    <Panel title="أرصدة المخزون" sub="الرصيد الفعلي والمحجوز والمتاح حسب كل متغير وموقع"><Table headers={['الموقع','SKU','الموديل','المقاس / اللون','الرصيد الفعلي','المحجوز','المتاح']} rows={rows.map((row) => [text(row.locations?.name), <b className="code-text">{text(row.variants?.sku)}</b>, text(row.variants?.models?.name), `${text(row.variants?.size)} / ${text(row.variants?.color_name)}`, Number(row.on_hand || 0), Number(row.reserved || 0), <b>{Number(row.available_quantity ?? (Number(row.on_hand || 0) - Number(row.reserved || 0)))}</b>])}/></Panel>
    {showCreate && <Modal title="تسوية مخزون بمستند معتمد" onClose={onClose}><div className="form-grid">
      <Field label="المخزن"><SelectOptions options={locations.map((item) => ({ id: item.id, label: item.name }))} value={form.location} onChange={(location) => setForm((current) => ({ ...current, location }))} placeholder="اختر المخزن"/></Field>
      <Field label="الصنف / المقاس / اللون"><SelectOptions options={variants.map((item) => ({ id: item.id, label: `${item.sku} · ${item.models?.name || ''} · ${item.size || ''} · ${item.color_name || ''}` }))} value={form.variant} onChange={(variant) => setForm((current) => ({ ...current, variant }))} placeholder="اختر متغير المنتج"/></Field>
      <Field label="فرق الكمية (+ إضافة / − خصم)"><input type="number" step="1" value={form.quantityDelta} onChange={(event) => setForm((current) => ({ ...current, quantityDelta: event.target.value }))} placeholder="مثال: 5 أو -2"/></Field>
      <Field label="رقم المستند"><input value={form.documentNo} onChange={(event) => setForm((current) => ({ ...current, documentNo: event.target.value }))}/></Field>
      <Field label="سبب التسوية (إلزامي)"><textarea required value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}/></Field>
    </div><p className="form-hint">لا يمكن خصم كمية محجوزة أو إنشاء تسوية بلا سبب. ستُسجل العملية في دفتر المخزون.</p><button type="button" className="primary-action" disabled={!form.location || !form.variant || !validDelta} onClick={onSave}>ترحيل التسوية <Check size={16}/></button></Modal>}
  </>;
}

export type CustomerForm = { name: string; phone: string; governorate: string };
export function Customers({ rows, busy, showCreate, form, setForm, onClose, onSave }: { rows: any[]; busy: boolean; showCreate: boolean; form: CustomerForm; setForm: Setter<CustomerForm>; onClose: () => void; onSave: () => void }) {
  return <><Panel title="ملفات العملاء" sub="بيانات العملاء الموحدة مع رقم الهاتف المطبع لمنع التكرار" tools={<span className="soft-tag">{rows.length} عميل</span>}><Table headers={['الاسم','رقم الهاتف','آخر 4 أرقام','المحافظة','المصدر','تاريخ التسجيل']} rows={rows.map((row) => [row.name, text(row.phone_normalized), text(row.phone_last4), text(row.governorate), text(row.source), date(row.created_at)])}/></Panel>
    {showCreate && <Modal title="إضافة عميل" onClose={onClose}><div className="form-grid"><Field label="اسم العميل"><input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}/></Field><Field label="رقم الهاتف"><input inputMode="tel" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}/></Field><Field label="المحافظة"><input value={form.governorate} onChange={(event) => setForm((current) => ({ ...current, governorate: event.target.value }))}/></Field></div><button type="button" className="primary-action" disabled={busy || form.name.trim().length < 2 || form.phone.trim().length < 8} onClick={onSave}>حفظ العميل <Users size={16}/></button></Modal>}
  </>;
}

export type TransferForm = { from: string; to: string; documentNo: string; variant: string; quantity: string };
export function Transfers({ rows, locations, variants, form, setForm, showCreate, onClose, onApprove, onSave, onDispatch, onReceive }: {
  rows: any[]; locations: LocationOption[]; variants: VariantOption[]; form: TransferForm; setForm: Setter<TransferForm>; showCreate: boolean; onClose: () => void; onApprove: (id: string) => void; onSave: () => void; onDispatch: (id: string) => void; onReceive: (row: any) => void;
}) {
  return <><Panel title="التحويلات بين المخازن والفروع" sub="مسار التحويل: مسودة ثم اعتماد ثم إرسال ثم استلام"><Table headers={['المستند','من','إلى','الحالة','الأصناف','الإجراءات']} rows={rows.map((row) => {
    const status = String(row.status || '').toLowerCase();
    const receiveLines = (row.transfer_lines || []).map((line: any) => ({ variantId: line.variant_id, quantity: Math.max(0, Number(line.quantity_sent || 0) - Number(line.quantity_received || 0)) })).filter((line: any) => line.quantity > 0);
    return [<b className="code-text">{text(row.document_no)}</b>, text(row.from?.name), text(row.to?.name), <Status value={row.status}/>, (row.transfer_lines || []).length,
      <div className="model-row-actions">{status === 'draft' && <button type="button" className="secondary-action" onClick={() => onApprove(row.id)}>اعتماد</button>}{status === 'approved' && <button type="button" className="secondary-action" onClick={() => onDispatch(row.id)}>إرسال</button>}{['dispatched', 'partially_received'].includes(status) && <button type="button" className="secondary-action" disabled={!receiveLines.length} onClick={() => onReceive({ ...row, receiveLines })}>تسجيل الاستلام</button>}</div>];
  })}/></Panel>
    {showCreate && <Modal title="إنشاء تحويل مخزني" onClose={onClose}><div className="form-grid"><Field label="المخزن المرسل"><SelectOptions options={locations.map((item) => ({ id: item.id, label: item.name }))} value={form.from} onChange={(from) => setForm((current) => ({ ...current, from }))} placeholder="اختر المصدر"/></Field><Field label="المخزن المستلم"><SelectOptions options={locations.map((item) => ({ id: item.id, label: item.name }))} value={form.to} onChange={(to) => setForm((current) => ({ ...current, to }))} placeholder="اختر الوجهة"/></Field><Field label="الصنف"><SelectOptions options={variants.map((item) => ({ id: item.id, label: `${item.sku} · ${item.size || ''} · ${item.color_name || ''}` }))} value={form.variant} onChange={(variant) => setForm((current) => ({ ...current, variant }))} placeholder="اختر المتغير"/></Field><Field label="الكمية"><input type="number" min="1" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}/></Field><Field label="رقم المستند"><input value={form.documentNo} onChange={(event) => setForm((current) => ({ ...current, documentNo: event.target.value }))}/></Field></div><button type="button" className="primary-action" disabled={!form.from || !form.to || form.from === form.to || !form.variant || Number(form.quantity) < 1} onClick={onSave}>حفظ التحويل كمسودة <Truck size={16}/></button></Modal>}
  </>;
}

export function Sales({ rows, busy }: { rows: any[]; busy: boolean }) {
  return <Panel title="فواتير المبيعات" sub="الفواتير المرحلة من نقاط البيع دون فواتير التدريب" tools={<span className="soft-tag">{rows.length} فاتورة محملة</span>}><Table headers={['رقم الفاتورة','الفرع','العميل','الأصناف','الإجمالي','المدفوع','الحالة','التاريخ']} rows={rows.map((row) => [<b className="code-text">{text(row.invoice_no)}</b>, text(row.branches?.name), text(row.customers?.name), (row.sale_lines || []).reduce((sum: number, line: any) => sum + Number(line.quantity || 0), 0), money(row.total_minor), money(row.paid_minor), <Status value={row.status}/>, date(row.occurred_at)])} empty={busy ? 'جارٍ تحميل الفواتير…' : undefined}/></Panel>;
}

export type ReturnForm = { saleId: string; documentNo: string; reason: string; variant: string; quantity: string };
export function Returns({ rows, form, setForm, showCreate, sales, variants, onClose, onSave }: { rows: any[]; form: ReturnForm; setForm: Setter<ReturnForm>; showCreate: boolean; sales: any[]; variants: VariantOption[]; db: any; onClose: () => void; onSave: () => void }) {
  return <><Panel title="المرتجعات والاستبدال" sub="كل مرتجع مرتبط بفاتورة أصلية مع حركة مخزون عكسية"><Table headers={['رقم المستند','الفرع','الفاتورة الأصلية','السبب','القطع','التاريخ']} rows={rows.map((row) => [<b className="code-text">{text(row.document_no)}</b>, text(row.branches?.name), text(row.original_sale_id), text(row.reason), (row.return_lines || []).reduce((sum: number, line: any) => sum + Number(line.quantity || 0), 0), date(row.created_at)])}/></Panel>
    {showCreate && <Modal title="تسجيل مرتجع على فاتورة أصلية" onClose={onClose}><div className="form-grid"><Field label="معرف الفاتورة الأصلية"><input value={form.saleId} onChange={(event) => setForm((current) => ({ ...current, saleId: event.target.value }))} placeholder="معرف الفاتورة من قاعدة البيانات"/></Field><Field label="المتغير المرتجع"><SelectOptions options={variants.map((item) => ({ id: item.id, label: `${item.sku} · ${item.size || ''} · ${item.color_name || ''}` }))} value={form.variant} onChange={(variant) => setForm((current) => ({ ...current, variant }))} placeholder="اختر الصنف"/></Field><Field label="الكمية"><input type="number" min="1" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}/></Field><Field label="رقم المستند"><input value={form.documentNo} onChange={(event) => setForm((current) => ({ ...current, documentNo: event.target.value }))}/></Field><Field label="سبب المرتجع"><textarea value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}/></Field></div><p className="form-hint">يجب إدخال معرف فاتورة أصلية صالح، ويتحقق الخادم من الكمية التي تم بيعها ولم تُرجع سابقًا.</p><button type="button" className="primary-action" disabled={!form.saleId.trim() || !form.variant || Number(form.quantity) < 1 || !form.reason.trim()} onClick={onSave}>تسجيل المرتجع <RefreshCw size={16}/></button></Modal>}
  </>;
}

export function Orders({ rows, db, onRefresh, notify }: { rows: any[]; db: any; onRefresh: () => Promise<void>; notify: (message: string) => void }) {
  return <Panel title="طلبات المتجر الإلكتروني" sub="متابعة الطلبات الواردة من الموقع ومصدر الحملة" tools={<button type="button" className="secondary-action" onClick={() => void onRefresh()}><RefreshCw size={14}/> تحديث</button>}><Table headers={['رقم الطلب','العميل','الهاتف','المحافظة','الحالة','المصدر','القطع','الإجمالي','التاريخ']} rows={rows.map((row) => [<b className="code-text">{text(row.order_no)}</b>, text(row.customers?.name), text(row.customers?.phone_last4), text(row.customers?.governorate), <Status value={row.status}/>, `${text(row.source)}${row.source_campaign ? ` · ${row.source_campaign}` : ''}`, (row.online_order_lines || []).reduce((sum: number, line: any) => sum + Number(line.quantity || 0), 0), money(row.total_minor), date(row.created_at)])}/><small className="muted">{db ? 'حالة الطلبات تُعرض من قاعدة البيانات. انتقالات الحالة تتم وفق دورة اعتماد الطلب.' : 'قاعدة البيانات غير متصلة.'}</small></Panel>;
}

export type BranchForm = { code: string; name: string };
export type StaffForm = { email: string; fullName: string; password: string; role: string; branchId: string };
export function Branches({ rows, employees, branches, currentRole, busy, showCreate, form, setForm, staffForm, setStaffForm, onClose, onSave, onInvite }: {
  rows: any[]; employees: any[]; branches: any[]; currentRole: string; busy: boolean; showCreate: boolean; form: BranchForm; setForm: Setter<BranchForm>; staffForm: StaffForm; setStaffForm: Setter<StaffForm>; onClose: () => void; onSave: () => void; onInvite: () => void;
}) {
  return <><Panel title="الفروع" sub="إدارة الفروع النشطة وأكوادها"><Table headers={['كود الفرع','اسم الفرع','الحالة','عدد الموظفين']} rows={rows.map((row) => [<b className="code-text">{text(row.code)}</b>, row.name, <Status value={row.active ? 'active' : 'inactive'}/>, employees.filter((employee) => employee.branch_id === row.id).length])}/></Panel><Panel title="الموظفون والحسابات" sub="يتم إنشاء الحسابات من الإدارة دون إرسال رسائل تفعيل"><Table headers={['اسم الموظف','الدور','الفرع','الحالة']} rows={employees.map((employee) => [employee.full_name, employee.role, branches.find((branch) => branch.id === employee.branch_id)?.name || '—', <Status value={employee.active ? 'active' : 'inactive'}/>])}/></Panel>
    {showCreate && <Modal title="إدارة الفروع وحسابات الموظفين" onClose={onClose}><div className="form-grid"><Field label="كود الفرع الجديد"><input value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))}/></Field><Field label="اسم الفرع الجديد"><input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}/></Field></div><button type="button" className="secondary-action" disabled={busy || !form.code.trim() || !form.name.trim()} onClick={onSave}>إنشاء الفرع <Plus size={15}/></button><hr/><h3>إنشاء حساب موظف</h3><div className="form-grid"><Field label="الاسم الكامل"><input value={staffForm.fullName} onChange={(event) => setStaffForm((current) => ({ ...current, fullName: event.target.value }))}/></Field><Field label="البريد الإلكتروني"><input type="email" value={staffForm.email} onChange={(event) => setStaffForm((current) => ({ ...current, email: event.target.value }))}/></Field><Field label="كلمة المرور المؤقتة"><input type="password" minLength={10} value={staffForm.password} onChange={(event) => setStaffForm((current) => ({ ...current, password: event.target.value }))}/></Field><Field label="الدور"><select value={staffForm.role} onChange={(event) => setStaffForm((current) => ({ ...current, role: event.target.value }))}><option value="cashier">كاشير</option><option value="stock_keeper">مسؤول مخزون</option><option value="branch_manager">مدير فرع</option><option value="admin">مدير نظام</option></select></Field><Field label="الفرع"><SelectOptions options={branches.map((branch) => ({ id: branch.id, label: branch.name }))} value={staffForm.branchId} onChange={(branchId) => setStaffForm((current) => ({ ...current, branchId }))} placeholder="اختر الفرع"/></Field></div><p className="form-hint">الدور الأعلى من صلاحية منشئ الحساب يجب أن يُرفض من الخادم. لا يتم إنشاء سوبر أدمن من هذه الشاشة.</p><button type="button" className="primary-action" disabled={busy || !staffForm.fullName.trim() || !staffForm.email.trim() || staffForm.password.length < 10} onClick={onInvite}>إنشاء حساب الموظف <Users size={16}/></button><small className="muted">صلاحية المنشئ الحالية: {currentRole}</small></Modal>}
  </>;
}

export type QuotaForm = { branch: string; variant: string; quantity: string; days: string };
export function Quotas({ rows, branches, variants, form, setForm, showCreate, busy, onClose, onSave }: { rows: any[]; branches: any[]; variants: VariantOption[]; form: QuotaForm; setForm: Setter<QuotaForm>; showCreate: boolean; busy: boolean; onClose: () => void; onSave: () => void }) {
  return <><Panel title="حصص البيع دون اتصال" sub="تخصيص كميات محدودة لأجهزة الفروع قبل انقطاع الشبكة"><Table headers={['الفرع','الصنف','المخصص','المستهلك','المتبقي','صالح حتى','الإصدار']} rows={rows.map((row) => [text(row.branches?.name), `${text(row.variants?.sku)} · ${text(row.variants?.size)}`, Number(row.allocated || 0), Number(row.consumed || 0), Math.max(0, Number(row.allocated || 0) - Number(row.consumed || 0)), date(row.valid_until), row.version])}/></Panel>
    {showCreate && <Modal title="تخصيص حصة فرع" onClose={onClose}><div className="form-grid"><Field label="الفرع"><SelectOptions options={branches.map((branch) => ({ id: branch.id, label: branch.name }))} value={form.branch} onChange={(branch) => setForm((current) => ({ ...current, branch }))} placeholder="اختر الفرع"/></Field><Field label="المتغير"><SelectOptions options={variants.map((item) => ({ id: item.id, label: `${item.sku} · ${item.size || ''} · ${item.color_name || ''}` }))} value={form.variant} onChange={(variant) => setForm((current) => ({ ...current, variant }))} placeholder="اختر المنتج"/></Field><Field label="الكمية"><input type="number" min="1" value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}/></Field><Field label="مدة الصلاحية بالأيام"><input type="number" min="1" max="30" value={form.days} onChange={(event) => setForm((current) => ({ ...current, days: event.target.value }))}/></Field></div><button type="button" className="primary-action" disabled={busy || !form.branch || !form.variant || Number(form.quantity) < 1} onClick={onSave}>تخصيص الحصة <Boxes size={16}/></button></Modal>}
  </>;
}

export type AttendanceForm = { employee: string; event: string; source: string; reason: string };
export function Attendance({ rows, employees, form, setForm, showCreate, onClose, onSave }: { rows: any[]; employees: any[]; form: AttendanceForm; setForm: Setter<AttendanceForm>; showCreate: boolean; db: any; onClose: () => void; onSave: () => void }) {
  return <><Panel title="الحضور والانصراف" sub="سجل زمني للأحداث مع مصدر التسجيل وسبب التعديل"><Table headers={['الموظف','الفرع','الحدث','النقاط','مصدر التسجيل','السبب','التاريخ']} rows={rows.map((row) => [text(row.profiles?.full_name || row.employee_id), text(row.branches?.name), row.event_type === 'clock_in' ? 'حضور' : row.event_type === 'clock_out' ? 'انصراف' : text(row.event_type), Number(row.points || 0), text(row.clock_source), text(row.reason), date(row.occurred_at)])}/></Panel>
    {showCreate && <Modal title="تسجيل حدث حضور" onClose={onClose}><div className="form-grid"><Field label="الموظف"><SelectOptions options={employees.map((employee) => ({ id: employee.id, label: `${employee.full_name} · ${employee.role}` }))} value={form.employee} onChange={(employee) => setForm((current) => ({ ...current, employee }))} placeholder="اختر الموظف"/></Field><Field label="نوع الحدث"><select value={form.event} onChange={(event) => setForm((current) => ({ ...current, event: event.target.value }))}><option value="clock_in">تسجيل حضور</option><option value="clock_out">تسجيل انصراف</option></select></Field><Field label="مصدر التسجيل"><input value={form.source} onChange={(event) => setForm((current) => ({ ...current, source: event.target.value }))}/></Field><Field label="سبب / ملاحظة"><textarea value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}/></Field></div><button type="button" className="primary-action" disabled={!form.employee} onClick={onSave}>تسجيل الحدث <Clock3 size={16}/></button></Modal>}
  </>;
}

export function Shifts({ rows }: { rows: any[] }) {
  return <Panel title="ورديات الكاشير" sub="الورديات المفتوحة والمغلقة وفروق الخزينة"><Table headers={['الكاشير','الفرع','فتح الوردية','إغلاق الوردية','رصيد البداية','النقد الفعلي','فرق الخزينة']} rows={rows.map((row) => [text(row.profiles?.full_name || row.cashier_id), text(row.branches?.name), date(row.opened_at), date(row.closed_at), money(row.opening_cash_minor), money(row.actual_cash_minor), money(row.variance_minor)])}/></Panel>;
}

export type ExpenseForm = { branch: string; cashbox: string; category: string; amount: string; description: string };
export function Finance({ rows, branches, cashboxes, form, setForm, showCreate, busy, onClose, onSave }: { rows: any[]; branches: any[]; cashboxes: any[]; form: ExpenseForm; setForm: Setter<ExpenseForm>; showCreate: boolean; busy: boolean; onClose: () => void; onSave: () => void }) {
  return <><Panel title="المصروفات والخزائن" sub="سجل المصروفات التشغيلية وتأثيرها على الخزينة عند تحديدها"><Table headers={['الفرع','التصنيف','القيمة','البيان','التاريخ']} rows={rows.map((row) => [text(row.branches?.name), row.category, money(row.amount_minor), text(row.description), date(row.created_at)])}/></Panel>
    {showCreate && <Modal title="تسجيل مصروف" onClose={onClose}><div className="form-grid"><Field label="الفرع"><SelectOptions options={branches.map((branch) => ({ id: branch.id, label: branch.name }))} value={form.branch} onChange={(branch) => setForm((current) => ({ ...current, branch }))} placeholder="بدون تحديد فرع"/></Field><Field label="الخزينة (اختياري)"><SelectOptions options={cashboxes.filter((box) => !form.branch || box.branch_id === form.branch).map((box) => ({ id: box.id, label: box.name }))} value={form.cashbox} onChange={(cashbox) => setForm((current) => ({ ...current, cashbox }))} placeholder="لا تخصم من خزينة"/></Field><Field label="التصنيف"><input value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}/></Field><Field label="القيمة بالجنيه"><input type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}/></Field><Field label="البيان"><textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}/></Field></div><button type="button" className="primary-action" disabled={busy || Number(form.amount) <= 0 || !form.category.trim()} onClick={onSave}>تسجيل المصروف <Wallet size={16}/></button></Modal>}
  </>;
}

export function Reports({ rows, branches }: { rows: any[]; branches: any[] }) {
  const total = rows.reduce((sum, row) => sum + Number(row.total_minor || 0), 0);
  const byBranch = branches.map((branch) => ({ branch, count: rows.filter((row) => row.branch_id === branch.id).length, total: rows.filter((row) => row.branch_id === branch.id).reduce((sum, row) => sum + Number(row.total_minor || 0), 0) }));
  return <><div className="stat-grid"><div className="metric-card"><span>المبيعات المحملة</span><b>{money(total)}</b><small>من السجلات المعروضة</small></div><div className="metric-card"><span>عدد الفواتير</span><b>{rows.length}</b><small>الفواتير غير التدريبية</small></div></div><Panel title="ملخص المبيعات حسب الفرع" sub="التجميع مبني على الفواتير التي تم تحميلها"><Table headers={['الفرع','عدد الفواتير','إجمالي المبيعات']} rows={byBranch.map((item) => [item.branch.name, item.count, money(item.total)])}/></Panel><Panel title="أحدث الفواتير" sub="عينة من البيانات المستخدمة في التقرير"><Table headers={['التاريخ','الفرع','الإجمالي']} rows={rows.slice(0, 30).map((row) => [date(row.occurred_at), branches.find((branch) => branch.id === row.branch_id)?.name || '—', money(row.total_minor)])}/></Panel></>;
}

export type PermissionForm = { permission: string; scope: string; reason: string };
export function Permissions({ rows, profile, form, setForm, showCreate, onClose, onRequest, onDecision }: { rows: any[]; profile: { role: string }; form: PermissionForm; setForm: Setter<PermissionForm>; showCreate: boolean; onClose: () => void; onRequest: () => void; onDecision: (id: string, approve: boolean) => void }) {
  return <><Panel title="الصلاحيات والتصاريح المؤقتة" sub="طلبات الصلاحية مع سجل الموافقة ومدة الاستخدام"><Table headers={['الصلاحية','النطاق','الحالة','السبب','مقدم الطلب','المعتمد','الاستخدامات المتبقية','تنتهي']} rows={rows.map((row) => [row.permission, row.scope, <Status value={row.status}/>, text(row.reason), text(row.requester?.full_name), text(row.approver?.full_name), row.remaining_uses, date(row.expires_at)])}/>{rows.filter((row) => row.status === 'pending').map((row) => <div className="model-row-actions" key={row.id}><span>{row.permission} · {row.requester?.full_name}</span><button type="button" className="secondary-action" onClick={() => onDecision(row.id, true)}>موافقة</button><button type="button" className="secondary-action" onClick={() => onDecision(row.id, false)}>رفض</button></div>)}</Panel>
    {showCreate && <Modal title="طلب تصريح مؤقت" onClose={onClose}><div className="form-grid"><Field label="الصلاحية"><select value={form.permission} onChange={(event) => setForm((current) => ({ ...current, permission: event.target.value }))}><option value="settings.change">تعديل الإعدادات</option><option value="catalog.manage">إدارة الكتالوج</option><option value="inventory.adjust">تسوية المخزون</option><option value="finance.manage">إدارة المالية</option><option value="staff.manage">إدارة الموظفين</option></select></Field><Field label="النطاق"><select value={form.scope} onChange={(event) => setForm((current) => ({ ...current, scope: event.target.value }))}><option value="company">الشركة</option><option value="branch">الفرع</option></select></Field><Field label="سبب الطلب"><textarea value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}/></Field></div><button type="button" className="primary-action" disabled={!form.reason.trim()} onClick={onRequest}>إرسال الطلب <ShieldCheck size={16}/></button></Modal>}
  </>;
}

export function Audit({ rows }: { rows: any[] }) {
  return <Panel title="سجل النشاط والتدقيق" sub="تتبع العمليات المسجلة قبل وبعد التنفيذ"><Table headers={['العملية','الكيان','معرف السجل','المستخدم','قبل التعديل','بعد التعديل','التاريخ']} rows={rows.map((row) => [row.action, row.entity, text(row.entity_id), text(row.profiles?.full_name), <pre className="audit-json">{row.before_data ? JSON.stringify(row.before_data) : '—'}</pre>, <pre className="audit-json">{row.after_data ? JSON.stringify(row.after_data) : '—'}</pre>, date(row.created_at)])}/></Panel>;
}
