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
  const sizes = Array.isArray(guide.sizes) ? guide.sizes.filter((size: unknown): size is string => typeof size === 'string' && size.trim().length > 0) : [];
  const rows = Array.isArray(guide.rows) ? guide.rows : [];
  return <main className="content-page size-guide-page" dir="rtl"><div className="content-title"><span className="fashion-kicker">BIG & TALL FIT GUIDE</span><h1>دليل المقاسات الرجالي الكبيرة</h1><p>اختر المقاس وفق القياسات الفعلية الموضحة لكل موديل.</p></div><div className="size-guide-card"><div className="size-guide-head"><b>المقاسات المعتمدة</b><small>القياسات {guide.unit || 'cm'}</small></div>{rows.length>0?<div className="size-table-scroll"><table><thead><tr>{Object.keys(rows[0]).map(key=><th key={key}>{key}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={index}>{Object.values(row).map((value,index)=><td key={index}>{String(value)}</td>)}</tr>)}</tbody></table></div>:sizes.length>0?<div className="big-size-chips">{sizes.map(size=><span key={size}>{size}</span>)}</div>:<div className="catalog-empty">لم تعتمد الإدارة دليل المقاسات بعد. تواصل مع خدمة العملاء لمعرفة المقاس المناسب قبل الطلب.</div>}<p>{guide.note || 'تختلف أبعاد القطعة حسب الموديل والقصة. اعتمد دائمًا قياسات المنتج الفعلية قبل اختيار المقاس.'}</p></div></main>;
}
