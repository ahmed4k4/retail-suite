'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Heart, Menu, Minus, Plus, Search, ShoppingBag, SlidersHorizontal, Sparkles, Truck, X } from 'lucide-react';

type Variant = { id: string; sku: string; size: string; color: string; colorCode?: string; available?: number; priceMinor?: number };
type Product = { id: string; code: string; name: string; category: string; priceMinor: number; compareAtMinor?: number; description: string; images: string[]; badge?: string; variants: Variant[] };
type CartLine = { product: Product; variant: Variant; quantity: number };

const money = (minor: number) => new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(minor / 100);
const photo = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
const previewProducts: Product[] = [
  { id:'p1', code:'BG-0142', name:'جاكيت جلد بقصّة عصرية', category:'جاكيتات', priceMinor:189900, compareAtMinor:229900, description:'قطعة أساسية بتفاصيل دقيقة وخامة تمنح الإطلالة حضورًا مختلفًا. تصميم عملي يناسب تنسيقات النهار والمساء.', images:[photo('photo-1551028719-00167b16eac5'),photo('photo-1529139574466-a303027c1d8b')], badge:'وصل حديثًا', variants:[{id:'v11',sku:'BG-0142-BLK-S',size:'S',color:'أسود',available:5},{id:'v12',sku:'BG-0142-BLK-M',size:'M',color:'أسود',available:8},{id:'v13',sku:'BG-0142-BLK-L',size:'L',color:'أسود',available:3}] },
  { id:'p2', code:'BG-0208', name:'قميص أبيض بقصّة واسعة', category:'قمصان', priceMinor:84900, description:'قميص بخطوط نظيفة وقصّة مريحة، سهل التنسيق مع القطع اليومية.', images:[photo('photo-1598033129183-c4f50c736f10'),photo('photo-1596755094514-f87e34085b2c')], badge:'الأكثر طلبًا', variants:[{id:'v21',sku:'BG-0208-WHT-S',size:'S',color:'أبيض',available:12},{id:'v22',sku:'BG-0208-WHT-M',size:'M',color:'أبيض',available:9},{id:'v23',sku:'BG-0208-WHT-L',size:'L',color:'أبيض',available:4}] },
  { id:'p3', code:'BG-0317', name:'إطلالة كاجوال متكاملة', category:'أطقم', priceMinor:149900, description:'تنسيق متوازن يجمع الراحة والأناقة، مناسب ليوم طويل وإطلالة مرتبة دون مجهود.', images:[photo('photo-1515886657613-9f3515b0c78f'),photo('photo-1483985988355-763728e1935b')], variants:[{id:'v31',sku:'BG-0317-BEI-M',size:'M',color:'بيج',available:5},{id:'v32',sku:'BG-0317-BEI-L',size:'L',color:'بيج',available:2}] },
  { id:'p4', code:'BG-0403', name:'بنطال بقصّة مستقيمة', category:'بناطيل', priceMinor:99900, description:'خطوط انسيابية وخصر مريح، قطعة متعددة الاستخدامات في خزانة الملابس.', images:[photo('photo-1506629905607-d9f3d7b0a7a8'),photo('photo-1503342217505-b0a15ec3261c')], variants:[{id:'v41',sku:'BG-0403-BLK-38',size:'38',color:'أسود',available:7},{id:'v42',sku:'BG-0403-BLK-40',size:'40',color:'أسود',available:5}] },
  { id:'p5', code:'BG-0521', name:'فستان يومي بانسيابية ناعمة', category:'فساتين', priceMinor:124900, description:'تصميم بسيط يبرز تفاصيل القَصّة مع حركة مريحة وخامة مناسبة للاستخدام اليومي.', images:[photo('photo-1539109136881-3be0616acf4b'),photo('photo-1485230895905-ec40ba36b9bc')], badge:'اختيارنا', variants:[{id:'v51',sku:'BG-0521-OLV-S',size:'S',color:'زيتي',available:3},{id:'v52',sku:'BG-0521-OLV-M',size:'M',color:'زيتي',available:6}] },
  { id:'p6', code:'BG-0624', name:'حقيبة يومية بخطوط بسيطة', category:'إكسسوارات', priceMinor:79900, description:'حجم عملي وتفاصيل هادئة تكمل اختياراتك اليومية.', images:[photo('photo-1584917865442-de89df76afd3'),photo('photo-1590874103328-eac38a683ce7')], variants:[{id:'v61',sku:'BG-0624-TAN-OS',size:'مقاس واحد',color:'جملي',available:4}] },
  { id:'p7', code:'BG-0710', name:'تيشيرت قطني أساسي', category:'تيشيرتات', priceMinor:49900, description:'خامة قطنية ناعمة وقصّة مريحة، أساس سهل لكل تنسيق.', images:[photo('photo-1521572163474-6864f9cf17ab'),photo('photo-1503342217505-b0a15ec3261c')], variants:[{id:'v71',sku:'BG-0710-WHT-M',size:'M',color:'أبيض',available:10},{id:'v72',sku:'BG-0710-WHT-L',size:'L',color:'أبيض',available:6}] },
  { id:'p8', code:'BG-0816', name:'معطف خفيف للموسم', category:'جاكيتات', priceMinor:219900, description:'طبقة خارجية خفيفة بتصميم أنيق وتفاصيل عملية.', images:[photo('photo-1548126032-079a0fb0099d'),photo('photo-1539533018447-63fcce2678e3')], badge:'كمية محدودة', variants:[{id:'v81',sku:'BG-0816-BRN-M',size:'M',color:'بني',available:2},{id:'v82',sku:'BG-0816-BRN-L',size:'L',color:'بني',available:3}] },
];
const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');

