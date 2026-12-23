import { redirect } from 'next/navigation';
import { routing } from '@/routing';

// The middleware normally answers "/" with the visitor's own language
export default function RootPage() {
  redirect(`/${routing.defaultLocale}`);
}
