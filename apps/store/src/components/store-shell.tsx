'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, X, UserRound } from 'lucide-react';
import { useStore } from './store-provider';

const nav = [
  { label: 'الرئيسية', href: '/' },
  { label: 'تسوقي الكل', href: '/shop' },
  { label: 'المجموعات', href: '/collections' },
  { label: 'وصل حديثًا', href: '/new-arrivals' },
  { label: 'ملابس', href: '/collections/clothing' },
  { label: 'فساتين', href: '/collections/dresses' },
  { label: 'جاكيتات', href: '/collections/jackets' },
  { label: 'قصتنا', href: '/about' },
];

export function StoreHeader() {
  const { cartCount, wishlist } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  function search() { const value = query.trim(); if (value) window.location.href = `/search?q=${encodeURIComponent(value)}`; }
  return <>
    <div className="store-announcement"><span>شحن لجميع محافظات مصر</span><i/><span>استبدال واسترجاع سهل وفق السياسة</span><i/><span>اكتشفي أحدث اختيارات BIGGEST</span></div>
    <header className="store-header" dir="rtl">
      <button className="store-mobile-toggle" onClick={() => setMenuOpen(v => !v)} aria-label="فتح القائمة">{menuOpen ? <X/> : <Menu/>}</button>
      <Link href="/" className="store-logo"><img src="/brand/logo-black.png" alt="BIGGEST"/><span>BIGGEST</span></Link>
      <nav className={`store-nav ${menuOpen ? 'is-open' : ''}`}>{nav.map(item => <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}</nav>
      <div className="store-tools">
        <button aria-label="بحث" onClick={() => setSearchOpen(v => !v)}><Search size={19}/></button>
        <Link aria-label="حسابي" href="/account"><UserRound size={19}/></Link>
        <Link aria-label="المفضلة" href="/wishlist" className="store-count-link"><Heart size={19}/><small>{wishlist.length}</small></Link>
        <Link aria-label="حقيبة التسوق" href="/cart" className="store-count-link"><ShoppingBag size={20}/><small>{cartCount}</small></Link>
      </div>
    </header>
    {searchOpen && <div className="store-search-bar" dir="rtl"><Search size={18}/><input autoFocus placeholder="ابحثي باسم القطعة أو كود الموديل" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') search(); }}/><button onClick={search}>بحث</button><button aria-label="إغلاق البحث" onClick={() => setSearchOpen(false)}><X size={18}/></button></div>}
  </>;
}

export function StoreFooter() {
  const instagram = process.env.NEXT_PUBLIC_INSTAGRAM_URL || '';
  const facebook = process.env.NEXT_PUBLIC_FACEBOOK_URL || '';
  const tiktok = process.env.NEXT_PUBLIC_TIKTOK_URL || '';
  return <footer className="store-footer-pro" dir="rtl">
    <div className="store-footer-brand"><img src="/brand/logo-white.png" alt="BIGGEST"/><p>قطع مختارة بعناية لتكون جزءًا من يومك، بأسلوب يجمع بين البساطة والحضور.</p><small>© BIGGEST {new Date().getFullYear()} · جميع الحقوق محفوظة</small></div>
    <div><b>اكتشفي BIGGEST</b><Link href="/shop">كل المنتجات</Link><Link href="/new-arrivals">وصل حديثًا</Link><Link href="/collections/dresses">فساتين</Link><Link href="/collections/jackets">جاكيتات</Link><Link href="/about">من نحن</Link></div>
    <div><b>خدمة العملاء</b><Link href="/contact">تواصل معنا</Link><Link href="/shipping-returns">الشحن والاستبدال</Link><Link href="/size-guide">دليل المقاسات</Link><Link href="/account">متابعة الطلب</Link></div>
    <div><b>تابعينا</b>{instagram.startsWith('https://') && <a href={instagram} target="_blank" rel="noreferrer">Instagram</a>}{facebook.startsWith('https://') && <a href={facebook} target="_blank" rel="noreferrer">Facebook</a>}{tiktok.startsWith('https://') && <a href={tiktok} target="_blank" rel="noreferrer">TikTok</a>}{!instagram&&!facebook&&!tiktok&&<Link href="/contact">خدمة العملاء</Link>}</div>
  </footer>;
}

export function StoreShell({ children }: { children: React.ReactNode }) {
  return <div className="store-root" dir="rtl"><StoreHeader/>{children}<StoreFooter/></div>;
}
