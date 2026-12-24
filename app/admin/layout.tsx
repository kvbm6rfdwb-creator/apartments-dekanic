import type { Metadata, Viewport } from 'next';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Uređivanje | Apartments Dekanić',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#f2f5f7' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hr">
      <body className="site min-h-screen !bg-karst-100 text-[1.125rem]">{children}</body>
    </html>
  );
}
