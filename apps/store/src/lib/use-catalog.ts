'use client';
import { useEffect, useState } from 'react';
import { normalizeProducts, previewProducts, Product } from './catalog';

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>(previewProducts);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
    if (!base) { setLoading(false); setError('المتجر في وضع المعاينة حتى يتم ضبط رابط API.'); return; }
    const controller = new AbortController();
    fetch(`${base}/v1/store/catalog`, { signal: controller.signal, headers: { accept: 'application/json' } })
      .then(async response => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || body.error || `تعذر تحميل الكتالوج (${response.status})`);
        const rows = normalizeProducts(body.products);
        setProducts(rows); setLive(true); setError('');
      })
      .catch(reason => { if (reason?.name !== 'AbortError') setError(reason instanceof Error ? reason.message : 'تعذر الاتصال بالمتجر.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  return { products, live, loading, error };
}
