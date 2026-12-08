import Image from 'next/image';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import MagneticButton from '@/components/motion/MagneticButton';
import { ArrowLeft, ArrowUpRight, Compass, ShieldCheck, Trophy } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="page">
      <Nav />
      <main className="notfound-section">
        <div className="shell notfound-wrap">
          <div className="notfound-card">
            <div className="emblem-rim-blue" aria-hidden="true" />
            <div className="emblem-rim-orange" aria-hidden="true" />

            <div className="notfound-grid">
              <div className="notfound-copy">
                <div className="hero-kicker">OUT OF BOUNDS · SIGNAL LOST</div>

                <div className="notfound-code-row">
                  <span className="hero-speed-bars" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="notfound-code">404</span>
                </div>

                <h1 className="notfound-title">WRONG ARENA.</h1>
                <p className="muted notfound-desc">
                  This page isn&apos;t on the match sheet. The URL may have moved, or your team
                  tracking link might be incomplete.
                </p>

                <div className="inline-actions" style={{ marginTop: 26 }}>
                  <MagneticButton href="/" className="btn">
                    <ArrowLeft size={16} /> Back to championship home
                  </MagneticButton>
                  <Link href="/register" className="btn alt">
                    Register your team <ArrowUpRight size={16} className="btn-arrow" />
                  </Link>
                </div>
              </div>

              <div className="notfound-emblem-box">
                <div className="notfound-crest-ring">
                  <Image
                    src="/mascot-crest.png"
                    width={220}
                    height={220}
                    alt="GCET CUP 2027 official emblem"
                    className="notfound-crest-img"
                  />
                </div>
                <div className="emblem-footer-stamp">
                  <span>GCET CUP</span>
                  <i aria-hidden="true">·</i>
                  <span>EST. 2027</span>
                </div>
              </div>
            </div>

            <div className="notfound-links-strip">
              <Link href="/#sports" className="notfound-quick-link">
                <Trophy size={16} />
                <div>
                  <strong>Events &amp; Prizes</strong>
                  <span>Cricket &amp; Football details</span>
                </div>
              </Link>
              <Link href="/register" className="notfound-quick-link">
                <Compass size={16} />
                <div>
                  <strong>Team Registration</strong>
                  <span>Submit squad &amp; payment</span>
                </div>
              </Link>
              <Link href="/admin/login" className="notfound-quick-link">
                <ShieldCheck size={16} />
                <div>
                  <strong>Admin Portal</strong>
                  <span>Organizers &amp; gate scanner</span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
