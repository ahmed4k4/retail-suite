import type { Metadata } from 'next';
import { getServerStorefront } from '@/lib/store-api';
export async function generateMetadata(): Promise<Metadata> {
  const { config } = await getServerStorefront();
  const brand = config.brand?.name || 'BIGGEST';
  return { title: `دليل المقاسات الرجالي الكبيرة | ${brand}`, description: 'دليل قياسات ملابس الرجال الكبيرة بالسنتيمتر. قارن قياسات الصدر والوسط والطول قبل اختيار المقاس.', alternates: { canonical: '/size-guide' } };
}
export default async function SizeGuidePage() {
  const { config } = await getServerStorefront();
  const guide = config.size_guide || {};
  const sizes = Array.isArray(guide.sizes) ? guide.sizes : ['2XL','3XL','4XL','5XL','6XL','7XL','8XL'];
  const rows = Array.isArray(guide.rows) ? guide.rows : [];
  return <main className="content-page size-guide-page" dir="rtl"><div className="content-title"><span className="fashion-kicker">BIG & TALL FIT GUIDE</span><h1>دليل المقاسات الرجالي الكبيرة</h1><p>اختر المقاس وفق القياسات الفعلية الموضحة لكل موديل.</p></div><div className="size-guide-card"><div className="size-guide-head"><b>المقاسات المعتمدة</b><small>القياسات {guide.unit || 'cm'}</small></div>{rows.length>0?<div className="size-table-scroll"><table><thead><tr>{Object.keys(rows[0]).map(key=><th key={key}>{key}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={index}>{Object.values(row).map((value,index)=><td key={index}>{String(value)}</td>)}</tr>)}</tbody></table></div>:<div className="big-size-chips">{sizes.map(size=><span key={size}>{size}</span>)}</div>}<p>{guide.note || 'تختلف أبعاد القطعة حسب الموديل والقصة. راجع جدول القياسات الخاص بالمنتج أو تواصل مع خدمة العملاء قبل الطلب.'}</p></div></main>;
}
