'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import AdminShell, { type Admin } from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';

type Booking = {
  id: string;
  reference: string;
  sport: string;
  status: string;
  teamName: string;
  collegeName: string;
  collegeLocation: string;
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
  captainName: string;
  players: string[];
  utr: string;
  amount: number;
  paymentUpiId: string;
  paymentConfigVersion: number;
  createdAt: string;
  emailSentAt: string | null;
  emailError: string | null;
  checkedInAt: string | null;
  rejectionReason: string | null;
};

export default function Bookings() {
  const [items, setItems] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [sport, setSport] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const query = new URLSearchParams({
        page: String(page),
        sport,
        status,
        q,
        t: String(Date.now()),
      });
      const r = await fetch('/api/admin/bookings?' + query, { cache: 'no-store' });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load bookings (${r.status})`);
      }
      const d = await r.json();
      setItems(d.items);
      setTotal(d.total);
      setPages(d.pages);
      setError('');
      setLastUpdated(new Date().toLocaleTimeString('en-IN'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to refresh registrations');
    } finally {
      inFlight.current = false;
      setInitialLoading(false);
    }
  }, [page, sport, status, q]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !busy) {
        load();
      }
    }, 8000);
    const onFocus = () => {
      if (document.visibilityState === 'visible' && !busy) {
        load();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [load, busy]);

  async function act(action: 'approve' | 'reject', b: Booking) {
    if (
      !confirm(
        action === 'approve'
          ? `Have you independently confirmed that UTR ${b.utr} settled for ₹${b.amount}? Approve ${b.teamName}?`
          : `Reject ${b.teamName}?`
      )
    )
      return;
    let body: BodyInit | undefined;
    if (action === 'reject') {
      const reason = prompt('Enter a clear reason for rejection (minimum 5 characters):');
      if (!reason) return;
      body = JSON.stringify({ reason });
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/${action}`, {
        method: 'POST',
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      if (action === 'approve' && !data.emailSent)
        alert('Payment approved. Email delivery failed — use Resend Pass when SMTP is fixed.');
      setSelected(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  async function remove(b: Booking) {
    if (
      !confirm(
        `Permanently delete registration ${b.reference} (${b.teamName})? This removes the record, any issued receipt, and uploaded proofs, and updates all dashboard counts.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}`, { method: 'DELETE' });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `Delete failed (${r.status})`);
      if (selected?.id === b.id) setSelected(null);
      setNotice(`Deleted ${b.reference} (${b.teamName}). Counts updated.`);
      if (items.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await load();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      {(admin: Admin) => (
        <>
          <div className="section-heading">
            <div>
              <h2 className="heading" style={{ fontSize: 39 }}>
                TEAM REGISTRATIONS
              </h2>
              <p className="subtle">
                {total} matching submissions. Review screenshots and college proofs before approving.
                {lastUpdated ? ` · Synced ${lastUpdated}` : ''}
              </p>
            </div>
          </div>
          <div className="filters">
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Team, reference, college, UTR"
              style={{ flex: '1 1 210px' }}
            />
            <select
              value={sport}
              onChange={(e) => {
                setSport(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Both sports</option>
              <option>CRICKET</option>
              <option>FOOTBALL</option>
            </select>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option>PENDING</option>
              <option>APPROVED</option>
              <option>REJECTED</option>
            </select>
            <button className="btn small alt" onClick={load}>
              Refresh
            </button>
          </div>
          {error && <div className="notice error">{error}</div>}
          {notice && <div className="notice success" style={{ marginBottom: 14 }}>{notice}</div>}
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Team / College</th>
                  <th>Sport</th>
                  <th>Amount</th>
                  <th>UTR</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id}>
                    <td>{b.reference}</td>
                    <td>
                      <strong>{b.teamName}</strong>
                      <br />
                      <span className="muted">{b.collegeName}</span>
                    </td>
                    <td>{b.sport}</td>
                    <td>₹{b.amount.toLocaleString('en-IN')}</td>
                    <td>{b.utr}</td>
                    <td>
                      <span className={'status-pill ' + b.status}>{b.status}</span>
                    </td>
                    <td>
                      <div className="inline-actions" style={{ gap: 6, flexWrap: 'nowrap' }}>
                        <button className="btn small alt" onClick={() => setSelected(b)}>
                          Review
                        </button>
                        {admin.role !== 'COORDINATOR' && (
                          <button
                            className="btn small danger"
                            disabled={busy}
                            onClick={() => remove(b)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {initialLoading ? (
              <ChampionshipLoader
                variant="inline"
                label="LOADING REGISTRATIONS…"
                sublabel="Fetching submitted squads, UTR proofs and statuses"
              />
            ) : (
              !items.length && <div className="notice">No registrations match these filters.</div>
            )}
          </div>
          <div className="inline-actions" style={{ marginTop: 17, alignItems: 'center' }}>
            <button
              className="btn small ghost"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span className="subtle">
              Page {page} of {Math.max(pages, 1)}
            </span>
            <button
              className="btn small ghost"
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
          {selected && (
            <div className="dialog-cover" onClick={() => setSelected(null)}>
              <div className="dialog" onClick={(e) => e.stopPropagation()}>
                <div className="dialog-head">
                  <div>
                    <span className="eyebrow">REGISTRATION REVIEW</span>
                    <h2
                      style={{
                        fontFamily: 'var(--font-display), var(--font-condensed), sans-serif',
                        fontWeight: 800,
                        fontSize: 30,
                        margin: '8px 0',
                      }}
                    >
                      {selected.teamName}
                    </h2>
                  </div>
                  <button className="btn small ghost" onClick={() => setSelected(null)}>
                    Close ✕
                  </button>
                </div>
                <span className={'status-pill ' + selected.status}>{selected.status}</span>
                <p className="subtle">
                  {selected.reference} · {selected.sport} · Submitted{' '}
                  {new Date(selected.createdAt).toLocaleString('en-IN')}
                </p>
                <div className="feature-list">
                  <div>
                    <strong>Team leader / contact</strong>
                    <small>
                      {selected.leaderName} · {selected.leaderEmail} · {selected.leaderPhone}
                    </small>
                  </div>
                  <div>
                    <strong>College / captain</strong>
                    <small>
                      {selected.collegeName}, {selected.collegeLocation} · Captain:{' '}
                      {selected.captainName}
                    </small>
                  </div>
                  <div>
                    <strong>Payment review — verify in bank first</strong>
                    <small>
                      Amount ₹{selected.amount.toLocaleString('en-IN')} · UTR {selected.utr} · Payee
                      UPI {selected.paymentUpiId} · QR version {selected.paymentConfigVersion}
                    </small>
                  </div>
                  <div>
                    <strong>Squad ({selected.players.length})</strong>
                    <small>{selected.players.join(' · ')}</small>
                  </div>
                </div>
                <h3>Submitted documents (private)</h3>
                <div className="proofs">
                  <div>
                    <span className="subtle">Payment screenshot</span>
                    <a
                      href={`/api/admin/file/payment/${selected.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img src={`/api/admin/file/payment/${selected.id}`} alt="Payment proof" />
                      Open original ↗
                    </a>
                  </div>
                  <div>
                    <span className="subtle">College ID / document</span>
                    <a
                      href={`/api/admin/file/college/${selected.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <div className="notice" style={{ height: 110 }}>
                        Open verified college ID file (PDF or image) ↗
                      </div>
                    </a>
                  </div>
                </div>
                {selected.rejectionReason && (
                  <p className="notice error">Reason: {selected.rejectionReason}</p>
                )}
                {selected.emailError && (
                  <p className="notice warn">Email delivery error: {selected.emailError}</p>
                )}
                <div className="inline-actions" style={{ marginTop: 22 }}>
                  {selected.status === 'PENDING' && admin.role !== 'COORDINATOR' && (
                    <>
                      <button
                        className="btn"
                        disabled={busy}
                        onClick={() => act('approve', selected)}
                      >
                        Approve &amp; email pass
                      </button>
                      <button
                        className="btn danger"
                        disabled={busy}
                        onClick={() => act('reject', selected)}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {selected.status === 'APPROVED' &&
                    !selected.emailSentAt &&
                    admin.role !== 'COORDINATOR' && (
                      <button
                        className="btn"
                        disabled={busy}
                        onClick={() => act('approve', selected)}
                      >
                        Resend pass email
                      </button>
                    )}
                  {selected.status === 'APPROVED' && (
                    <span className="notice success">
                      {selected.checkedInAt ? 'Already checked in' : 'Entry QR not yet scanned'}
                    </span>
                  )}
                  {admin.role !== 'COORDINATOR' && (
                    <button
                      className="btn danger"
                      disabled={busy}
                      onClick={() => remove(selected)}
                    >
                      Delete entry
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
