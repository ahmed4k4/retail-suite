import type { Metadata } from 'next';
import { ProductDetail } from '@/components/pages/product-detail';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; return { title: `تفاصيل المنتج ${slug}`, description: 'تفاصيل المنتج والمقاسات والألوان المتاحة من BIGGEST.' }; }
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return <ProductDetail slug={slug}/>; }
