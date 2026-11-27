'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { useCatalog } from '@/lib/use-catalog';
import { money } from '@/lib/catalog';
import { useStore } from '@/components/store-provider';
import { ProductCard } from '@/components/product-card';

export function ProductDetail({ slug }: { slug: string }) {
  const { products, live, loading } = useCatalog();
  const product = products.find(p => p.id === decodeURIComponent(slug) || p.code === decodeURIComponent(slug));
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const { addToCart, wishlist, toggleWishlist } = useStore();
  const variants = product?.variants || [];
  const selected = variants.find(v => v.id === variantId) || variants.find(v => (v.available ?? 0) > 0) || variants[0];
  const colors = useMemo(() => Array.from(new Set(variants.map(v => v.color))), [variants]);
  useEffect(() => { if (selected && !variantId) setVariantId(selected.id); }, [selected, variantId]);
  if (loading && !product) return <main className="content-page"><div className="content-loading">جارٍ تحميل تفاصيل القطعة…</div></main>;
  if (!product) return <main className="content-page"><div className="catalog-empty"><h1>القطعة غير موجودة</h1><p>قد تكون القطعة انتهت أو تغير رابطها.</p><Link className="fashion-button dark" href="/shop">العودة للتسوق <ArrowLeft size={16}/></Link></div></main>;
  const saved = wishlist.includes(product.id);
  const availableColors = colors.filter(color => variants.some(v => v.color === color));
  const currentColor = selected?.color || availableColors[0];
  const sizes = variants.filter(v => !currentColor || v.color === currentColor);
  const related = products.filter(p => p.id !== product.id && p.category === product.category).slice(0, 4);
  function chooseColor(color: string) { const match = variants.find(v => v.color === color && (v.available === undefined || v.available > 0)) || variants.find(v => v.color === color); if (match) { setVariantId(match.id); setQuantity(1); } }
  function handleAdd() { if (!selected) { setNotice('هذا المنتج لا يحتوي على خيارات شراء متاحة.'); return; } const result = addToCart(product, selected, quantity); setNotice(result.ok ? 'تمت إضافة القطعة إلى حقيبة التسوق.' : result.message || 'تعذر إضافة القطعة.'); }
  return <main className="product-detail-page" dir="rtl">
    <div className="catalog-breadcrumb"><Link href="/">الرئيسية</Link><span>/</span><Link href="/shop">المنتجات</Link><span>/</span><span>{product.name}</span></div>
    {!live && <div className="catalog-notice">بيانات معاينة فقط. تفعيل الشراء الحقيقي يتطلب توصيل API ومخزون المتجر.</div>}
    <div className="product-detail-layout"><div className="product-detail-gallery"><div className="product-thumbs">{product.images.map((src,i)=><button key={src} className={imageIndex===i?'active':''} onClick={()=>setImageIndex(i)}><img src={src} alt={`${product.name} ${i+1}`}/></button>)}</div><div className="product-main-image"><img src={product.images[imageIndex] || product.images[0]} alt={product.name}/><span>{product.badge || 'BIGGEST COLLECTION'}</span></div></div>
      <section className="product-detail-info"><span className="fashion-kicker">{product.category} · {product.code}</span><h1>{product.name}</h1><div className="detail-price"><b>{money(selected?.priceMinor ?? product.priceMinor)}</b>{product.compareAtMinor && <del>{money(product.compareAtMinor)}</del>}</div><p className="detail-description">{product.description || 'قطعة مختارة بعناية لتكون جزءًا من إطلالتك اليومية.'}</p>
        <div className="detail-option-head"><b>اللون</b><span>{currentColor}</span></div><div className="detail-colors">{availableColors.map(color => <button key={color} onClick={() => chooseColor(color)} className={currentColor===color?'active':''}>{color}</button>)}</div>
        <div className="detail-option-head"><b>المقاس</b><Link href="/size-guide">دليل المقاسات</Link></div><div className="detail-sizes">{sizes.map(v => <button key={v.id} onClick={() => {setVariantId(v.id);setQuantity(1)}} className={`${selected?.id===v.id?'active':''} ${(live && (v.available||0)<=0)?'out':''}`} disabled={live && (v.available||0)<=0}>{v.size}</button>)}</div>
        <div className="detail-stock">{selected ? live ? (selected.available ? `متاح · ${selected.available} قطعة` : 'غير متوفر') : 'تظهر الكمية الفعلية بعد ربط المخزون' : 'غير متاح حاليًا'}</div>
        <div className="detail-buy-row"><div className="detail-quantity"><button onClick={()=>setQuantity(q=>Math.max(1,q-1))}><Minus size={15}/></button><b>{quantity}</b><button onClick={()=>setQuantity(q=>Math.min(selected?.available ?? 10,q+1))} disabled={selected?.available!==undefined && quantity>=selected.available}><Plus size={15}/></button></div><button className="fashion-button dark" onClick={handleAdd} disabled={!selected || (live && (selected.available||0)<=0)}>أضيفي إلى الحقيبة <ArrowLeft size={16}/></button><button className={`detail-save ${saved?'active':''}`} onClick={()=>toggleWishlist(product.id)} aria-label="المفضلة"><Heart fill={saved?'currentColor':'none'}/></button></div>
        {notice && <div className="detail-notice">{notice}</div>}
        <div className="product-service-lines"><div><Truck/><span><b>التوصيل إلى جميع المحافظات</b><small>تُحدد التكلفة والمدة عند تأكيد الطلب.</small></span></div><div><ShieldCheck/><span><b>اختاري المقاس بعناية</b><small>راجعي دليل المقاسات قبل إتمام الطلب.</small></span></div></div>
        <div className="product-extra"><details open><summary>تفاصيل القطعة</summary><p>{product.description}</p><p>رقم الموديل: {product.code}</p></details><details><summary>الشحن والاستبدال</summary><p>يمكنك مراجعة سياسة الشحن والاستبدال من <Link href="/shipping-returns">هذه الصفحة</Link>.</p></details></div>
      </section></div>
    {related.length>0 && <section className="related-products"><div className="section-heading-pro"><div><span className="fashion-kicker">YOU MAY ALSO LIKE</span><h2>قطع قد تعجبك</h2></div><Link href="/shop">كل المنتجات <ArrowLeft size={16}/></Link></div><div className="fashion-product-grid">{related.map((p,i)=><ProductCard key={p.id} product={p} index={i}/>)}</div></section>}
  </main>;
}
