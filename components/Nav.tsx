'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export default function Nav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="nav">
      <div className="shell nav-inner">
        <Link
          href="/"
          className="brand"
          aria-label="GCET Cup 2027 home"
          onClick={() => setOpen(false)}
        >
          <Image
            className="college-logo"
            src="/college-logo.png"
            width={48}
            height={48}
            priority
            alt="Geethanjali College logo"
          />
          <span>
            GCET CUP <span style={{ color: 'var(--orange)' }}>2027</span>
            <small>UNITED IN SPORTS</small>
          </span>
        </Link>

        <nav className="navlinks" aria-label="Primary navigation">
          <Link href="/#sports" className="hide-mobile">
            Sports
          </Link>
          <Link href="/#how" className="hide-mobile">
            How it works
          </Link>
          <Link href="/admin/login" className="hide-mobile">
            Admin
          </Link>
          <Link href="/register" className="btn small nav-cta">
            Register <span>↗</span>
          </Link>
          <button
            type="button"
            className="hamburger-btn"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>
      </div>

      {open && (
        <nav id="mobile-nav-drawer" className="mobile-menu" aria-label="Mobile navigation">
          <div className="shell mobile-menu-inner">
            <Link href="/" onClick={() => setOpen(false)}>
              Home
            </Link>
            <Link href="/#sports" onClick={() => setOpen(false)}>
              Sports &amp; Prizes
            </Link>
            <Link href="/#how" onClick={() => setOpen(false)}>
              How it works
            </Link>
            <Link href="/admin/login" onClick={() => setOpen(false)}>
              Admin Portal
            </Link>
            <Link
              href="/register"
              className="btn small"
              style={{ width: '100%', marginTop: 6 }}
              onClick={() => setOpen(false)}
            >
              Register Your Team ↗
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
