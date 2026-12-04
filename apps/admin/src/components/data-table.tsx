'use client';

// One table for the whole admin: server-side pagination / search / filters / sorting (PostgREST range + count),
// selectable rows with bulk actions, CSV export of the filtered result, and explicit loading / empty / error states.
// On phones the same table renders as stacked cards (see .srv-table in globals.css).

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, RefreshCw, Search, X } from 'lucide-react';

export type Col<T = any> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** database column to sort by; omit for non-sortable columns */
  sort?: string;
  /** plain-text value used for CSV export; columns without it are skipped */
  exportValue?: (row: T) => string | number | null | undefined;
};

export type FilterDef = {
  key: string;
  label: string;
  kind: 'select' | 'text' | 'date_from' | 'date_to';
  column: string;
  options?: { value: string; label: string }[];
};

export type BulkAction<T = any> = { label: string; run: (rows: T[]) => Promise<void> | void; danger?: boolean };

type Props<T> = {
  db: any;
  table: string;
  select: string;
  columns: Col<T>[];
  /** fixed server-side conditions, e.g. [['company_id','eq',id]] */
  base?: [string, 'eq' | 'neq' | 'is' | 'gte' | 'lte' | 'in', unknown][];
  filters?: FilterDef[];
  /** own-table text columns searched with ilike */
  searchColumns?: string[];
  searchPlaceholder?: string;
  defaultSort: { column: string; asc: boolean };
  pageSizes?: number[];
  rowKey?: (row: T) => string;
  onRowClick?: (row: T) => void;
  refreshKey?: number;
  emptyTitle?: string;
  emptyHint?: string;
  exportName?: string;
  canExport?: boolean;
  bulkActions?: BulkAction<T>[];
  toolbar?: ReactNode;
  rowClassName?: (row: T) => string | undefined;
};

