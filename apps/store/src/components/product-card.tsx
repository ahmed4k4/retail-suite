'use client';
import Link from 'next/link';
import { Heart, ArrowUpLeft } from 'lucide-react';
import { Product, money } from '@/lib/catalog';
import { useStore } from './store-provider';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { wishlist, toggleWishlist } = useStore();
  const saved = wishlist.includes(product.id);
  const image = product.images[0];
  return <article className="fashion-product-card" style={{ ['--card-index' as any]: index }}>
    <div className="fashion-product-image"><Link href={`/products/${encodeURIComponent(product.id)}`}><img src={image} alt={product.name} loading="lazy"/></Link>
      {product.badge && <span className="fashion-product-badge">{product.badge}</span>}
      <button className={`fashion-wishlist ${saved ? 'saved' : ''}`} onClick={() => toggleWishlist(product.id)} aria-label={saved ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}><Heart size={18} fill={saved ? 'currentColor' : 'none'}/></button>
      <Link className="fashion-quick-link" href={`/products/${encodeURIComponent(product.id)}`}>اكتشفي القطعة <ArrowUpLeft size={15}/></Link>
    </div>
    <div className="fashion-product-info"><span>{product.category}</span><Link href={`/products/${encodeURIComponent(product.id)}`} className="fashion-product-name">{product.name}</Link><div className="fashion-product-price"><b>{money(product.priceMinor)}</b>{product.compareAtMinor && <del>{money(product.compareAtMinor)}</del>}</div><small>{product.variants.length} اختيار متاح</small></div>
  </article>;
}
