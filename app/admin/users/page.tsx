'use client';
import { useState, useEffect, useCallback } from 'react';
import AdminShell from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  sport: string | null;
  active: boolean;
};

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [d, setD] = useState({
    name: '',
    email: '',
    password: '',
    role: 'COORDINATOR',
    sport: 'CRICKET',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/users', { cache: 'no-store' });
      const x = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(x.error || 'Failed to load organizers');
      setUsers(x.users || []);
    } catch (e) {
      setIsError(true);
      setMessage(e instanceof Error ? e.message : 'Unable to load organizers');
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      const r = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...d, sport: d.role === 'ADMIN' ? null : d.sport }),
      });
      const x = await r.json().catch(() => ({}));
      if (!r.ok) {
        setIsError(true);
        return setMessage(x.error || 'Could not create admin');
      }
      setMessage('Admin created successfully');
      setD({ name: '', email: '', password: '', role: 'COORDINATOR', sport: 'CRICKET' });
      await load();
    } catch {
      setIsError(true);
      setMessage('Network error creating organizer');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      {() => (
        <>
          <h2 className="admin-page-heading">
            ORGANIZER ACCOUNTS.
          </h2>
          <div className="panel">
            <h2>Create admin / coordinator</h2>
            <form onSubmit={create}>
              <div className="form-grid">
                <div className="field">
                  <label>Name</label>
                  <input
                    required
                    value={d.name}
                    onChange={(e) => setD((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label>Email</label>
                  <input
                    required
                    type="email"
                    value={d.email}
                    onChange={(e) => setD((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label>Temporary password (minimum 12 characters)</label>
                  <input
                    required
                    minLength={12}
                    type="password"
                    value={d.password}
                    onChange={(e) => setD((p) => ({ ...p, password: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select
                    value={d.role}
                    onChange={(e) => setD((p) => ({ ...p, role: e.target.value }))}
                  >
                    <option value="COORDINATOR">Coordinator (view &amp; scan)</option>
                    <option value="ADMIN">Admin (verify &amp; approve)</option>
                  </select>
                </div>
                {d.role === 'COORDINATOR' && (
                  <div className="field">
                    <label>Assigned sport</label>
                    <select
                      value={d.sport}
                      onChange={(e) => setD((p) => ({ ...p, sport: e.target.value }))}
                    >
                      <option>CRICKET</option>
                      <option>FOOTBALL</option>
                    </select>
                  </div>
                )}
              </div>
              {message && (
                <div className={`notice ${isError ? 'error' : 'success'}`}>{message}</div>
              )}
              <button className="btn" disabled={busy} style={{ marginTop: 15 }}>
                {busy ? 'Adding…' : 'Add organizer'}
              </button>
            </form>
          </div>
          {initialLoading ? (
            <ChampionshipLoader
              variant="inline"
              label="LOADING ORGANIZER ACCOUNTS…"
              sublabel="Fetching authorized coordinator and admin list"
            />
          ) : (
          <>
          <div className="table-wrap booking-desktop-table">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Sport access</th>
                  <th>Active</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.sport || 'Both'}</td>
                    <td>{u.active ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="booking-mobile-cards">
            {users.map((u) => (
              <div className="booking-mobile-card" key={u.id}>
                <div className="booking-mobile-card-head">
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: 15 }}>{u.name}</strong>
                    <span className="subtle">{u.email}</span>
                  </div>
                  <span className={'status-pill ' + (u.active ? 'APPROVED' : 'REJECTED')}>
                    {u.active ? 'ACTIVE' : 'DISABLED'}
                  </span>
                </div>
                <div className="booking-mobile-meta">
                  <div>
                    <label>Role</label>
                    <span>{u.role}</span>
                  </div>
                  <div>
                    <label>Sport access</label>
                    <span>{u.sport || 'Both'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
          )}
          <p className="subtle">
            For password resets and disabling accounts, use an approved administrator database
            procedure. Do not share credentials by email or chat.
          </p>
        </>
      )}
    </AdminShell>
  );
}
