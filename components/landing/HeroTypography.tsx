'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import MagneticButton from '@/components/motion/MagneticButton';

export default function HeroTypography() {
  const titleWords = ['GCET', 'CUP'];

  return (
    <div className="hero-copy-col" data-hero-copy-col>
      <div className="hero-kicker" data-hero-kicker>
        GEETHANJALI COLLEGE OF ENGINEERING AND TECHNOLOGY
      </div>

      <div className="hero-sub-label" data-hero-sublabel>
        <span>STATE-LEVEL INTER-COLLEGE CHAMPIONSHIP</span>
        <i className="hero-sub-rule" aria-hidden="true" />
      </div>

      <h1 className="hero-display">
        <span className="hero-title-row">
          {titleWords.map((word, idx) => (
            <span className="clip-mask" key={word}>
              <span className="clip-inner hero-word" data-hero-word={idx}>
                {word}
              </span>
            </span>
          ))}
        </span>
        <span className="hero-year-row">
          <span className="hero-speed-bars" data-hero-bars aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="clip-mask">
            <span className="clip-inner hero-year" data-hero-year>
              2027
            </span>
          </span>
        </span>
      </h1>

      <div className="hero-tagline-row" data-hero-tagline>
        <span className="hero-tagline-slash" aria-hidden="true" />
        <h2 className="hero-tagline">UNITED IN SPORTS.</h2>
      </div>

      <p className="hero-sub" data-hero-desc>
        Two sports. One arena. Unforgettable competition. Gather your squad, represent your college,
        and compete for glory this January in Telangana.
      </p>

      <div className="hero-actions" data-hero-actions>
        <MagneticButton href="/register" className="btn hero-btn-primary">
          Register your team <ArrowUpRight size={18} className="btn-arrow" />
        </MagneticButton>
        <Link className="btn alt hero-btn-secondary" href="#sports">
          Explore events
        </Link>
      </div>
    </div>
  );
}
