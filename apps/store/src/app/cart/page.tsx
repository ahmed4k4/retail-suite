import type { Metadata } from 'next';
import { CartPage } from '@/components/pages/cart-page';
export const metadata: Metadata = { title: 'حقيبة التسوق' };
export default function Page() { return <CartPage/>; }
