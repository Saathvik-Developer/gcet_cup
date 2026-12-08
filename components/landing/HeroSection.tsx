'use client';

import { useRef } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/motion/gsap-config';
import { MOTION_TOKENS } from '@/lib/motion/motion-tokens';
import HeroBackground from './HeroBackground';
import HeroTypography from './HeroTypography';
import HeroEmblem from './HeroEmblem';
import EventStatistics from './EventStatistics';

export default function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = heroRef.current;
      if (!root || prefersReducedMotion()) return;

      const words = root.querySelectorAll('[data-hero-word]');
      const year = root.querySelector('[data-hero-year]');
      const bars = root.querySelector('[data-hero-bars]');
      const kicker = root.querySelector('[data-hero-kicker]');
      const sublabel = root.querySelector('[data-hero-sublabel]');
      const tagline = root.querySelector('[data-hero-tagline]');
      const desc = root.querySelector('[data-hero-desc]');
      const actions = root.querySelector('[data-hero-actions]');
      const stats = root.querySelectorAll('[data-stat-card]');
      const rearPlate = root.querySelector('[data-glass-layer="rear"]');
      const midPlate = root.querySelector('[data-glass-layer="mid"]');
      const frontPlate = root.querySelector('[data-glass-layer="front"]');
      const emblemMask = root.querySelector('[data-emblem-mask]');
      const bgMesh = root.querySelector('.hero-mesh');
      const orbits = root.querySelectorAll('[data-hero-orbit]');
      const watermark = root.querySelector('[data-hero-watermark]');
      const copyCol = root.querySelector('[data-hero-copy-col]');
      const emblemStage = root.querySelector('[data-emblem-stage]');

      // 1. Orchestrated Initial Entrance Timeline (~1.85s, non-blocking)
      const tl = gsap.timeline({ defaults: { ease: MOTION_TOKENS.ease.entrance } });

      // 0.00-0.40s: background mesh
      if (bgMesh) {
        tl.from(bgMesh, { opacity: 0, scale: 1.05, duration: 0.45 }, 0);
      }

      // 0.15-0.65s: institutional pill & subtitle
      if (kicker) {
        tl.from(kicker, { y: 14, opacity: 0, duration: 0.45 }, 0.15);
      }
      if (sublabel) {
        tl.from(sublabel, { y: 12, opacity: 0, duration: 0.45 }, 0.25);
      }

      // 0.30-1.05s: vertical clip-mask reveal of GCET CUP
      if (words.length) {
        tl.from(
          words,
          {
            yPercent: 112,
            duration: 0.65,
            stagger: 0.1,
            ease: MOTION_TOKENS.ease.expo,
          },
          0.3
        );
      }

      // 0.50-1.20s: 2027 stronger directional rise + overshoot + speed bars
      if (year) {
        tl.from(
          year,
          {
            yPercent: 120,
            x: -14,
            duration: 0.7,
            ease: MOTION_TOKENS.ease.overshoot,
          },
          0.5
        );
      }
      if (bars) {
        tl.from(bars, { x: -20, opacity: 0, duration: 0.5 }, 0.6);
      }

      // 0.40-1.30s: 3 glass layers + clean emblem mask reveal
      if (rearPlate) {
        tl.from(
          rearPlate,
          { opacity: 0, y: 28, scale: 0.94, duration: 0.65 },
          0.4
        );
      }
      if (midPlate) {
        tl.from(
          midPlate,
          { opacity: 0, y: 24, scale: 0.95, duration: 0.65 },
          0.52
        );
      }
      if (frontPlate) {
        tl.from(
          frontPlate,
          { opacity: 0, y: 20, scale: 0.96, duration: 0.7 },
          0.62
        );
      }
      if (emblemMask) {
        tl.from(
          emblemMask,
          {
            clipPath: 'inset(100% 0% 0% 0%)',
            scale: 0.96,
            duration: 0.7,
            ease: MOTION_TOKENS.ease.expo,
          },
          0.7
        );
      }

      // 0.85-1.40s: tagline and supporting copy
      if (tagline) {
        tl.from(tagline, { y: 16, opacity: 0, duration: 0.5 }, 0.85);
      }
      if (desc) {
        tl.from(desc, { y: 14, opacity: 0, duration: 0.5 }, 0.95);
      }

      // 1.05-1.60s: CTAs
      if (actions) {
        tl.from(actions, { y: 14, opacity: 0, duration: 0.5 }, 1.05);
      }

      // 1.20-1.90s: 4 statistics cards stagger
      if (stats.length) {
        tl.from(
          stats,
          {
            y: 20,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
          },
          1.2
        );
      }

      // 2. Desktop-Only Scrubbed 3-Stage Scroll Choreography
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const scrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: MOTION_TOKENS.scrub,
            invalidateOnRefresh: true,
          },
        });

        // Stage 01 (0-25%): background/orbits lag, headline rises slightly
        if (bgMesh) scrollTl.to(bgMesh, { y: 60, ease: 'none' }, 0);
        if (orbits.length) {
          scrollTl.to(
            orbits,
            { y: -35, rotation: 8, ease: 'none' },
            0
          );
        }
        if (copyCol) scrollTl.to(copyCol, { y: -24, ease: 'none' }, 0);

        // Stage 02 (25-60%): glass layers separate in depth, watermark rises
        if (rearPlate) {
          scrollTl.to(rearPlate, { y: -42, x: 18, ease: 'none' }, 0.25);
        }
        if (midPlate) {
          scrollTl.to(midPlate, { y: -26, x: 6, ease: 'none' }, 0.25);
        }
        if (frontPlate) {
          scrollTl.to(frontPlate, { y: -12, x: -12, ease: 'none' }, 0.25);
        }
        if (watermark) {
          scrollTl.to(watermark, { y: -70, ease: 'none' }, 0.2);
        }

        // Stage 03 (60-100%): unified settle & clean exit transition
        if (copyCol) {
          scrollTl.to(copyCol, { y: -64, opacity: 0.35, ease: 'none' }, 0.6);
        }
        if (emblemStage) {
          scrollTl.to(emblemStage, { scale: 0.92, y: -28, ease: 'none' }, 0.6);
        }
        if (rearPlate) {
          scrollTl.to(rearPlate, { x: 0, y: -18, ease: 'none' }, 0.65);
        }
        if (frontPlate) {
          scrollTl.to(frontPlate, { x: 0, y: -18, ease: 'none' }, 0.65);
        }
      });

      return () => mm.revert();
    },
    { scope: heroRef }
  );

  return (
    <section ref={heroRef} className="hero">
      <HeroBackground />
      <div className="shell hero-inner">
        <div className="hero-split">
          <HeroTypography />
          <HeroEmblem />
        </div>
        <EventStatistics />
      </div>
    </section>
  );
}
