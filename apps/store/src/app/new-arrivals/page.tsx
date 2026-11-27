import type { Metadata } from 'next';
import { CatalogView } from '@/components/catalog-view';
export const metadata: Metadata = { title: 'وصل حديثًا', description: 'أحدث قطع BIGGEST المضافة إلى المتجر.' };
export default function NewArrivalsPage() { return <CatalogView title="وصل حديثًا" subtitle="آخر اختيارات BIGGEST، بتفاصيل الموسم الجديد." mode="new"/>; }
