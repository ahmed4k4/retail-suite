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
  return <main className="story-page content-page" dir="rtl"><div className="content-title"><span className="fashion-kicker">ABOUT {brand.name || 'BIGGEST'}</span><h1>{brand.aboutTitle || `${brand.name || 'BIGGEST'} — ملابس رجالي بمقاسات كبيرة`}</h1><p>{brand.aboutIntro || brand.description || 'علامة متخصصة في الملابس الرجالي ذات المقاسات الكبيرة.'}</p></div><div className="story-page-grid"><div className="menswear-story-visual"><span>BIG & TALL<br/>MEN'S WEAR</span></div><div><span className="fashion-kicker">OUR POINT OF VIEW</span><h2>{brand.tagline || 'مقاسك الحقيقي، أسلوبك الكامل.'}</h2><p>{brand.brandStory || brand.description || 'نقدم ملابس رجالي بمقاسات كبيرة مع اهتمام بالتفاصيل وراحة اللبس.'}</p>{brand.mission && <p>{brand.mission}</p>}<p>راجع دليل المقاسات وتواصل مع خدمة العملاء قبل تأكيد الطلب.</p><Link href="/shop" className="fashion-button dark">تسوق الملابس الرجالي</Link></div></div></main>;
}