export default function Storefront() {
  const [products, setProducts] = useState<Product[]>(previewProducts);
  const [live, setLive] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('الكل');
  const [sort, setSort] = useState('featured');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [customer, setCustomer] = useState({ name:'', phone:'', governorate:'', address:'' });

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    fetch(`${api}/v1/store/catalog`, { signal: controller.signal, headers: { accept:'application/json' } })
      .then(async r => { if (!r.ok) throw new Error('catalog'); return r.json(); })
      .then(data => { if (Array.isArray(data.products)) { setProducts(data.products); setLive(true); } })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const visible = useMemo(() => {
    let rows = products.filter(p => `${p.name} ${p.code} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
    if (category === 'وصل حديثًا') rows = rows.filter(p => p.badge === 'وصل حديثًا' || p.badge === 'NEW');
    else if (category !== 'الكل') rows = rows.filter(p => p.category === category);
    if (sort === 'price-low') rows = [...rows].sort((a,b)=>a.priceMinor-b.priceMinor);
    if (sort === 'price-high') rows = [...rows].sort((a,b)=>b.priceMinor-a.priceMinor);
    return rows;
  }, [products, query, category, sort]);
  const categoryFilters = useMemo(() => ['الكل','وصل حديثًا', ...new Set(products.map(product => product.category).filter(Boolean))], [products]);
  const totalCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + (line.variant.priceMinor ?? line.product.priceMinor) * line.quantity, 0);
  const fmt = money;
  function openProduct(product: Product) { setSelected(product); setSelectedVariant(product.variants.find(v => (v.available ?? 0) > 0) || product.variants[0] || null); }
  function addToCart(product: Product, variant: Variant | null) {
    if (!variant) { setNotice('اختاري المقاس واللون أولًا'); return; }
    if (live && (variant.available ?? 0) <= 0) { setNotice('هذا الاختيار غير متوفر حاليًا'); return; }
    const existing = cart.find(x => x.variant.id === variant.id);
    if (live && existing && existing.quantity >= (variant.available ?? 0)) { setNotice('وصلتِ للحد المتاح من هذا المقاس'); return; }
    setCart(previous => existing
      ? previous.map(x => x.variant.id === variant.id ? { ...x, quantity: x.quantity + 1 } : x)
      : [...previous, { product, variant, quantity:1 }]);
    setSelected(null); setNotice('تمت إضافة القطعة إلى حقيبتك');
  }
  function updateQuantity(variantId: string, delta: number) {
    const line = cart.find(item => item.variant.id === variantId);
    if (!line) return;
    const next = Math.max(1, line.quantity + delta);
    if (live && next > (line.variant.available ?? 0)) { setNotice('الكمية المطلوبة تتجاوز المتاح في المخزون'); return; }
    setCart(previous => previous.map(item => item.variant.id === variantId ? { ...item, quantity:next } : item));
  }
  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    if (!customer.name.trim() || customer.phone.replace(/\D/g,'').length < 8 || !customer.address.trim()) { setNotice('أكملي الاسم ورقم الهاتف والعنوان'); return; }
    if (!api || !live) { setNotice('المتجر في وضع المعاينة. اربطي API والكتالوج الحقيقي لتفعيل الطلبات.'); return; }
    setBusy(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const response = await fetch(`${api}/v1/store/orders`, { method:'POST', headers:{'content-type':'application/json','Idempotency-Key':idempotencyKey}, body:JSON.stringify({ customer, items:cart.map(x=>({variantId:x.variant.id,quantity:x.quantity})), source: new URLSearchParams(location.search).get('utm_source') || 'direct', campaign:new URLSearchParams(location.search).get('utm_campaign') || undefined }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'تعذر تسجيل الطلب');
      setCart([]); setCheckoutOpen(false); setCartOpen(false);
      setNotice(`تم تسجيل طلبك برقم ${data.orderNo}. سنتواصل معك لتأكيد التفاصيل.`);
      if (data.whatsappUrl) window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'حدث خطأ أثناء إرسال الطلب'); }
    finally { setBusy(false); }
  }

  return <main className="fashion-site" dir="rtl">
    <div className="announcement"><span>توصيل لجميع المحافظات</span><i /> <span>استبدال سهل خلال المدة المحددة</span><i /> <span>اختيارات الموسم وصلت الآن</span></div>
    <header className="site-header">
      <button className="icon-button mobile-only" aria-label="القائمة" onClick={()=>setMobileMenu(v=>!v)}><Menu size={21}/></button>
      <a className="brand-lockup" href="#top"><img src="/brand/logo-black.png" alt="BIGGEST"/><span>BIGGEST</span></a>
      <nav className={`main-nav ${mobileMenu?'open':''}`}>
        <a href="#new" onClick={()=>{setCategory('وصل حديثًا');setMobileMenu(false)}}>وصل حديثًا</a>
        <a href="#shop" onClick={()=>{setCategory('الكل');setMobileMenu(false)}}>تسوق الكل</a>
        <a href="#shop" onClick={()=>{setCategory('جاكيتات');setMobileMenu(false)}}>الملابس</a>
        <a href="#story">قصتنا</a>
        <a href="#footer">تواصل معنا</a>
      </nav>
      <div className="header-actions">
        <label className="header-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن قطعة أو كود" aria-label="بحث المنتجات"/></label>
        <button className="icon-button wishlist-action" aria-label="المفضلة" onClick={()=>{setCategory('الكل');setNotice(wishlist.length?`لديك ${wishlist.length} قطعة في المفضلة`:'قائمة المفضلة فارغة')}}><Heart size={20}/><small>{wishlist.length}</small></button>
        <button className="icon-button bag-action" aria-label="حقيبة التسوق" onClick={()=>setCartOpen(true)}><ShoppingBag size={20}/><small>{totalCount}</small></button>
      </div>
    </header>

    <section className="hero-editorial" id="top">
      <div className="hero-copy"><span className="eyebrow"><Sparkles size={13}/> THE NEW EDITION · 2026</span><h1>أسلوبك.<br/><em>قواعدك.</em></h1><p>اختيارات مدروسة، تفاصيل تحكي عنك، وقطع تكمّل يومك من أول لحظة لآخره.</p><div className="hero-ctas"><a className="button-dark" href="#shop" onClick={()=>setCategory('الكل')}>اكتشفي المجموعة <ArrowLeft size={16}/></a><a className="text-link" href="#story">اكتشفي BIGGEST</a></div><div className="hero-index"><b>01</b><span/> <small>NEW SEASON / EVERYDAY ICONS</small></div></div>
      <div className="hero-visual"><img src={photo('photo-1529139574466-a303027c1d8b',1500)} alt="إطلالة من مجموعة BIGGEST"/><div className="hero-caption"><small>THE ART OF EVERYDAY</small><strong>Wear it your way.</strong></div><span className="hero-stamp">B / 26</span></div>
    </section>

    <section className="promise-strip"><div><Truck size={18}/><span><b>توصيل لكل مصر</b><small>تابعي طلبك بسهولة</small></span></div><div><Check size={18}/><span><b>اختيارات بعناية</b><small>تفاصيل وجودة نهتم بها</small></span></div><div><ShoppingBag size={18}/><span><b>تجربة تسوق سهلة</b><small>مقاسات وألوان واضحة</small></span></div></section>

    <section className="category-section" id="new"><div className="section-heading"><div><span className="eyebrow">FIND YOUR LOOK</span><h2>ابدئي من هنا</h2></div><p>اختاري الفئة الأقرب لأسلوبك</p></div><div className="category-tiles">
      {[['جاكيتات','photo-1548126032-079a0fb0099d'],['قمصان','photo-1598033129183-c4f50c736f10'],['فساتين','photo-1539109136881-3be0616acf4b'],['إكسسوارات','photo-1584917865442-de89df76afd3']].map(([label,img],i)=><button className="category-tile" key={label} onClick={()=>{setCategory(label);document.getElementById('shop')?.scrollIntoView({behavior:'smooth'})}}><img src={photo(img,700)} alt=""/><span><small>0{i+1} / COLLECTION</small><b>{label}</b><ArrowLeft size={17}/></span></button>)}
    </div></section>

    <section className="shop-section" id="shop"><div className="section-heading shop-heading"><div><span className="eyebrow">CURATED FOR YOUR DAYS</span><h2>قطع تستحق مكانًا في خزانتك</h2><p>اكتشفي التفاصيل، اختاري المقاس، وكمّلي إطلالتك.</p></div><div className="sort-control"><SlidersHorizontal size={17}/><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="ترتيب المنتجات"><option value="featured">ترتيب مقترح</option><option value="price-low">السعر: الأقل أولًا</option><option value="price-high">السعر: الأعلى أولًا</option></select><ChevronDown size={14}/></div></div>
      <div className="category-pills">{categoryFilters.map(item=><button key={item} className={category===item?'selected':''} onClick={()=>setCategory(item)}>{item}</button>)}</div>
      <div className="results-line"><span>{visible.length} قطعة</span>{query&&<button onClick={()=>setQuery('')}>مسح البحث <X size={13}/></button>}<span className="catalogue-state">{live?'الكتالوج مباشر':'معاينة تصميم · بيانات المنتجات تجريبية'}</span></div>
      <div className="product-grid">{visible.map((product,index)=><motion.article className="product-card" key={product.id} initial={{opacity:0,y:16}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.35,delay:(index%4)*.045}}>
        <button className="product-photo" onClick={()=>openProduct(product)}><img src={product.images[0]} alt={product.name} loading="lazy"/><span className="product-code">{product.code}</span>{product.badge&&<span className="product-badge">{product.badge}</span>}<span className="quick-view">عرض التفاصيل <ArrowLeft size={14}/></span></button>
        <button className={`wish-button ${wishlist.includes(product.id)?'active':''}`} aria-label="إضافة للمفضلة" onClick={()=>setWishlist(v=>v.includes(product.id)?v.filter(id=>id!==product.id):[...v,product.id])}><Heart size={18} fill={wishlist.includes(product.id)?'currentColor':'none'}/></button>
        <button className="product-title" onClick={()=>openProduct(product)}>{product.name}</button><div className="product-meta"><b>{fmt(product.priceMinor)}</b>{product.compareAtMinor&&<del>{fmt(product.compareAtMinor)}</del>}<span>{product.variants.length} اختيارات</span></div>
        <div className="product-swatches">{[...new Set(product.variants.map(v=>v.color))].slice(0,4).map(c=><i key={c} title={c}/>)}</div>
      </motion.article>)}</div>
      {!visible.length&&<div className="empty-state"><Search size={24}/><b>لا توجد نتائج مطابقة</b><span>جرّبي كلمة بحث أخرى أو اختاري فئة مختلفة.</span><button onClick={()=>{setQuery('');setCategory('الكل')}}>عرض كل المنتجات</button></div>}
    </section>

    <section className="story-banner" id="story"><div className="story-image"><img src={photo('photo-1483985988355-763728e1935b',1200)} alt="اختيارات BIGGEST اليومية"/></div><div className="story-copy"><span className="eyebrow">A LITTLE MORE YOU</span><h2>مش مجرد قطعة جديدة.<br/><em>دي طريقتك في التعبير.</em></h2><p>في BIGGEST بنختار قطع تجمع بين البساطة والحضور. ملابس تتحرك مع يومك، وتسيب لك المساحة تكوني أنتِ.</p><a className="button-light" href="#shop">تصفحي المجموعة <ArrowLeft size={16}/></a></div></section>

    <section className="newsletter"><span className="eyebrow">STAY IN THE LOOP</span><h2>كوني أول من يعرف</h2><p>تابعي الجديد والمجموعات القادمة والعروض الموسمية.</p><a className="button-dark" href="https://www.instagram.com/" target="_blank" rel="noreferrer">تابعينا على إنستجرام <ArrowLeft size={16}/></a></section>
    <footer className="store-footer" id="footer"><div className="footer-brand"><img src="/brand/logo-white.png" alt="BIGGEST"/><p>اختيارات أقرب لأسلوبك، كل يوم.</p></div><div><b>تسوق</b><a href="#shop">كل المنتجات</a><a href="#new">وصل حديثًا</a><a href="#shop">الأكثر طلبًا</a></div><div><b>خدمة العملاء</b><a href="#footer">الشحن والتوصيل</a><a href="#footer">الاستبدال والاسترجاع</a><a href="#footer">تواصل معنا</a></div><div><b>تابعينا</b><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a><a href="https://www.facebook.com/" target="_blank" rel="noreferrer">Facebook</a><small>© BIGGEST 2026</small></div></footer>

    <AnimatePresence>{selected&&<motion.div className="overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><motion.div className="product-modal" initial={{y:22,opacity:0}} animate={{y:0,opacity:1}} exit={{y:20,opacity:0}}><button className="close-button" onClick={()=>setSelected(null)}><X/></button><div className="modal-gallery"><img src={selected.images[0]} alt={selected.name}/>{selected.images[1]&&<img src={selected.images[1]} alt={selected.name}/>}</div><div className="modal-detail"><span className="eyebrow">{selected.code} · BIGGEST EDITION</span><h2>{selected.name}</h2><b className="modal-price">{fmt(selected.priceMinor)}</b><p>{selected.description}</p><div className="option-title"><b>اختاري اللون</b><span>{selectedVariant?.color||'—'}</span></div><div className="color-options">{[...new Set(selected.variants.map(v=>v.color))].map(c=><button key={c} className={selectedVariant?.color===c?'active':''} onClick={()=>setSelectedVariant(selected.variants.find(v=>v.color===c)||null)}>{c}</button>)}</div><div className="option-title"><b>اختاري المقاس</b><a href="#size-guide" onClick={e=>{e.preventDefault();setNotice('دليل المقاسات: اختاري المقاس المعتاد، ويمكنك التواصل معنا للمساعدة.')}}>دليل المقاسات</a></div><div className="size-options">{selected.variants.filter(v=>!selectedVariant||v.color===selectedVariant.color).map(v=><button key={v.id} className={`${selectedVariant?.id===v.id?'active':''} ${(live&&(v.available??0)<=0)?'disabled':''}`} disabled={live&&(v.available??0)<=0} onClick={()=>setSelectedVariant(v)}>{v.size}</button>)}</div><div className="stock-note">{live?(selectedVariant?.available?`متاح · ${selectedVariant.available} قطعة`:'غير متوفر'): 'التوفر الفعلي يظهر بعد ربط مخزون المتجر'}</div><button className="button-dark full-button" onClick={()=>addToCart(selected,selectedVariant)}>أضيفي إلى الحقيبة <ShoppingBag size={17}/></button><small className="fine-print">قد تختلف الألوان قليلًا حسب إعدادات الشاشة.</small></div></motion.div></motion.div>}</AnimatePresence>

    <AnimatePresence>{cartOpen&&<motion.div className="overlay drawer-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)setCartOpen(false)}}><motion.aside className="cart-drawer" initial={{x:420}} animate={{x:0}} exit={{x:420}}><div className="drawer-head"><div><small>YOUR SELECTION</small><h2>حقيبة التسوق ({totalCount})</h2></div><button className="close-button" onClick={()=>setCartOpen(false)}><X/></button></div>{cart.length?<><div className="cart-lines">{cart.map(line=><div className="cart-line" key={line.variant.id}><img src={line.product.images[0]} alt=""/><div className="cart-line-info"><b>{line.product.name}</b><small>{line.variant.color} · {line.variant.size}</small><strong>{fmt((line.variant.priceMinor??line.product.priceMinor)*line.quantity)}</strong><div className="quantity-control"><button onClick={()=>updateQuantity(line.variant.id,-1)}><Minus size={13}/></button><span>{line.quantity}</span><button onClick={()=>updateQuantity(line.variant.id,1)}><Plus size={13}/></button></div></div><button className="remove-line" onClick={()=>setCart(v=>v.filter(x=>x.variant.id!==line.variant.id))}>إزالة</button></div>)}</div><div className="drawer-total"><div><span>الإجمالي</span><b>{fmt(total)}</b></div><small>الشحن وأي رسوم إضافية يتم تأكيدها مع خدمة العملاء.</small><button className="button-dark full-button" onClick={()=>{setCartOpen(false);setCheckoutOpen(true)}}>إتمام الطلب <ArrowLeft size={16}/></button></div></>:<div className="cart-empty"><ShoppingBag size={34}/><b>حقيبتك لسه مستنياكي</b><p>اختاري القطع اللي عجبتك وهنجمعهالك هنا.</p><button className="button-dark" onClick={()=>setCartOpen(false)}>ابدئي التسوق</button></div>}</motion.aside></motion.div>}</AnimatePresence>

    <AnimatePresence>{checkoutOpen&&<motion.div className="overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)setCheckoutOpen(false)}}><motion.form className="checkout-modal" onSubmit={submitOrder} initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:20,opacity:0}}><button type="button" className="close-button" onClick={()=>setCheckoutOpen(false)}><X/></button><span className="eyebrow">ALMOST YOURS</span><h2>بيانات التوصيل</h2><p>اكتبي بياناتك وسنتواصل معك لتأكيد الطلب والدفع.</p><label>الاسم بالكامل<input required value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})} placeholder="الاسم كما تحبين أن نناديك"/></label><label>رقم الموبايل<input required inputMode="tel" value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})} placeholder="01xxxxxxxxx"/></label><label>المحافظة<input value={customer.governorate} onChange={e=>setCustomer({...customer,governorate:e.target.value})} placeholder="المحافظة"/></label><label>العنوان بالتفصيل<textarea required value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})} placeholder="المنطقة، الشارع، رقم العقار"/></label><div className="checkout-total"><span>إجمالي المنتجات</span><b>{fmt(total)}</b></div>{!live&&<div className="preview-warning">هذه معاينة للتصميم. لن يتم إرسال أو حفظ طلب حتى يتم ربط المتجر بالكتالوج والخادم الفعلي.</div>}<button className="button-dark full-button" type="submit" disabled={busy}>{busy?'جارٍ تسجيل الطلب…':'تأكيد الطلب'} <ArrowLeft size={16}/></button></motion.form></motion.div>}</AnimatePresence>
    <AnimatePresence>{notice&&<motion.div className="toast" initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0,y:14}}>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></motion.div>}</AnimatePresence>
    <a className="floating-bag" href="#shop" onClick={e=>{e.preventDefault();setCartOpen(true)}}><ShoppingBag size={18}/><span>{totalCount}</span></a>
  </main>;
}
