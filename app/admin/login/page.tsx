'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { ArrowLeft } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push('/admin');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <Nav />
      <main className="shell">
        <div className="form-wrap" style={{ maxWidth: 460 }}>
          <Link href="/" className="back-link">
            <ArrowLeft size={14} /> Back to championship home
          </Link>
          <span className="eyebrow">AUTHORIZED ACCESS ONLY</span>
          <h1 className="form-title">ADMIN LOGIN.</h1>
          <form className="panel" onSubmit={submit}>
            <div className="field">
              <label>Official email</label>
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <div className="notice error">{error}</div>}
            <button className="btn" disabled={busy} style={{ width: '100%', marginTop: 12 }}>
              {busy ? 'Signing in…' : 'Sign in securely'}
            </button>
          </form>
          <p className="subtle">
            For appointed GCET CUP organizers and venue coordinators. All approvals and check-ins
            are audited.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
