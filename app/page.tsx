import Image from 'next/image';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import SmoothScrollProvider from '@/components/motion/SmoothScrollProvider';
import HeroSection from '@/components/landing/HeroSection';
import SportsSection from '@/components/landing/SportsSection';
import ScrollReveal from '@/components/motion/ScrollReveal';
import ParallaxLayer from '@/components/motion/ParallaxLayer';
import MagneticButton from '@/components/motion/MagneticButton';
import { ArrowUpRight, ShieldCheck, TicketCheck, Wallet, ScanLine } from 'lucide-react';

export default function Home() {
  return (
    <SmoothScrollProvider>
      <div className="page">
        <Nav />
        <main>
          <HeroSection />
          <SportsSection />

          <section id="how" className="section section-band">
            <div className="shell">
              <ScrollReveal>
                <span className="eyebrow">ZERO CONFUSION</span>
                <h2 className="heading">From registration to game day.</h2>
              </ScrollReveal>
              <div className="steps">
                {[
                  {
                    n: '01',
                    icon: <TicketCheck size={20} />,
                    t: 'Register team',
                    d: 'Submit college and player details for your squad of 11–15.',
                  },
                  {
                    n: '02',
                    icon: <Wallet size={20} />,
                    t: 'Pay via UPI',
                    d: 'Use the displayed official UPI QR; upload proof and your UTR.',
                  },
                  {
                    n: '03',
                    icon: <ShieldCheck size={20} />,
                    t: 'Get approved',
                    d: 'Our organizing team manually checks payment and confirms registration.',
                  },
                  {
                    n: '04',
                    icon: <ScanLine size={20} />,
                    t: 'Scan & enter',
                    d: 'Receive a PDF pass and receipt by email and show its QR at the gate.',
                  },
                ].map((s, idx) => (
                  <ScrollReveal key={s.n} delay={idx * 0.06} y={24}>
                    <div className="step">
                      <span className="step-n">{s.n}</span>
                      <div className="step-icon">{s.icon}</div>
                      <h3>{s.t}</h3>
                      <p>{s.d}</p>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          <section className="section">
            <div className="shell poster-layout">
              <ScrollReveal>
                <div>
                  <span className="eyebrow">OFFICIAL EVENT</span>
                  <h2 className="heading">
                    The stage is set.
                    <br />
                    Are you ready?
                  </h2>
                  <p className="muted" style={{ lineHeight: 1.8, maxWidth: '58ch' }}>
                    Hosted by Geethanjali College of Engineering and Technology, GCET CUP 2027
                    brings competitors together across colleges.
                  </p>
                  <div className="feature-list">
                    <div>
                      <strong>Verified team registrations</strong>
                      <small>College ID proof and manual review of payment evidence.</small>
                    </div>
                    <div>
                      <strong>Digital team entry pass &amp; receipt</strong>
                      <small>
                        Download an official QR-enabled PDF pass and verified receipt after
                        approval.
                      </small>
                    </div>
                    <div>
                      <strong>Official deadlines</strong>
                      <small>Cricket: 7 January · Football: 9 January 2027.</small>
                    </div>
                  </div>
                  <div style={{ display: 'inline-block' }}>
                    <MagneticButton href="/register" className="btn">
                      Secure your spot <ArrowUpRight size={18} className="btn-arrow" />
                    </MagneticButton>
                  </div>
                </div>
              </ScrollReveal>
              <ParallaxLayer offset={24}>
                <Image
                  className="poster"
                  src="/event-poster.jpg"
                  width={682}
                  height={1024}
                  loading="lazy"
                  alt="Official GCET CUP 2027 sports fest poster"
                />
              </ParallaxLayer>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
