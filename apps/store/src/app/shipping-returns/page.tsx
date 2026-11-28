import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerStorefront } from '@/lib/store-api';
export async function generateMetadata(): Promise<Metadata> {
  const { config } = await getServerStorefront();
  const brand = config.brand?.name || 'BIGGEST';
  return { title: `الشحن والاستبدال والاسترجاع | ${brand}`, description: 'اطلع على سياسات التوصيل والاستبدال والاسترجاع وطرق الدفع المعتمدة من المتجر.', alternates: { canonical: '/shipping-returns' } };
}
export default async function ShippingReturnsPage() {
  const { config } = await getServerStorefront();
  const policies = config.policies || {};
  const items = [['الشحن والتوصيل',policies.shipping],['الاستبدال',policies.exchange],['الاسترجاع',policies.returns],['الدفع',policies.payment]].filter((item): item is [string,string] => typeof item[1] === 'string' && item[1].trim().length > 0);
  return <main className="content-page policy-page" dir="rtl"><div className="content-title"><span className="fashion-kicker">CUSTOMER POLICIES</span><h1>الشحن والاستبدال والاسترجاع</h1><p>السياسات المعتمدة من إدارة {config.brand?.name || 'BIGGEST'}.</p></div>{items.length>0?<div className="policy-list">{items.map(([title,body],i)=><section key={title}><small>0{i+1}</small><div><h2>{title}</h2><p>{body}</p></div></section>)}</div>:<div className="catalog-notice">لم تعتمد الإدارة سياسات الشحن والاستبدال والاسترجاع بعد. لن نعرض شروطًا غير مؤكدة.</div>}<Link href="/contact" className="fashion-button dark">تواصل مع خدمة العملاء</Link></main>;
}