const startOfDay = (value: string) => new Date(`${value}T00:00:00`).toISOString();
const nextDay = (value: string) => { const d = new Date(`${value}T00:00:00`); d.setDate(d.getDate() + 1); return d.toISOString(); };
const safeSearch = (value: string) => value.replace(/[%,()*\\]/g, ' ').trim();
const csvCell = (value: unknown) => { const s = value == null ? '' : String(value); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function pageWindow(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const from = Math.max(2, current - 1);
  const to = Math.min(total - 1, current + 1);
  if (from > 2) out.push('…');
  for (let p = from; p <= to; p += 1) out.push(p);
  if (to < total - 1) out.push('…');
  out.push(total);
  return out;
}

export default function ServerTable<T extends Record<string, any>>(props: Props<T>) {
  const {
    db, table, select, columns, base = [], filters = [], searchColumns = [], searchPlaceholder = 'بحث…', defaultSort,
    pageSizes = [10, 25, 50, 100], rowKey, onRowClick, refreshKey = 0, emptyTitle = 'لا توجد سجلات مطابقة',
    emptyHint = 'غيّر البحث أو الفلاتر، أو أضف أول سجل.', exportName = 'export', canExport = false, bulkActions = [], toolbar, rowClassName,
  } = props;

  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizes[1] ?? pageSizes[0]);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState(defaultSort);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Record<string, T>>({});
  const [exporting, setExporting] = useState(false);
  const [reload, setReload] = useState(0);
  const requestId = useRef(0);
  const baseKey = JSON.stringify(base);

  useEffect(() => { const t = window.setTimeout(() => setDebounced(safeSearch(search)), 300); return () => window.clearTimeout(t); }, [search]);
  useEffect(() => { setPage(1); }, [debounced, values, sort, pageSize, baseKey, table]);

  const build = useCallback((withCount: boolean) => {
    let q = db.from(table).select(select, withCount ? { count: 'exact' } : undefined);
    for (const [column, op, value] of base) q = (q as any)[op](column, value);
    for (const f of filters) {
      const v = values[f.key];
      if (!v) continue;
      if (f.kind === 'select') q = q.eq(f.column, v);
      else if (f.kind === 'text') q = q.ilike(f.column, `%${safeSearch(v)}%`);
      else if (f.kind === 'date_from') q = q.gte(f.column, startOfDay(v));
      else if (f.kind === 'date_to') q = q.lt(f.column, nextDay(v));
    }
    if (debounced && searchColumns.length) q = q.or(searchColumns.map((c) => `${c}.ilike.%${debounced}%`).join(','));
    return q.order(sort.column, { ascending: sort.asc });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, table, select, baseKey, values, debounced, sort, filters, searchColumns]);

  useEffect(() => {
    if (!db) return;
    const id = ++requestId.current;
    setLoading(true); setError('');
    const from = (page - 1) * pageSize;
    build(true).range(from, from + pageSize - 1).then((res: any) => {
      if (id !== requestId.current) return;
      if (res.error) { setError(res.error.message || 'تعذر تحميل البيانات'); setRows([]); setTotal(0); }
      else {
        setRows(res.data || []); setTotal(res.count ?? 0);
        // a deleted last page after filtering: go back to the last valid one
        const pages = Math.max(1, Math.ceil((res.count ?? 0) / pageSize));
        if (page > pages) setPage(pages);
      }
      setLoading(false);
    });
  }, [db, build, page, pageSize, refreshKey, reload]);

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const keyOf = useCallback((row: T) => (rowKey ? rowKey(row) : String(row.id)), [rowKey]);
  const selectedRows = useMemo(() => Object.values(selected), [selected]);
  const allOnPage = rows.length > 0 && rows.every((r) => selected[keyOf(r)]);
  const activeFilters = Object.values(values).some(Boolean) || !!search;

  const toggleAll = () => setSelected((prev) => {
    const next = { ...prev };
    if (allOnPage) rows.forEach((r) => delete next[keyOf(r)]); else rows.forEach((r) => { next[keyOf(r)] = r; });
    return next;
  });
  const toggleOne = (row: T) => setSelected((prev) => { const next = { ...prev }; const k = keyOf(row); if (next[k]) delete next[k]; else next[k] = row; return next; });

  async function exportCsv() {
    setExporting(true);
    try {
      const exportable = columns.filter((c) => c.exportValue);
      const lines = [exportable.map((c) => csvCell(c.header)).join(',')];
      const chunk = 1000; const cap = 10000;
      for (let from = 0; from < cap; from += chunk) {
        const res: any = await build(false).range(from, from + chunk - 1);
        if (res.error) throw new Error(res.error.message);
        for (const row of res.data || []) lines.push(exportable.map((c) => csvCell(c.exportValue!(row))).join(','));
        if (!res.data || res.data.length < chunk) break;
      }
      const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `${exportName}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) { setError(e?.message || 'فشل التصدير'); } finally { setExporting(false); }
  }

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="srv-table-wrap">
      <div className="srv-toolbar">
        {searchColumns.length > 0 && (
          <label className="table-search"><Search size={14} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={searchPlaceholder} aria-label="بحث" />
            {search && <button type="button" className="srv-clear" onClick={() => setSearch('')} aria-label="مسح البحث"><X size={13} /></button>}
          </label>
        )}
        {filters.map((f) => (
          <label key={f.key} className="srv-filter"><span>{f.label}</span>
            {f.kind === 'select' ? (
              <select value={values[f.key] || ''} onChange={(e) => setValues((p) => ({ ...p, [f.key]: e.target.value }))}>
                <option value="">الكل</option>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input type={f.kind === 'text' ? 'text' : 'date'} value={values[f.key] || ''} onChange={(e) => setValues((p) => ({ ...p, [f.key]: e.target.value }))} />
            )}
          </label>
        ))}
        {activeFilters && <button type="button" className="secondary-action srv-reset" onClick={() => { setValues({}); setSearch(''); }}>إعادة ضبط الفلاتر</button>}
        <span className="srv-spacer" />
        {toolbar}
        <button type="button" className="secondary-action" onClick={() => setReload((n) => n + 1)} disabled={loading} aria-label="تحديث"><RefreshCw size={14} /></button>
        {canExport && <button type="button" className="secondary-action" onClick={exportCsv} disabled={exporting || total === 0}><Download size={14} /> {exporting ? 'جارٍ التصدير…' : 'تصدير CSV'}</button>}
      </div>

      {selectedRows.length > 0 && bulkActions.length > 0 && (
        <div className="srv-bulk"><b>{selectedRows.length} محدد</b>
          {bulkActions.map((a) => <button key={a.label} type="button" className={a.danger ? 'table-action danger' : 'table-action'} onClick={async () => { await a.run(selectedRows); setSelected({}); setReload((n) => n + 1); }}>{a.label}</button>)}
          <button type="button" className="table-action" onClick={() => setSelected({})}>إلغاء التحديد</button>
        </div>
      )}

      {error && <div className="inline-error" role="alert">{error} <button type="button" className="table-action" onClick={() => setReload((n) => n + 1)}>إعادة المحاولة</button></div>}

      <div className={`table-scroll srv-table ${loading ? 'is-loading' : ''}`}>
        <table className="pro-table">
          <thead><tr>
            {bulkActions.length > 0 && <th className="srv-check"><input type="checkbox" checked={allOnPage} onChange={toggleAll} aria-label="تحديد الكل" /></th>}
            {columns.map((c) => (
              <th key={c.key} aria-sort={c.sort && sort.column === c.sort ? (sort.asc ? 'ascending' : 'descending') : undefined}>
                {c.sort ? <button type="button" className="srv-sort" onClick={() => setSort((s) => ({ column: c.sort!, asc: s.column === c.sort ? !s.asc : true }))}>{c.header}{sort.column === c.sort ? (sort.asc ? ' ▲' : ' ▼') : ''}</button> : c.header}
              </th>
            ))}
          </tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={keyOf(row)} className={`${onRowClick ? 'srv-clickable' : ''} ${rowClassName?.(row) || ''}`} onClick={onRowClick ? () => onRowClick(row) : undefined}>
                {bulkActions.length > 0 && <td className="srv-check" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={!!selected[keyOf(row)]} onChange={() => toggleOne(row)} aria-label="تحديد السجل" /></td>}
                {columns.map((c) => <td key={c.key} data-label={c.header}>{c.render(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !error && rows.length === 0 && <div className="empty-row"><b>{emptyTitle}</b><small>{emptyHint}</small></div>}
        {loading && rows.length === 0 && <div className="loading-line"><span />جارٍ التحميل…</div>}
      </div>

      <div className="srv-pager">
        <small>{total === 0 ? 'لا توجد سجلات' : `عرض ${from.toLocaleString('ar-EG')}–${to.toLocaleString('ar-EG')} من ${total.toLocaleString('ar-EG')} · صفحة ${page.toLocaleString('ar-EG')} من ${pages.toLocaleString('ar-EG')}`}</small>
        <div className="srv-pages">
          <button type="button" className="table-action" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} aria-label="السابق"><ChevronRight size={14} /> السابق</button>
          {pageWindow(page, pages).map((p, i) => p === '…' ? <span key={`g${i}`} className="srv-gap">…</span> : (
            <button key={p} type="button" className={`table-action ${p === page ? 'active' : ''}`} aria-current={p === page ? 'page' : undefined} disabled={loading} onClick={() => setPage(p)}>{p.toLocaleString('ar-EG')}</button>
          ))}
          <button type="button" className="table-action" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)} aria-label="التالي">التالي <ChevronLeft size={14} /></button>
        </div>
        <label className="srv-size"><span>في الصفحة</span>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>{pageSizes.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        </label>
      </div>
    </div>
  );
}
