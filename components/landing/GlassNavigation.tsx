'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';

export default function GlassNavigation() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`glass-nav-wrap${scrolled ? ' is-scrolled' : ''}`}>
      <div className="shell">
        <div className="glass-nav-bar">
          <Link
            href="/"
            className="brand"
            aria-label="GCET Cup 2027 home"
            onClick={() => setOpen(false)}
          >
            <Image
              className="fused-nav-logo"
              src="/gcet-cup-logo.png"
              width={56}
              height={42}
              priority
              alt="GCET Cup 2027 official crest"
            />
            <span className="brand-copy">
              <span className="brand-title">
                GCET CUP <span style={{ color: 'var(--orange-primary)' }}>2027</span>
              </span>
              <small>UNITED IN SPORTS</small>
            </span>
          </Link>

          <nav className="navlinks" aria-label="Primary navigation">
            <Link href="/#sports" className="nav-link hide-mobile">
              Sports
            </Link>
            <Link href="/#how" className="nav-link hide-mobile">
              How it works
            </Link>
            <Link
              href="/admin/login"
              className={`nav-link hide-mobile${pathname.startsWith('/admin') ? ' is-active' : ''}`}
            >
              Admin
            </Link>
            <Link href="/register" className="btn small nav-cta">
              Register <ArrowUpRight size={14} className="btn-arrow" />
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
              Register Your Team <ArrowUpRight size={15} />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
