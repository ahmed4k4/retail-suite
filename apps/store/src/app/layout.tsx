import './globals.css';
import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/components/store-provider';
import { StoreShell } from '@/components/store-shell';
import { getServerStorefront, getStoreBaseUrl } from '@/lib/store-api';

const WEEKDAY_SCHEMA: Record<string, string> = {
  sunday: 'https://schema.org/Sunday', monday: 'https://schema.org/Monday',
  tuesday: 'https://schema.org/Tuesday', wednesday: 'https://schema.org/Wednesday',
  thursday: 'https://schema.org/Thursday', friday: 'https://schema.org/Friday',
  saturday: 'https://schema.org/Saturday',
};

function openingHoursSpecification(hours: Record<string, unknown> | undefined) {
  if (!hours || typeof hours !== 'object') return undefined;
  const entries = Object.entries(hours).flatMap(([day, raw]) => {
    const dayOfWeek = WEEKDAY_SCHEMA[day.toLowerCase()];
    if (!dayOfWeek || typeof raw !== 'string') return [];
    const match = raw.trim().match(/^(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})$/);
    if (!match) return [];
    const [start, end] = match.slice(1);
    const validTime = (value: string) => { const [h, m] = value.split(':').map(Number); return h >= 0 && h <= 23 && m >= 0 && m <= 59; };
    if (!validTime(start) || !validTime(end) || start >= end) return [];
    return [{ '@type': 'OpeningHoursSpecification', dayOfWeek, opens: start, closes: end }];
  });
  return entries.length ? entries : undefined;
}

export async function generateMetadata(): Promise<Metadata> {
  const { config } = await getServerStorefront();
  const brand = config.brand?.name || 'BIGGEST';
  const seo = config.seo || {};
  const title = seo.siteTitle || `${brand} | ملابس رجالي بمقاسات كبيرة`;
  const description = seo.description || config.brand?.description || 'تسوق ملابس رجالي بمقاسات كبيرة من BIGGEST. اكتشف الموديلات والمقاسات والألوان والتوفر في الفروع.';
  const candidateImage = seo.ogImageUrl || config.brand?.logoUrl || '';
  const image = candidateImage.startsWith('https://') || (candidateImage.startsWith('/') && !candidateImage.startsWith('//')) ? candidateImage : '/brand/logo-black.png';
  return {
    title: { default: title, template: `%s | ${brand}` },
    description,
    applicationName: brand,
    metadataBase: new URL(getStoreBaseUrl()),
    openGraph: { title, description, type: 'website', locale: 'ar_EG', siteName: brand, url: '/', images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  };
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#111820' };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { config, branches } = await getServerStorefront();
  const base = getStoreBaseUrl();
  const brand = config.brand || {};
  const contact = config.contact || {};
  const social = [contact.facebookUrl, contact.instagramUrl, contact.tiktokUrl, contact.youtubeUrl].filter((value: unknown) => typeof value === 'string' && /^https:\/\//i.test(value as string));
  const organization = {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': `${base}/#organization`,
    name: brand.name || 'BIGGEST', url: base,
    ...((brand.logoUrl?.startsWith('https://') || brand.logoUrl?.startsWith('/') && !brand.logoUrl.startsWith('//')) ? { logo: brand.logoUrl.startsWith('https://') ? brand.logoUrl : `${base}${brand.logoUrl}` } : {}),
    ...(brand.description ? { description: brand.description } : {}),
    ...(social.length ? { sameAs: social } : {}),
    ...(contact.phone || contact.email ? { contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', ...(contact.phone ? { telephone: contact.phone } : {}), ...(contact.email ? { email: contact.email } : {}), availableLanguage: ['Arabic'] } } : {}),
    ...(branches.length ? { department: branches.map(branch => ({ '@type': 'ClothingStore', name: branch.name, parentOrganization: { '@id': `${base}/#organization` }, ...(branch.phone ? { telephone: branch.phone } : {}), ...(branch.address ? { address: { '@type': 'PostalAddress', streetAddress: branch.address, addressCountry: 'EG' } } : {}), ...(branch.maps_url && /^https:\/\//i.test(branch.maps_url) ? { hasMap: branch.maps_url } : {}), ...(openingHoursSpecification(branch.opening_hours) ? { openingHoursSpecification: openingHoursSpecification(branch.opening_hours) } : {}) })) } : {}),
  };
  return <html lang="ar" dir="rtl"><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, '\\u003c') }}/><StoreProvider><StoreShell initial={{config,branches}}>{children}</StoreShell></StoreProvider></body></html>;
}
