import './globals.css';
import type { Metadata, Viewport } from 'next';
export const metadata: Metadata = {
  title: 'BIGGEST | أسلوبك. قواعدك.',
  description: 'اكتشفي اختيارات BIGGEST من الملابس والإكسسوارات، تصفحي المقاسات والألوان واطلبي بسهولة.',
  applicationName: 'BIGGEST',
  openGraph: { title: 'BIGGEST | أسلوبك. قواعدك.', description: 'اختيارات أقرب لأسلوبك، كل يوم.', type: 'website' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fbfaf7' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
