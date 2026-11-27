'use client';
import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useCatalog } from '@/lib/use-catalog';
import { ProductCard } from './product-card';

export function CatalogView({ title = 'كل القطع', subtitle = 'اكتشفي اختيارات الموسم من BIGGEST.', initialCategory = '', initialQuery = '', mode = 'all' }: { title?: string; subtitle?: string; initialCategory?: string; initialQuery?: string; mode?: 'all'|'new' }) {
  const { products, live, loading, error } = useCatalog();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState('featured');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const categories = ['الكل', ...Array.from(new Set(products.map(p => p.category)))];
  const visible = useMemo(() => {
    let rows = products.filter(p => `${p.name} ${p.code} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
    if (category && category !== 'الكل') rows = rows.filter(p => p.category === category || (category === 'ملابس' && !['إكسسوارات','اكسسوارات'].includes(p.category)));
    if (mode === 'new') rows = rows.filter(p => p.badge === 'وصل حديثًا' || p.badge === 'NEW');
    if (minPrice) rows = rows.filter(p => p.priceMinor >= Number(minPrice) * 100);
    if (maxPrice) rows = rows.filter(p => p.priceMinor <= Number(maxPrice) * 100);
    if (sort === 'price-low') rows = [...rows].sort((a,b) => a.priceMinor - b.priceMinor);
    if (sort === 'price-high') rows = [...rows].sort((a,b) => b.priceMinor - a.priceMinor);
    if (sort === 'name') rows = [...rows].sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    return rows;
  }, [products, query, category, mode, minPrice, maxPrice, sort]);
  return <main className="catalog-page" dir="rtl">
    <div className="catalog-breadcrumb"><a href="/">الرئيسية</a><span>/</span><span>{title}</span></div>
    <section className="catalog-heading"><div><span className="fashion-kicker">THE BIGGEST COLLECTION</span><h1>{title}</h1><p>{subtitle}</p></div><div className="catalog-heading-note"><b>{String(visible.length).padStart(2,'0')}</b><span>قطعة مختارة</span></div></section>
    <div className="catalog-toolbar"><div className="catalog-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحثي بالاسم أو كود الموديل"/></div><label className="catalog-select"><SlidersHorizontal size={16}/><select value={sort} onChange={e => setSort(e.target.value)}><option value="featured">ترتيب مقترح</option><option value="price-low">السعر: الأقل أولًا</option><option value="price-high">السعر: الأعلى أولًا</option><option value="name">الاسم</option></select></label></div>
    <div className="catalog-layout"><aside className="catalog-filters"><h3>تصفية المنتجات</h3><div className="filter-group"><b>التصنيف</b>{categories.map(c => <button className={(category || 'الكل') === c ? 'active' : ''} key={c} onClick={() => setCategory(c === 'الكل' ? '' : c)}>{c}</button>)}</div><div className="filter-group"><b>السعر (جنيه)</b><div className="price-range"><input type="number" min="0" placeholder="من" value={minPrice} onChange={e => setMinPrice(e.target.value)}/><input type="number" min="0" placeholder="إلى" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}/></div></div><button className="filter-reset" onClick={() => { setQuery(''); setCategory(''); setMinPrice(''); setMaxPrice(''); setSort('featured'); }}>مسح التصفية</button></aside>
      <section className="catalog-results"><div className="catalog-results-top"><span>{visible.length} نتيجة</span><span className={live ? 'catalog-live' : 'catalog-preview'}>{live ? 'الكتالوج متصل' : 'وضع المعاينة · بيانات استرشادية'}</span></div>
        {loading && <div className="catalog-loading">جارٍ تحديث الكتالوج…</div>}
        {!live && error && <div className="catalog-notice">{error} المنتجات الظاهرة للعرض فقط ولن يتم تسجيل طلب حقيقي قبل ربط API والمخزون.</div>}
        {visible.length ? <div className="fashion-product-grid">{visible.map((p,i) => <ProductCard key={p.id} product={p} index={i}/>)}</div> : <div className="catalog-empty"><Search size={28}/><b>لم نعثر على نتائج</b><p>غيّري كلمات البحث أو أزيلي بعض الفلاتر.</p><button onClick={() => { setQuery(''); setCategory(''); }}>عرض كل المنتجات</button></div>}
      </section>
    </div>
  </main>;
}
