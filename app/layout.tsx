import './globals.css';

// <html> lives in app/[locale]/layout.tsx and app/admin/layout.tsx, so that each
// language version declares its own lang attribute.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
