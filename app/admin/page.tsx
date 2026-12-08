'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AdminShell, { type Admin } from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';
import { RefreshCw, Radio } from 'lucide-react';

type SportBreakdown = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

type RecentBooking = {
  id: string;
  reference: string;
  teamName: string;
  collegeName: string;
  sport: 'CRICKET' | 'FOOTBALL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  amount: number;
  utr: string;
  createdAt: string;
  checkedInAt: string | null;
};

type Stats = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  checkins: number;
  revenue: number;
  pendingRevenue: number;
  bySport: {
    CRICKET: SportBreakdown;
    FOOTBALL: SportBreakdown;
  };
  limits: {
    CRICKET: number | null;
    FOOTBALL: number | null;
  };
  registrationOpen: boolean;
  recent: RecentBooking[];
  serverTime: string;
};

const POLL_INTERVAL_MS = 5000;

export default function AdminHome() {
  return <AdminShell>{(admin) => <AdminContent admin={admin} />}</AdminShell>;
}

function AdminContent({ admin }: { admin: Admin }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [live, setLive] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const inFlight = useRef(false);

  const loadStats = useCallback(async (manual = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (manual) setRefreshing(true);
    try {
      const r = await fetch(`/api/admin/stats?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) {
        const errBody = await r.json().catch(() => ({}));
        throw new Error(errBody.error || `Failed to load stats (${r.status})`);
      }
      const d: Stats = await r.json();
      setStats(d);
      setError('');
      setLastUpdated(new Date(d.serverTime || Date.now()).toLocaleTimeString('en-IN'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load live stats');
    } finally {
      inFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadStats();
      }
    }, POLL_INTERVAL_MS);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        loadStats();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [live, loadStats]);

  return (
    <>
      <div
        className="panel"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          padding: '14px 18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className={`status-pill ${live ? 'APPROVED' : ''}`}>
            <Radio size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {live ? 'LIVE SYNC (5s)' : 'PAUSED'}
          </span>
          {stats && (
            <span className={`status-pill ${stats.registrationOpen ? 'APPROVED' : 'REJECTED'}`}>
              REGISTRATIONS {stats.registrationOpen ? 'OPEN' : 'CLOSED'}
            </span>
          )}
          <span className="subtle">
            {loading
              ? 'Loading live data…'
              : lastUpdated
                ? `Last synced: ${lastUpdated}`
                : 'Ready'}
          </span>
        </div>
        <div className="inline-actions">
          <button
            type="button"
            className="btn small ghost"
            onClick={() => setLive((v) => !v)}
          >
            {live ? 'Pause live sync' : 'Resume live sync'}
          </button>
          <button
            type="button"
            className="btn small alt"
            disabled={refreshing}
            onClick={() => loadStats(true)}
          >
            <RefreshCw size={13} />
            {refreshing ? 'Refreshing…' : 'Refresh now'}
          </button>
        </div>
      </div>

      {error && (
        <div className="notice error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {loading && !stats ? (
        <ChampionshipLoader
          variant="inline"
          label="SYNCING LIVE CHAMPIONSHIP METRICS…"
          sublabel="Pulling real-time team counts and revenue totals"
        />
      ) : (
      <div className="stats-grid">
        {[
          { k: 'All registrations', v: stats?.total },
          { k: 'Pending verification', v: stats?.pending },
          { k: 'Approved teams', v: stats?.approved },
          { k: 'Total check-ins', v: stats?.checkins },
        ].map((x) => (
          <div className="stat" key={x.k}>
            <label>{x.k}</label>
            <strong>{x.v ?? '—'}</strong>
          </div>
        ))}
      </div>
      )}

      <div className="form-grid" style={{ marginTop: 20 }}>
        <div className="panel">
          <span className="eyebrow">PAYMENTS & REVENUE</span>
          <h2 style={{ margin: '10px 0 6px' }}>
            ₹{(stats?.revenue || 0).toLocaleString('en-IN')}
          </h2>
          <p className="subtle" style={{ margin: 0 }}>
            Approved fee total · Pending verification: ₹
            {(stats?.pendingRevenue || 0).toLocaleString('en-IN')} · Rejected:{' '}
            {stats?.rejected ?? 0}
          </p>
        </div>

        <div className="panel">
          <span className="eyebrow">SPORT SLOTS BREAKDOWN</span>
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            {(['CRICKET', 'FOOTBALL'] as const).map((sp) => {
              const b = stats?.bySport?.[sp];
              const limit = stats?.limits?.[sp];
              const activeCount = b ? b.approved + b.pending : 0;
              return (
                <div
                  key={sp}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    fontSize: 13,
                    borderBottom: '1px solid #264558',
                    paddingBottom: 8,
                  }}
                >
                  <strong>{sp === 'CRICKET' ? 'Cricket (Men)' : 'Football (Men)'}</strong>
                  <span className="subtle">
                    {b
                      ? `${b.approved} approved · ${b.pending} pending · ${b.rejected} rejected (${activeCount}/${limit ?? '∞'} slots)`
                      : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <h2 style={{ margin: 0 }}>Live recent registrations</h2>
          <Link href="/admin/bookings" className="btn small alt">
            Manage all registrations →
          </Link>
        </div>
        <div className="table-wrap booking-desktop-table">
          <table className="table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Team / College</th>
                <th>Sport</th>
                <th>UTR</th>
                <th>Status</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {stats?.recent?.map((b) => (
                <tr key={b.id}>
                  <td>{b.reference}</td>
                  <td>
                    <strong>{b.teamName}</strong>
                    <br />
                    <span className="muted">{b.collegeName}</span>
                  </td>
                  <td>{b.sport}</td>
                  <td>{b.utr}</td>
                  <td>
                    <span className={`status-pill ${b.status}`}>{b.status}</span>
                  </td>
                  <td>{new Date(b.createdAt).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats && !stats.recent.length && (
            <div className="notice">No registrations recorded yet.</div>
          )}
        </div>
        <div className="booking-mobile-cards">
          {stats && !stats.recent.length ? (
            <div className="notice">No registrations recorded yet.</div>
          ) : (
            stats?.recent?.map((b) => (
              <div className="booking-mobile-card" key={b.id}>
                <div className="booking-mobile-card-head">
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: 15 }}>{b.teamName}</strong>
                    <span className="subtle">{b.collegeName}</span>
                  </div>
                  <span className={`status-pill ${b.status}`}>{b.status}</span>
                </div>
                <div className="booking-mobile-meta">
                  <div>
                    <label>Reference</label>
                    <span>{b.reference}</span>
                  </div>
                  <div>
                    <label>Sport / UTR</label>
                    <span>
                      {b.sport} · {b.utr}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="panel">
        <h2>Quick actions</h2>
        <div className="inline-actions">
          <Link href="/admin/bookings" className="btn">
            Review registrations
          </Link>
          <Link href="/admin/scan" className="btn alt">
            Scan entry QR
          </Link>
          {admin.role === 'SUPER_ADMIN' && (
            <Link href="/admin/settings" className="btn ghost">
              Payment QR settings (super admin)
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
