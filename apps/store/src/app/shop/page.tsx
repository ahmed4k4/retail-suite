import type { Metadata } from 'next';
import { CatalogView } from '@/components/catalog-view';
export const metadata: Metadata = { title: 'كل المنتجات', description: 'تصفحي جميع منتجات BIGGEST وابحثي حسب الاسم والتصنيف والسعر.' };
export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) { const params = await searchParams; return <CatalogView title="كل المنتجات" subtitle="اكتشفي التشكيلة الكاملة، واستخدمي خيارات التصفية للوصول إلى القطعة المناسبة." initialQuery={params.q || ''}/>; }
