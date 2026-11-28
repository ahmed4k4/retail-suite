import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerStorefront } from '@/lib/store-api';
export async function generateMetadata(): Promise<Metadata> {
  const { config } = await getServerStorefront();
  const brand = config.brand?.name || 'BIGGEST';
  const description = config.brand?.description || 'ملابس رجالي بمقاسات كبيرة، مع اهتمام براحة اللبس ووضوح المقاس.';
  return { title: `من نحن | ${brand}`, description, alternates: { canonical: '/about' }, openGraph: { title: `من نحن | ${brand}`, description, type: 'website' } };
}
export default async function AboutPage() {
  const { config } = await getServerStorefront();
  const brand = config.brand || {};
  return <main className="story-page content-page" dir="rtl"><div className="content-title"><span className="fashion-kicker">ABOUT {brand.name || 'BIGGEST'}</span><h1>{brand.name || 'BIGGEST'}<br/>ملابس رجالي بمقاسات كبيرة.</h1><p>{brand.description || 'أزياء رجالية بمقاسات كبيرة مع اهتمام براحة اللبس ووضوح المقاس.'}</p></div><div className="story-page-grid"><div className="menswear-story-visual"><span>BIG & TALL<br/>MEN'S WEAR</span></div><div><span className="fashion-kicker">OUR POINT OF VIEW</span><h2>{brand.tagline || 'المقاس المناسب جزء من الأناقة.'}</h2><p>{brand.description || 'اختيارات ملابس رجالي بمقاسات كبيرة، مع إظهار المقاسات والألوان المتاحة بوضوح.'}</p><p>يمكنك مراجعة دليل المقاسات والتواصل مع خدمة العملاء قبل تأكيد الطلب.</p><Link href="/shop" className="fashion-button dark">تسوق الملابس الرجالي</Link></div></div></main>;
}
