'use client';

import Image from 'next/image';
import Link from 'next/link';
import ChampionshipLoader from './ChampionshipLoader';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { SPORTS, type SportKey } from '@/lib/constants';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  Smartphone,
  UploadCloud,
} from 'lucide-react';

type Config = {
  payment: {
    upiId: string;
    payeeName: string;
    version: number;
    qrUrl: string | null;
    qrUrls?: Record<SportKey, string> | null;
    upiLinks?: Record<SportKey, string> | null;
  };
  event: {
    registrationOpen: boolean;
    cricketLimit: number | null;
    footballLimit: number | null;
  };
};

const initial = {
  leaderName: '',
  leaderEmail: '',
  leaderPhone: '',
  teamName: '',
  collegeName: '',
  collegeLocation: '',
  captainName: '',
  utr: '',
};

export default function Registration() {
  const params = useSearchParams();
  const [sport, setSport] = useState<SportKey>(
    params.get('sport') === 'FOOTBALL' ? 'FOOTBALL' : 'CRICKET'
  );
  const [values, setValues] = useState(initial);
  const [players, setPlayers] = useState<string[]>(Array.from({ length: 11 }, () => ''));
  const [config, setConfig] = useState<Config | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{
    reference: string;
    token: string;
    message: string;
  } | null>(null);
  const [collegeProof, setCollegeProof] = useState<File | null>(null);
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    fetch('/api/public/config', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => setError('Unable to load payment settings. Refresh this page.'));
  }, []);

  const field = (
    name: keyof typeof initial,
    label: string,
    placeholder: string,
    type = 'text'
  ) => (
    <div className="field">
      <label htmlFor={name}>{label} *</label>
      <input
        id={name}
        required
        value={values[name]}
        onChange={(e) => setValues((s) => ({ ...s, [name]: e.target.value }))}
        placeholder={placeholder}
        type={type}
      />
    </div>
  );

  async function copyUpiId() {
    if (!config?.payment.upiId) return;
    try {
      await navigator.clipboard.writeText(config.payment.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts; ignore silently.
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!config) return setError('Payment settings are loading');
    if (players.some((p) => p.trim().length < 2)) {
      return setError('Enter names for all 11–15 players.');
    }
    if (
      !players.some(
        (p) => p.trim().toLowerCase() === values.captainName.trim().toLowerCase()
      )
    ) {
      return setError('Captain must be one of the listed players.');
    }
    if (!collegeProof || !paymentProof) {
      return setError('Upload college ID proof and payment screenshot.');
    }
    if (!agree) return setError('Confirm the declaration.');

    setBusy(true);
    try {
      const form = new FormData();
      Object.entries(values).forEach(([k, v]) => form.set(k, v));
      form.set('sport', sport);
      form.set('players', JSON.stringify(players));
      form.set('paymentVersion', String(config.payment.version));
      form.set('agree', 'true');
      form.set('collegeProof', collegeProof);
      form.set('paymentProof', paymentProof);

      const r = await fetch('/api/public/register', { method: 'POST', body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Submission failed');
      setResult(d);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit');
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="form-wrap">
        <div className="panel" style={{ textAlign: 'center', padding: 40 }}>
          <CheckCircle2 color="#5be0a9" size={55} />
          <h1 className="form-title">REGISTRATION RECEIVED!</h1>
          <p className="muted">Your payment is pending manual verification.</p>
          <div className="notice success" style={{ margin: '22px 0' }}>
            <strong>{result.reference}</strong>
            <br />
            {result.message}
          </div>
          <p className="subtle">
            Save this private status link. It also provides your PDF entry pass after
            approval.
          </p>
          <a className="btn" href={'/status/' + result.token}>
            View registration status <ArrowRight size={16} />
          </a>
        </div>
      </div>
    );
  }

  const activeQrUrl = config?.payment.qrUrls?.[sport] || config?.payment.qrUrl || null;
  const activeUpiLink = config?.payment.upiLinks?.[sport] || '';
  const exactFee = SPORTS[sport].fee;

  return (
    <div className="form-wrap">
      <Link href="/" className="back-link">
        <ArrowLeft size={14} /> Back to championship home
      </Link>
      <span className="eyebrow">OFFICIAL TEAM ENTRY</span>
      <h1 className="form-title">REGISTER YOUR TEAM.</h1>
      <p className="muted" style={{ lineHeight: 1.7, marginBottom: 30 }}>
        Fill out your team roster, pay using the locked-amount official UPI QR, and submit
        your UTR and screenshot. Only approved registrations receive a pass.
      </p>

      <form onSubmit={submit}>
        <section className="panel">
          <h2>01 / Choose your sport</h2>
          <div className="form-grid">
            <div className="field">
              <label>Sport *</label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportKey)}
              >
                <option value="CRICKET">Cricket (Men)</option>
                <option value="FOOTBALL">Football (Men)</option>
              </select>
            </div>
            <div className="field">
              <label>Registration fee</label>
              <div
                className="input"
                style={{
                  fontFamily: 'var(--font-mono), monospace',
                  fontWeight: 700,
                  color: 'var(--orange-primary)',
                }}
              >
                ₹{exactFee.toLocaleString('en-IN')} / team
              </div>
            </div>
          </div>
          <div className="notice">
            Matches: {SPORTS[sport].dates} · Registration deadline:{' '}
            {sport === 'CRICKET' ? '7' : '9'} January 2027 · Squad: 11–15 players
          </div>
        </section>

        <section className="panel">
          <h2>02 / Team & college</h2>
          <div className="form-grid">
            {field('teamName', 'Team name', 'e.g. The Titans')}
            {field('collegeName', 'College name', 'Your institution')}
            {field('collegeLocation', 'College location', 'City / district')}
            {field('captainName', 'Captain name', 'Must match one of the listed players')}
          </div>
        </section>

        <section className="panel">
          <h2>03 / Team leader</h2>
          <div className="form-grid">
            {field('leaderName', 'Team leader name', 'Full name')}
            {field('leaderEmail', 'Leader email', 'leader@example.com', 'email')}
            {field('leaderPhone', 'Phone number', '10-digit contact number', 'tel')}
          </div>
          <div className="notice">
            Your team leader receives the approval email and official team entry pass. No
            student account is needed.
          </div>
        </section>

        <section className="panel">
          <h2>04 / Player roster</h2>
          <p className="subtle">
            Enter 11–15 full player names. Your captain must appear in this list.
          </p>
          <div className="player-grid">
            {players.map((name, i) => (
              <div className="field" key={i}>
                <label>Player {i + 1} *</label>
                <input
                  required
                  minLength={2}
                  placeholder={`Full name ${i + 1}`}
                  value={name}
                  onChange={(e) =>
                    setPlayers((p) => p.map((n, j) => (i === j ? e.target.value : n)))
                  }
                />
              </div>
            ))}
          </div>
          <div className="inline-actions" style={{ marginTop: 18 }}>
            <button
              type="button"
              className="btn small alt"
              disabled={players.length >= 15}
              onClick={() => setPlayers((p) => [...p, ''])}
            >
              + Add player
            </button>
            <button
              type="button"
              className="btn small ghost"
              disabled={players.length <= 11}
              onClick={() => setPlayers((p) => p.slice(0, -1))}
            >
              − Remove last player
            </button>
          </div>
        </section>

        <section className="panel">
          <h2>05 / College verification</h2>
          <div className="field">
            <label>College ID proof *</label>
            <input
              required
              type="file"
              accept=".pdf,image/jpeg,image/png"
              onChange={(e) => setCollegeProof(e.target.files?.[0] || null)}
            />
            <small>
              Upload one PDF containing squad college IDs or an official team identity
              document. Up to 12 MB. Your organizer will review it privately.
            </small>
          </div>
        </section>

        <section className="panel">
          <h2>06 / UPI payment</h2>
          {!config ? (
            <ChampionshipLoader
              variant="inline"
              label="GENERATING LOCKED UPI QR…"
              sublabel="Syncing official college payment details"
            />
          ) : !config.payment.upiId ? (
            <div className="notice warn">
              The organizing committee has not activated payments yet. Please check again
              later.
            </div>
          ) : (
            <>
              <div className="payment-box">
                <div style={{ textAlign: 'center' }}>
                  {activeQrUrl ? (
                    <>
                      <Image
                        unoptimized
                        width={210}
                        height={210}
                        className="qr-img"
                        src={activeQrUrl}
                        alt={`Fixed ₹${exactFee} ${SPORTS[sport].name} UPI payment QR`}
                      />
                      <div
                        style={{
                          marginTop: 10,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontFamily: 'var(--font-mono), monospace',
                          fontSize: 11,
                          fontWeight: 700,
                          letterSpacing: '0.06em',
                          color: 'var(--orange-primary)',
                        }}
                      >
                        <Lock size={12} /> LOCKED ₹{exactFee.toLocaleString('en-IN')} ·{' '}
                        {SPORTS[sport].name.toUpperCase()}
                      </div>
                    </>
                  ) : (
                    <div className="notice">QR unavailable</div>
                  )}
                </div>
                <div>
                  <span className="eyebrow">REGISTRATION FEE</span>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono), monospace',
                      fontWeight: 700,
                      fontSize: 40,
                      color: 'var(--orange-primary)',
                      margin: '7px 0',
                    }}
                  >
                    ₹{exactFee.toLocaleString('en-IN')}
                  </div>
                  <p style={{ fontSize: 14, overflowWrap: 'anywhere' }}>
                    <strong>UPI ID:</strong> {config.payment.upiId}
                  </p>
                  <p className="subtle">
                    <strong>Payee:</strong> {config.payment.payeeName}
                  </p>

                  <div className="inline-actions" style={{ margin: '14px 0' }}>
                    <a
                      className="btn small alt"
                      href={`/api/public/payment-qr?sport=${sport}&download=1`}
                      download={`GCET-CUP-2027-${sport}-${exactFee}-UPI-QR.png`}
                    >
                      <Download size={14} /> Download QR
                    </a>
                    <button
                      type="button"
                      className="btn small ghost"
                      onClick={copyUpiId}
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      {copied ? 'Copied UPI ID' : 'Copy UPI ID'}
                    </button>
                    {activeUpiLink && (
                      <a className="btn small ghost" href={activeUpiLink}>
                        <Smartphone size={14} /> Open UPI app
                      </a>
                    )}
                  </div>

                  <div className="notice warn">
                    Amount ₹{exactFee.toLocaleString('en-IN')} is locked in this QR for
                    GPay, PhonePe, Paytm, BHIM, and all UPI apps. Scan directly with a
                    UPI camera; on mobile, use <strong>Open UPI app</strong> or copy the
                    UPI ID (UPI apps cap gallery screenshot imports at ₹2,000).
                  </div>
                </div>
              </div>
              <div className="spacer" />
              {field(
                'utr',
                'Transaction UTR / reference number',
                'Enter UPI transaction reference'
              )}
              <div className="field">
                <label>Payment screenshot *</label>
                <input
                  required
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                />
                <small>JPG, PNG or WebP only, up to 6 MB.</small>
              </div>
            </>
          )}
        </section>

        <section className="panel">
          <label className="checkrow">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span>
              I confirm my team information is accurate, all participants are eligible
              college students, and I understand registration is confirmed only after the
              organizer verifies payment. *
            </span>
          </label>
          {error && (
            <div className="notice error" style={{ marginTop: 15 }} role="alert">
              {error}
            </div>
          )}
          <button
            type="submit"
            className="btn"
            disabled={busy || !config?.payment.upiId || !config?.event.registrationOpen}
            style={{ width: '100%', marginTop: 20, padding: 17 }}
          >
            {busy ? 'Submitting securely…' : 'Submit registration & payment proof'}{' '}
            <UploadCloud size={18} />
          </button>
          <p className="subtle" style={{ textAlign: 'center' }}>
            Your proof uploads are stored privately and accessible only to event
            administrators.
          </p>
        </section>
      </form>
    </div>
  );
}
