'use client';
import Link from 'next/link';
import { ArrowLeft, ArrowUpLeft, Sparkles, Truck, RotateCcw, ShieldCheck } from 'lucide-react';
import { useCatalog } from '@/lib/use-catalog';
import { ProductCard } from '@/components/product-card';
import { photo } from '@/lib/catalog';

const collections = [
  { name: 'الفساتين', href: '/collections/dresses', image: photo('photo-1539109136881-3be0616acf4b', 900), label: 'EASY ELEGANCE' },
  { name: 'الجاكيتات', href: '/collections/jackets', image: photo('photo-1548126032-079a0fb0099d', 900), label: 'LAYER YOUR LOOK' },
  { name: 'القمصان', href: '/collections/shirts', image: photo('photo-1598033129183-c4f50c736f10', 900), label: 'EVERYDAY ICONS' },
  { name: 'الإكسسوارات', href: '/collections/accessories', image: photo('photo-1584917865442-de89df76afd3', 900), label: 'THE FINISHING TOUCH' },
];

export default function HomePage() {
  const { products, live } = useCatalog();
  const featured = products.slice(0, 4);
  const fresh = products.filter(p => p.badge === 'وصل حديثًا' || p.badge === 'NEW').slice(0, 4);
  return <main className="fashion-home" dir="rtl">
    <section className="fashion-hero">
      <div className="fashion-hero-copy"><span className="fashion-kicker">THE NEW SEASON · BIGGEST</span><h1>أسلوبك،<br/><em>بكل تفاصيله.</em></h1><p>اختيارات تجمع بين القصّات المريحة والتفاصيل الهادئة. اكتشفي قطعًا صُممت لترافق يومك بطريقتك.</p><div className="fashion-hero-actions"><Link href="/shop" className="fashion-button dark">تسوقي المجموعة <ArrowLeft size={16}/></Link><Link href="/new-arrivals" className="fashion-text-link">اكتشفي الجديد <ArrowUpLeft size={16}/></Link></div><div className="fashion-hero-foot"><span>01 / 04</span><span>CURATED FOR YOUR EVERYDAY</span></div></div>
      <div className="fashion-hero-image"><img src={photo('photo-1529139574466-a303027c1d8b', 1600)} alt="مجموعة BIGGEST الجديدة"/><div className="hero-image-tag"><span>THE EDIT</span><b>New<br/>Season</b></div></div>
    </section>
    <section className="fashion-promise"><div><Truck/><span><b>توصيل لكل مصر</b><small>تفاصيل الشحن عند إتمام الطلب</small></span></div><div><RotateCcw/><span><b>استبدال سهل</b><small>راجعي سياسة الاستبدال</small></span></div><div><ShieldCheck/><span><b>اختيارات موثوقة</b><small>تفاصيل واضحة لكل قطعة</small></span></div><div><Sparkles/><span><b>تجربة تسوق بسيطة</b><small>اختاري القطعة والمقاس</small></span></div></section>
    <section className="fashion-collections section-frame"><div className="section-heading-pro"><div><span className="fashion-kicker">EXPLORE THE EDIT</span><h2>اختاري مساحتك</h2><p>تصفحي مجموعات BIGGEST حسب أسلوبك.</p></div><Link href="/collections">كل المجموعات <ArrowLeft size={15}/></Link></div><div className="collection-grid-pro">{collections.map((c,i)=><Link key={c.href} href={c.href} className={`collection-card-pro collection-card-${i+1}`}><img src={c.image} alt={c.name}/><div><small>{c.label}</small><b>{c.name}</b><span>اكتشفي المجموعة <ArrowUpLeft size={15}/></span></div></Link>)}</div></section>
    <section className="fashion-feature section-frame"><div className="feature-visual"><img src={photo('photo-1483985988355-763728e1935b', 1200)} alt="BIGGEST style edit"/><span>THE BIGGEST<br/>STYLE EDIT</span></div><div className="feature-copy"><span className="fashion-kicker">A WARDROBE THAT FEELS LIKE YOU</span><h2>البساطة مش عادية،<br/><em>لما تكون بتشبهك.</em></h2><p>فكرنا في القطع اللي ترجعيلها كل يوم؛ خامات مريحة، ألوان سهلة التنسيق، وتفاصيل صغيرة تصنع فرقًا.</p><Link href="/about" className="fashion-button outline">اعرفي قصتنا <ArrowLeft size={16}/></Link></div></section>
    <section className="fashion-products-section section-frame"><div className="section-heading-pro"><div><span className="fashion-kicker">JUST FOR YOU</span><h2>اختيارات نحبها</h2><p>قطع أساسية بتفاصيل تستحق الاكتشاف.</p></div><Link href="/shop">تصفحي كل المنتجات <ArrowLeft size={15}/></Link></div><div className="fashion-product-grid">{featured.map((p,i)=><ProductCard key={p.id} product={p} index={i}/>)}</div><div className="store-data-note">{live ? 'المنتجات والأسعار والتوفر متصلة بالكتالوج الفعلي.' : 'معاينة تصميم: المنتجات الظاهرة استرشادية حتى ربط قاعدة البيانات والمخزون.'}</div></section>
    {fresh.length > 0 && <section className="fashion-products-section section-frame new-edit-section"><div className="section-heading-pro"><div><span className="fashion-kicker">FRESH ARRIVALS</span><h2>وصل حديثًا</h2><p>أحدث القطع التي انضمت إلى المجموعة.</p></div><Link href="/new-arrivals">شاهدي الجديد <ArrowLeft size={15}/></Link></div><div className="fashion-product-grid">{fresh.map((p,i)=><ProductCard key={p.id} product={p} index={i}/>)}</div></section>}
    <section className="fashion-newsletter"><div><span className="fashion-kicker">THE BIGGEST LETTER</span><h2>خليكي قريبة من كل جديد.</h2><p>تابعي مجموعاتنا وتحديثاتنا من خلال قنوات BIGGEST الرسمية.</p><Link href="/contact" className="fashion-button light">تواصلي معنا <ArrowLeft size={16}/></Link></div><img src={photo('photo-1524504388940-b1c1722653e1', 1000)} alt="BIGGEST editorial"/></section>
  </main>;
}
