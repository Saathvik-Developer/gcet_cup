'use client';

import { useRef } from 'react';
import { SPORTS } from '@/lib/constants';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/motion/gsap-config';
import { MOTION_TOKENS } from '@/lib/motion/motion-tokens';
import SportCard from './SportCard';

export default function SportsSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root || prefersReducedMotion()) return;

      const cards = root.querySelectorAll('[data-sport-card]');
      cards.forEach((card, idx) => {
        const media = card.querySelector('[data-sport-media]');
        const body = card.querySelector('[data-sport-body]');

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 84%',
            once: true,
          },
        });

        tl.from(
          card,
          {
            y: 34,
            opacity: 0,
            duration: 0.65,
            delay: idx * 0.08,
            ease: MOTION_TOKENS.ease.entrance,
          },
          0
        );

        if (media) {
          tl.from(
            media,
            {
              clipPath: 'inset(100% 0% 0% 0%)',
              duration: 0.75,
              ease: MOTION_TOKENS.ease.expo,
            },
            idx * 0.08
          );
        }

        if (body) {
          tl.from(
            body,
            {
              y: 18,
              opacity: 0,
              duration: 0.55,
              ease: MOTION_TOKENS.ease.entrance,
            },
            0.2 + idx * 0.08
          );
        }
      });
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="sports" className="section">
      <div className="shell">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CHOOSE YOUR ARENA</span>
            <h2 className="heading">Two sports. One champion spirit.</h2>
          </div>
          <p className="muted">
            Find your team’s event and secure a spot before registrations close.
          </p>
        </div>

        <div className="sport-grid">
          <SportCard
            sportKey="CRICKET"
            name={SPORTS.CRICKET.name}
            fee={SPORTS.CRICKET.fee}
            winner={SPORTS.CRICKET.winner}
            runner={SPORTS.CRICKET.runner}
            dates={SPORTS.CRICKET.dates}
            deadlineLabel="Registration closes 7 January 2027"
            imageSrc="/sport-cricket.jpg"
            imageAlt="GCET CUP 2027 Cricket Championship night stadium atmosphere"
          />
          <SportCard
            sportKey="FOOTBALL"
            name={SPORTS.FOOTBALL.name}
            fee={SPORTS.FOOTBALL.fee}
            winner={SPORTS.FOOTBALL.winner}
            runner={SPORTS.FOOTBALL.runner}
            dates={SPORTS.FOOTBALL.dates}
            deadlineLabel="Registration closes 9 January 2027"
            imageSrc="/sport-football.jpg"
            imageAlt="GCET CUP 2027 Football Championship night turf under floodlights"
          />
        </div>
      </div>
    </section>
  );
}
