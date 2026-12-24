"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Check if first-time setup is needed
    fetch('/api/admin/setup').then(r => r.json()).then(d => {
      if (!d.completed) router.replace('/admin/setup');
      else setChecking(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    if (res?.ok) { router.push('/admin'); return; }
    setError(res?.status === 401 ? 'Lozinka nije točna.' : res?.status === 429 ? 'Previše pokušaja. Pričekajte 10 minuta pa pokušajte ponovno.' : 'Prijava nije uspjela. Provjerite internet i pokušajte ponovno.');
    setLoading(false);
  };

  if (checking) return (
    <main className="grid min-h-dvh place-items-center"><Loader2 size={32} className="animate-spin text-adria-600" aria-label="Učitavam" /></main>
  );

  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-md">
        <h1 className="text-5xl">Prijava</h1>
        <p className="mt-2 text-ink-soft">Uređivanje stranice Apartments Dekanić</p>
        <form onSubmit={handleSubmit} className="mt-7 space-y-5 rounded-3xl bg-white p-6 sm:p-8">
          <div>
            <label htmlFor="password" className="mb-1.5 block font-semibold">Lozinka</label>
            <input id="password" type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required autoFocus autoComplete="current-password"
              aria-describedby={error ? 'login-error' : undefined} aria-invalid={!!error} className="field" />
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="h-6 w-6 accent-[#0077a6]" checked={show} onChange={e => setShow(e.target.checked)} />Prikaži lozinku</label>
          </div>
          {error && <p id="login-error" role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-red-900">{error}</p>}
          <button type="submit" disabled={loading} className="btn-dark w-full">{loading ? 'Prijavljujem…' : 'Prijavi se'}</button>
        </form>
      </div>
    </main>
  );
}
