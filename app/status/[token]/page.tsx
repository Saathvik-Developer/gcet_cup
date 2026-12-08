'use client';
import { useEffect, useState, use } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ChampionshipLoader from '@/components/ChampionshipLoader';

type Status = {
  reference: string;
  sport: string;
  teamName: string;
  collegeName: string;
  leaderName: string;
  status: string;
  amount: number;
  createdAt: string;
  rejectionReason: string | null;
  emailSentAt: string | null;
  checkedInAt: string | null;
  invoiceNumber: string | null;
};

export default function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [b, setB] = useState<Status | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/registration/${token}/status`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        setB(d);
      })
      .catch((e) => setError(e.message));
  }, [token]);

  return (
    <div className="page">
      <Nav />
      <main className="shell">
        <div className="form-wrap">
          <Link href="/" className="back-link">
            <ArrowLeft size={14} /> Back to championship home
          </Link>
          <span className="eyebrow">TRACK YOUR TEAM</span>
          <h1 className="form-title">REGISTRATION STATUS.</h1>
          {error && <div className="notice error">{error}</div>}
          {!b && !error ? (
            <ChampionshipLoader
              variant="inline"
              label="LOADING REGISTRATION STATUS…"
              sublabel="Verifying team approval and entry pass availability"
            />
          ) : (
            b && (
              <div className="panel">
                <span className={'status-pill ' + b.status}>{b.status}</span>
                <h2 style={{ marginTop: 16 }}>{b.teamName}</h2>
                <p className="muted">
                  {b.collegeName} · {b.sport}
                </p>
                <div className="feature-list">
                  <div>
                    <strong>Registration reference</strong>
                    <small>{b.reference}</small>
                  </div>
                  <div>
                    <strong>Team leader</strong>
                    <small>{b.leaderName}</small>
                  </div>
                  <div>
                    <strong>Registration fee</strong>
                    <small>₹{b.amount.toLocaleString('en-IN')}</small>
                  </div>
                  {b.invoiceNumber && (
                    <div>
                      <strong>Invoice number</strong>
                      <small>{b.invoiceNumber}</small>
                    </div>
                  )}
                </div>
                {b.status === 'PENDING' && (
                  <div className="notice warn">
                    Payment evidence submitted. The committee is reviewing your UTR against the
                    actual payment records. Your pass is not yet valid.
                  </div>
                )}
                {b.status === 'REJECTED' && (
                  <div className="notice error">
                    Registration not approved. Reason:{' '}
                    {b.rejectionReason || 'Contact organizers for clarification.'}
                  </div>
                )}
                {b.status === 'APPROVED' && (
                  <>
                    <div className="notice success">
                      Payment verified — your team&apos;s entry pass and paid receipt are ready.{' '}
                      {b.emailSentAt
                        ? 'They have also been emailed to the team leader.'
                        : 'Email delivery is pending; you can download them here.'}
                    </div>
                    <div className="inline-actions" style={{ marginTop: 20 }}>
                      <a className="btn" href={`/api/registration/${token}/pass`}>
                        Download official pass ↓
                      </a>
                      <a className="btn alt" href={`/api/registration/${token}/receipt`}>
                        Download verified receipt ↓
                      </a>
                    </div>
                    {b.checkedInAt && (
                      <p className="subtle">
                        Team checked in at {new Date(b.checkedInAt).toLocaleString('en-IN')}.
                      </p>
                    )}
                  </>
                )}
                <p className="subtle" style={{ marginTop: 22 }}>
                  Keep this status page URL private — anyone with the link can see your
                  registration and download approved documents.
                </p>
              </div>
            )
          )}
          <Link href="/" className="btn alt">
            Back to home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
