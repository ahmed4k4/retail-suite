import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots { const base = (process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3001').replace(/\/$/, ''); return { rules: [{ userAgent: '*', allow: '/', disallow: ['/cart', '/checkout', '/account', '/wishlist', '/search'] }], sitemap: `${base}/sitemap.xml` }; }
