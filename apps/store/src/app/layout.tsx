import './globals.css';
import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/components/store-provider';
import { StoreShell } from '@/components/store-shell';

export const metadata: Metadata = {
  title: { default: 'BIGGEST | اكتشفي أسلوبك', template: '%s | BIGGEST' },
  description: 'تسوقي أحدث اختيارات BIGGEST من الملابس والفساتين والجاكيتات والإكسسوارات. اكتشفي المجموعة واختاري المقاس المناسب بسهولة.',
  applicationName: 'BIGGEST',
  metadataBase: new URL(process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3001'),
  openGraph: { title: 'BIGGEST | اكتشفي أسلوبك', description: 'قطع مختارة بعناية لتكون جزءًا من يومك.', type: 'website', locale: 'ar_EG' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f8f7f3' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><body><StoreProvider><StoreShell>{children}</StoreShell></StoreProvider></body></html>;
}
