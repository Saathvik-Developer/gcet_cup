'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Nav from './Nav';
import {
  LayoutDashboard,
  ClipboardList,
  Settings,
  ScanLine,
  Users,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

export type Admin = {
  id: string;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'COORDINATOR';
  sport: string | null;
};

let cachedAdmin: Admin | null = null;

export default function AdminShell({ children }: { children: (admin: Admin) => React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(cachedAdmin);
  const [loading, setLoading] = useState(!cachedAdmin);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) return { user: null };
        return r.json();
      })
      .then((x) => {
        if (!active) return;
        if (!x?.user) {
          cachedAdmin = null;
          setAdmin(null);
          router.replace('/admin/login');
        } else {
          cachedAdmin = x.user;
          setAdmin(x.user);
        }
      })
      .catch(() => {
        if (!active) return;
        cachedAdmin = null;
        setAdmin(null);
        router.replace('/admin/login');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    cachedAdmin = null;
    setMenuOpen(false);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  const navLinkStyle = (href: string) =>
    pathname === href ? { background: '#143649', color: 'white', fontWeight: 700 } : undefined;

  const renderLinks = (onNavigate?: () => void) => (
    <>
      <div className="eyebrow">COMMAND CENTER</div>
      <Link href="/admin" style={navLinkStyle('/admin')} onClick={onNavigate}>
        <LayoutDashboard size={16} /> Overview
      </Link>
      <Link href="/admin/bookings" style={navLinkStyle('/admin/bookings')} onClick={onNavigate}>
        <ClipboardList size={16} /> Registrations
      </Link>
      <Link href="/admin/scan" style={navLinkStyle('/admin/scan')} onClick={onNavigate}>
        <ScanLine size={16} /> Gate scanner
      </Link>
      {admin?.role === 'SUPER_ADMIN' && (
        <>
          <Link
            href="/admin/settings"
            style={navLinkStyle('/admin/settings')}
            onClick={onNavigate}
          >
            <Settings size={16} /> Payment settings
          </Link>
          <Link href="/admin/users" style={navLinkStyle('/admin/users')} onClick={onNavigate}>
            <Users size={16} /> Admin users
          </Link>
        </>
      )}
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          logout();
        }}
      >
        <LogOut size={16} /> Logout
      </a>
    </>
  );

  return (
    <div className="page">
      <Nav />
      {loading ? (
        <div className="shell section">Checking admin session…</div>
      ) : (
        admin && (
          <div className="admin-layout">
            <div className="admin-mobile-bar">
              <button
                type="button"
                className="btn small alt"
                aria-expanded={menuOpen}
                aria-controls="admin-mobile-drawer"
                onClick={() => setMenuOpen((v) => !v)}
              >
                {menuOpen ? <X size={16} /> : <Menu size={16} />}
                <span>{menuOpen ? 'Close admin menu' : 'Admin menu'}</span>
              </button>
              <span className="status-pill APPROVED" style={{ fontSize: 10 }}>
                {admin.role.replace('_', ' ')}
              </span>
            </div>
            {menuOpen && (
              <aside id="admin-mobile-drawer" className="sidebar admin-mobile-drawer">
                {renderLinks(() => setMenuOpen(false))}
              </aside>
            )}
            <aside className="sidebar admin-desktop-sidebar">{renderLinks()}</aside>
            <main className="admin-main">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  marginBottom: 22,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span className="eyebrow">GCET CUP 2027 / ADMIN</span>
                  <h1 style={{ font: '800 33px Barlow Condensed', margin: '7px 0' }}>
                    EVENT CONTROL CENTER
                  </h1>
                </div>
                <span className="status-pill APPROVED">
                  {admin.name} · {admin.role.replace('_', ' ')}
                </span>
              </div>
              {children(admin)}
            </main>
          </div>
        )
      )}
    </div>
  );
}
