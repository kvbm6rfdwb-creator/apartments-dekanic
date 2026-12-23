import Link from 'next/link';

/** For addresses outside every language, such as a missing file. */
export default function NotFound() {
  return (
    <html lang="en">
      <body className="site">
        <main className="wrap flex min-h-screen flex-col items-start justify-center gap-6">
          <h1 className="heading">Page not found</h1>
          <Link href="/en" className="btn-dark">Go to the home page</Link>
        </main>
      </body>
    </html>
  );
}
