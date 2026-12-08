'use client';

import Image from 'next/image';
import { useEffect, useState, useCallback, useRef } from 'react';
import AdminShell, { type Admin } from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Maximize2,
  RefreshCw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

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

type ProofPreview = {
  loading: boolean;
  url: string | null;
  contentType: string;
  error: string;
};

const EMPTY_PROOF: ProofPreview = {
  loading: false,
  url: null,
  contentType: '',
  error: '',
};

export default function Bookings() {
  const [items, setItems] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [sport, setSport] = useState('');
  const [status, setStatus] = useState('');
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [busyAction, setBusyAction] = useState<'approve' | 'reject' | 'delete' | null>(
    null
  );
  const [confirmMode, setConfirmMode] = useState<'approve' | 'reject' | 'delete' | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalFeedback, setModalFeedback] = useState<{
    type: 'success' | 'warn' | 'error';
    text: string;
  } | null>(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [paymentPreview, setPaymentPreview] = useState<ProofPreview>(EMPTY_PROOF);
  const [collegePreview, setCollegePreview] = useState<ProofPreview>(EMPTY_PROOF);
  const [zoomed, setZoomed] = useState<{
    title: string;
    url: string;
    isPdf: boolean;
  } | null>(null);

  const inFlight = useRef(false);

  // Debounce search text cleanly
  useEffect(() => {
    const id = window.setTimeout(() => {
      setQ(qInput);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(id);
  }, [qInput]);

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
      if (document.visibilityState === 'visible' && !busyAction) {
        load();
      }
    }, 8000);
    const onFocus = () => {
      if (document.visibilityState === 'visible' && !busyAction) {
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
  }, [load, busyAction]);

  // Inline blob preloader whenever a booking modal is opened
  useEffect(() => {
    setConfirmMode(null);
    setRejectReason('');
    setModalFeedback(null);
    setZoomed(null);

    if (!selected) {
      setPaymentPreview(EMPTY_PROOF);
      setCollegePreview(EMPTY_PROOF);
      return;
    }

    const controller = new AbortController();
    const createdUrls: string[] = [];

    async function loadProof(
      kind: 'payment' | 'college',
      setter: React.Dispatch<React.SetStateAction<ProofPreview>>
    ) {
      setter({ loading: true, url: null, contentType: '', error: '' });
      try {
        const res = await fetch(`/api/admin/file/${kind}/${selected!.id}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Unable to load ${kind} proof (${res.status})`);
        const contentType = res.headers.get('content-type') || 'application/octet-stream';
        const blob = await res.blob();
        if (controller.signal.aborted) return;
        const objectUrl = URL.createObjectURL(blob);
        createdUrls.push(objectUrl);
        setter({ loading: false, url: objectUrl, contentType, error: '' });
      } catch (err) {
        if (controller.signal.aborted) return;
        setter({
          loading: false,
          url: null,
          contentType: '',
          error: err instanceof Error ? err.message : 'Preview unavailable',
        });
      }
    }

    loadProof('payment', setPaymentPreview);
    loadProof('college', setCollegePreview);

    return () => {
      controller.abort();
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!zoomed && !selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(null);
        else if (!busyAction) setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed, selected, busyAction]);

  async function runApprove(b: Booking) {
    setBusyAction('approve');
    setModalFeedback(null);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/approve`, {
        method: 'POST',
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Approval failed');

      setConfirmMode(null);
      const updatedFields: Partial<Booking> = {
        status: 'APPROVED',
        rejectionReason: null,
        emailSentAt: data.emailSent ? new Date().toISOString() : b.emailSentAt,
        emailError: data.emailSent ? null : data.message || 'Email delivery failed',
      };
      setSelected((prev) => (prev && prev.id === b.id ? { ...prev, ...updatedFields } : prev));
      setItems((prev) =>
        prev.map((row) => (row.id === b.id ? { ...row, ...updatedFields } : row))
      );

      if (data.emailSent) {
        const msg = `Approved ${b.teamName} (${b.reference}) · Receipt ${data.invoiceNumber} issued & pass emailed.`;
        setNotice(msg);
        setModalFeedback({ type: 'success', text: msg });
      } else {
        const msg = `Approved ${b.teamName} (${data.invoiceNumber}), but email delivery failed. Configure SMTP and click Resend pass email.`;
        setNotice(msg);
        setModalFeedback({ type: 'warn', text: msg });
      }

      load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Approval failed';
      setModalFeedback({ type: 'error', text: msg });
      setError(msg);
    } finally {
      setBusyAction(null);
    }
  }

  async function runReject(b: Booking) {
    const reason = rejectReason.trim();
    if (reason.length < 5) {
      setModalFeedback({
        type: 'error',
        text: 'Enter a clear rejection reason (minimum 5 characters).',
      });
      return;
    }

    setBusyAction('reject');
    setModalFeedback(null);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Rejection failed');

      setConfirmMode(null);
      setSelected((prev) =>
        prev && prev.id === b.id
          ? { ...prev, status: 'REJECTED', rejectionReason: reason }
          : prev
      );
      setNotice(`Rejected ${b.teamName} (${b.reference}).`);
      setModalFeedback({
        type: 'warn',
        text: `Registration ${b.reference} marked as REJECTED.`,
      });
      load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Rejection failed';
      setModalFeedback({ type: 'error', text: msg });
      setError(msg);
    } finally {
      setBusyAction(null);
    }
  }

  async function runDelete(b: Booking) {
    setBusyAction('delete');
    setModalFeedback(null);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/bookings/${b.id}`, { method: 'DELETE' });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `Delete failed (${r.status})`);
      if (selected?.id === b.id) setSelected(null);
      setConfirmMode(null);
      setNotice(`Deleted ${b.reference} (${b.teamName}). Counts updated.`);
      if (items.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await load();
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Delete failed';
      setModalFeedback({ type: 'error', text: msg });
      setError(msg);
    } finally {
      setBusyAction(null);
    }
  }

  const collegeIsPdf =
    collegePreview.contentType.toLowerCase().includes('pdf') ||
    collegePreview.contentType === 'application/pdf';

  return (
    <AdminShell>
      {(admin: Admin) => (
        <>
          <div className="section-heading">
            <div>
              <h2 className="admin-page-heading">TEAM REGISTRATIONS</h2>
              <p className="subtle">
                {total} matching submissions. Review screenshots and college proofs inline
                before approving.
                {lastUpdated ? ` · Synced ${lastUpdated}` : ''}
              </p>
            </div>
          </div>

          <div className="filters">
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Search team, reference, college, UTR"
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
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {error && <div className="notice error">{error}</div>}
          {notice && (
            <div className="notice success" style={{ marginBottom: 14 }}>
              {notice}
            </div>
          )}

          {initialLoading ? (
            <ChampionshipLoader
              variant="inline"
              label="LOADING REGISTRATIONS…"
              sublabel="Fetching submitted squads, UTR proofs and statuses"
            />
          ) : !items.length ? (
            <div className="notice">No registrations match these filters.</div>
          ) : (
            <>
              <div className="table-wrap booking-desktop-table">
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
                          <div
                            className="inline-actions"
                            style={{ gap: 6, flexWrap: 'nowrap' }}
                          >
                            <button
                              className="btn small alt"
                              onClick={() => setSelected(b)}
                            >
                              Review
                            </button>
                            {admin.role !== 'COORDINATOR' && (
                              <button
                                className="btn small danger"
                                disabled={busyAction !== null}
                                onClick={() => {
                                  setSelected(b);
                                  setConfirmMode('delete');
                                }}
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
              </div>

              <div className="booking-mobile-cards">
                {items.map((b) => (
                  <div className="booking-mobile-card" key={b.id}>
                    <div className="booking-mobile-card-head">
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block', fontSize: 16 }}>
                          {b.teamName}
                        </strong>
                        <span className="subtle">{b.collegeName}</span>
                      </div>
                      <span className={'status-pill ' + b.status}>{b.status}</span>
                    </div>
                    <div className="booking-mobile-meta">
                      <div>
                        <label>Reference</label>
                        <span>{b.reference}</span>
                      </div>
                      <div>
                        <label>Sport / Fee</label>
                        <span>
                          {b.sport} · ₹{b.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <label>UTR</label>
                        <span>{b.utr}</span>
                      </div>
                      <div>
                        <label>Leader</label>
                        <span>{b.leaderName}</span>
                      </div>
                    </div>
                    <div className="inline-actions">
                      <button
                        className="btn small alt"
                        style={{ flex: '1 1 130px' }}
                        onClick={() => setSelected(b)}
                      >
                        Review proofs
                      </button>
                      {admin.role !== 'COORDINATOR' && (
                        <button
                          className="btn small danger"
                          disabled={busyAction !== null}
                          onClick={() => {
                            setSelected(b);
                            setConfirmMode('delete');
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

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
            <div
              className="dialog-cover"
              onClick={() => {
                if (!busyAction) setSelected(null);
              }}
            >
              <div className="dialog" onClick={(e) => e.stopPropagation()}>
                <div className="dialog-head">
                  <div style={{ minWidth: 0 }}>
                    <span className="eyebrow">REGISTRATION REVIEW</span>
                    <h2
                      style={{
                        fontFamily:
                          'var(--font-display), var(--font-condensed), sans-serif',
                        fontWeight: 800,
                        fontSize: 'clamp(22px, 3vw, 30px)',
                        margin: '8px 0',
                      }}
                    >
                      {selected.teamName}
                    </h2>
                  </div>
                  <button
                    className="btn small ghost"
                    disabled={busyAction !== null}
                    onClick={() => setSelected(null)}
                  >
                    <X size={15} /> Close
                  </button>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                    marginBottom: 8,
                  }}
                >
                  <span className={'status-pill ' + selected.status}>
                    {selected.status}
                  </span>
                  {selected.emailSentAt && (
                    <span className="status-pill APPROVED">PASS EMAILED</span>
                  )}
                </div>

                <p className="subtle">
                  {selected.reference} · {selected.sport} · Submitted{' '}
                  {new Date(selected.createdAt).toLocaleString('en-IN')}
                </p>

                <div className="feature-list">
                  <div>
                    <strong>Team leader / contact</strong>
                    <small>
                      {selected.leaderName} · {selected.leaderEmail} ·{' '}
                      {selected.leaderPhone}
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
                      Amount ₹{selected.amount.toLocaleString('en-IN')} · UTR{' '}
                      <strong>{selected.utr}</strong> · Payee UPI {selected.paymentUpiId}{' '}
                      · QR v{selected.paymentConfigVersion}
                    </small>
                  </div>
                  <div>
                    <strong>Squad ({selected.players.length})</strong>
                    <small>{selected.players.join(' · ')}</small>
                  </div>
                </div>

                <h3 style={{ marginTop: 18, marginBottom: 10 }}>
                  Submitted proofs (inline preview)
                </h3>

                <div className="proofs">
                  {/* Payment Proof Preview Box */}
                  <div className="proof-box">
                    <div className="proof-header">
                      <span className="subtle" style={{ fontWeight: 700 }}>
                        Payment screenshot
                      </span>
                      {paymentPreview.url && (
                        <div className="inline-actions" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="btn small ghost"
                            onClick={() =>
                              setZoomed({
                                title: `Payment Proof · ${selected.reference} · UTR ${selected.utr}`,
                                url: paymentPreview.url!,
                                isPdf: false,
                              })
                            }
                          >
                            <Maximize2 size={13} /> Zoom
                          </button>
                          <a
                            className="btn small ghost"
                            href={paymentPreview.url}
                            download={`${selected.reference}-payment-proof`}
                          >
                            <Download size={13} /> Save
                          </a>
                        </div>
                      )}
                    </div>
                    <div className="proof-preview-stage">
                      {paymentPreview.loading ? (
                        <span
                          className="subtle"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                        >
                          <Loader2 size={16} className="spin" /> Loading payment
                          screenshot…
                        </span>
                      ) : paymentPreview.error ? (
                        <div className="notice error" style={{ width: '100%' }}>
                          {paymentPreview.error}
                        </div>
                      ) : paymentPreview.url ? (
                        <button
                          type="button"
                          className="proof-preview-btn"
                          title="Click to expand preview"
                          onClick={() =>
                            setZoomed({
                              title: `Payment Proof · ${selected.reference} · UTR ${selected.utr}`,
                              url: paymentPreview.url!,
                              isPdf: false,
                            })
                          }
                        >
                          <Image
                            unoptimized
                            src={paymentPreview.url}
                            alt="Payment screenshot preview"
                            width={520}
                            height={360}
                          />
                          <span className="proof-zoom-badge">
                            <Maximize2 size={11} /> Expand
                          </span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* College ID Document Preview Box */}
                  <div className="proof-box">
                    <div className="proof-header">
                      <span className="subtle" style={{ fontWeight: 700 }}>
                        College ID / document
                      </span>
                      {collegePreview.url && (
                        <div className="inline-actions" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="btn small ghost"
                            onClick={() =>
                              setZoomed({
                                title: `College ID Proof · ${selected.teamName}`,
                                url: collegePreview.url!,
                                isPdf: collegeIsPdf,
                              })
                            }
                          >
                            <Maximize2 size={13} /> Expand
                          </button>
                          <a
                            className="btn small ghost"
                            href={collegePreview.url}
                            download={`${selected.reference}-college-id`}
                          >
                            <Download size={13} /> Save
                          </a>
                        </div>
                      )}
                    </div>
                    <div className="proof-preview-stage">
                      {collegePreview.loading ? (
                        <span
                          className="subtle"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                        >
                          <Loader2 size={16} className="spin" /> Loading college ID
                          document…
                        </span>
                      ) : collegePreview.error ? (
                        <div className="notice error" style={{ width: '100%' }}>
                          {collegePreview.error}
                        </div>
                      ) : collegePreview.url ? (
                        collegeIsPdf ? (
                          <div style={{ width: '100%' }}>
                            <iframe
                              src={collegePreview.url}
                              title="College ID PDF preview"
                              className="proof-pdf-frame"
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="proof-preview-btn"
                            title="Click to expand preview"
                            onClick={() =>
                              setZoomed({
                                title: `College ID Proof · ${selected.teamName}`,
                                url: collegePreview.url!,
                                isPdf: false,
                              })
                            }
                          >
                            <Image
                              unoptimized
                              src={collegePreview.url}
                              alt="College ID proof preview"
                              width={520}
                              height={360}
                            />
                            <span className="proof-zoom-badge">
                              <FileText size={11} /> Expand
                            </span>
                          </button>
                        )
                      ) : null}
                    </div>
                  </div>
                </div>

                {selected.rejectionReason && (
                  <p className="notice error" style={{ marginTop: 14 }}>
                    Reason: {selected.rejectionReason}
                  </p>
                )}
                {selected.emailError && !modalFeedback && (
                  <p className="notice warn" style={{ marginTop: 14 }}>
                    Email delivery status: {selected.emailError}
                  </p>
                )}

                {modalFeedback && (
                  <div
                    className={`notice ${modalFeedback.type}`}
                    style={{ marginTop: 14 }}
                  >
                    {modalFeedback.text}
                  </div>
                )}

                {busyAction === 'approve' && (
                  <div style={{ marginTop: 14 }}>
                    <div className="gcet-telemetry-track" style={{ width: '100%' }}>
                      <div className="gcet-telemetry-beam" />
                    </div>
                    <p
                      className="subtle"
                      style={{
                        marginTop: 8,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        color: 'var(--orange-primary)',
                      }}
                    >
                      <Loader2 size={14} className="spin" /> Issuing verified receipt,
                      generating team pass QR &amp; sending email…
                    </p>
                  </div>
                )}

                {confirmMode === 'approve' && !busyAction && (
                  <div className="inline-confirm-bar">
                    <span style={{ fontSize: 13 }}>
                      Confirm ₹{selected.amount.toLocaleString('en-IN')} UTR{' '}
                      <strong>{selected.utr}</strong> matches your bank statement?
                    </span>
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => runApprove(selected)}
                      >
                        <CheckCircle2 size={14} /> Confirm &amp; send pass
                      </button>
                      <button
                        type="button"
                        className="btn small ghost"
                        onClick={() => setConfirmMode(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {confirmMode === 'reject' && !busyAction && (
                  <div className="inline-confirm-bar" style={{ display: 'grid', gap: 10 }}>
                    <label style={{ fontSize: 13, fontWeight: 600 }}>
                      Rejection reason (minimum 5 characters)
                    </label>
                    <input
                      className="input"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="e.g. UTR did not match bank credit or incomplete college ID"
                      style={{
                        width: '100%',
                        minHeight: 40,
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: '1px solid var(--glass-border)',
                        background: 'var(--surface-deep)',
                        color: '#fff',
                      }}
                    />
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="btn small danger"
                        onClick={() => runReject(selected)}
                      >
                        <XCircle size={14} /> Confirm rejection
                      </button>
                      <button
                        type="button"
                        className="btn small ghost"
                        onClick={() => setConfirmMode(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {confirmMode === 'delete' && !busyAction && (
                  <div className="inline-confirm-bar">
                    <span style={{ fontSize: 13 }}>
                      Permanently delete <strong>{selected.reference}</strong> (
                      {selected.teamName}) and remove uploaded proofs?
                    </span>
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="btn small danger"
                        onClick={() => runDelete(selected)}
                      >
                        <Trash2 size={14} /> Yes, delete entry
                      </button>
                      <button
                        type="button"
                        className="btn small ghost"
                        onClick={() => setConfirmMode(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="inline-actions" style={{ marginTop: 22 }}>
                  {selected.status === 'PENDING' && admin.role !== 'COORDINATOR' && (
                    <>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyAction !== null}
                        onClick={() => setConfirmMode('approve')}
                      >
                        {busyAction === 'approve' ? (
                          <>
                            <Loader2 size={16} className="spin" /> Approving &amp; emailing…
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={16} /> Approve &amp; email pass
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn danger"
                        disabled={busyAction !== null}
                        onClick={() => setConfirmMode('reject')}
                      >
                        {busyAction === 'reject' ? (
                          <>
                            <Loader2 size={16} className="spin" /> Rejecting…
                          </>
                        ) : (
                          'Reject'
                        )}
                      </button>
                    </>
                  )}
                  {selected.status === 'APPROVED' &&
                    !selected.emailSentAt &&
                    admin.role !== 'COORDINATOR' && (
                      <button
                        type="button"
                        className="btn"
                        disabled={busyAction !== null}
                        onClick={() => runApprove(selected)}
                      >
                        {busyAction === 'approve' ? (
                          <>
                            <Loader2 size={16} className="spin" /> Sending pass email…
                          </>
                        ) : (
                          'Resend pass email'
                        )}
                      </button>
                    )}
                  {selected.status === 'APPROVED' && (
                    <span className="notice success">
                      {selected.checkedInAt
                        ? 'Already checked in'
                        : 'Entry QR not yet scanned'}
                    </span>
                  )}
                  {admin.role !== 'COORDINATOR' && (
                    <button
                      type="button"
                      className="btn danger"
                      disabled={busyAction !== null}
                      onClick={() => setConfirmMode('delete')}
                    >
                      {busyAction === 'delete' ? (
                        <>
                          <Loader2 size={16} className="spin" /> Deleting…
                        </>
                      ) : (
                        <>
                          <Trash2 size={15} /> Delete entry
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {zoomed && (
            <div className="proof-lightbox" onClick={() => setZoomed(null)}>
              <div
                className="proof-lightbox-bar"
                onClick={(e) => e.stopPropagation()}
              >
                <strong style={{ fontSize: 14 }}>{zoomed.title}</strong>
                <button
                  type="button"
                  className="btn small alt"
                  onClick={() => setZoomed(null)}
                >
                  <X size={15} /> Close preview
                </button>
              </div>
              <div
                className="proof-lightbox-body"
                onClick={(e) => e.stopPropagation()}
              >
                {zoomed.isPdf ? (
                  <iframe src={zoomed.url} title={zoomed.title} />
                ) : (
                  <Image
                    unoptimized
                    src={zoomed.url}
                    alt={zoomed.title}
                    width={1200}
                    height={900}
                  />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
