import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogView } from '@/components/catalog-view';
const collectionMap: Record<string,string> = { clothing: 'ملابس', dresses: 'فساتين', jackets: 'جاكيتات', shirts: 'قمصان', trousers: 'بناطيل', accessories: 'إكسسوارات', sets: 'أطقم', tshirts: 'تيشيرتات' };
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; const name = collectionMap[slug]; if (!name) notFound(); return { title: name, description: `تصفحي مجموعة ${name} من BIGGEST.` }; }
export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const name = collectionMap[slug]; if (!name) notFound(); return <CatalogView title={name} subtitle={`اختيارات BIGGEST من ${name}، مع تفاصيل المقاسات والألوان المتاحة.`} initialCategory={name}/>; }
