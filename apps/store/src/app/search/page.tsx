import type { Metadata } from 'next';
import { CatalogView } from '@/components/catalog-view';
export const metadata: Metadata = { title: 'البحث في المنتجات', robots: { index: false, follow: true } };
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) { const params = await searchParams; return <CatalogView title="نتائج البحث" subtitle={params.q ? `نتائج البحث عن: ${params.q}` : 'ابحثي عن اسم القطعة أو رقم الموديل.'} initialQuery={params.q || ''}/>; }
