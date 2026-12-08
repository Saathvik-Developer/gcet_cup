'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { gsap, useGSAP, isDesktopFinePointer, prefersReducedMotion } from '@/lib/motion/gsap-config';

export default function HeroEmblem() {
  const tiltRef = useRef<HTMLDivElement>(null);
  const backPlateRef = useRef<HTMLDivElement>(null);
  const frontPlateRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const wrap = tiltRef.current;
      if (!wrap || prefersReducedMotion() || !isDesktopFinePointer()) return;

      const rx = gsap.quickTo(wrap, 'rotationX', { duration: 0.45, ease: 'power3.out' });
      const ry = gsap.quickTo(wrap, 'rotationY', { duration: 0.45, ease: 'power3.out' });
      const bx = gsap.quickTo(backPlateRef.current, 'x', { duration: 0.5, ease: 'power3.out' });
      const by = gsap.quickTo(backPlateRef.current, 'y', { duration: 0.5, ease: 'power3.out' });
      const fx = gsap.quickTo(frontPlateRef.current, 'x', { duration: 0.4, ease: 'power3.out' });
      const fy = gsap.quickTo(frontPlateRef.current, 'y', { duration: 0.4, ease: 'power3.out' });

      const onMove = (e: MouseEvent) => {
        const rect = wrap.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        rx(-ny * 7); // max ~3.5 deg
        ry(nx * 8); // max ~4 deg
        bx(-nx * 14);
        by(-ny * 14);
        fx(nx * 8);
        fy(ny * 8);
      };

      const onLeave = () => {
        rx(0);
        ry(0);
        bx(0);
        by(0);
        fx(0);
        fy(0);
      };

      wrap.addEventListener('mousemove', onMove);
      wrap.addEventListener('mouseleave', onLeave);

      return () => {
        wrap.removeEventListener('mousemove', onMove);
        wrap.removeEventListener('mouseleave', onLeave);
      };
    },
    { scope: tiltRef }
  );

  return (
    <div className="hero-emblem-col" data-hero-emblem-col>
      <div className="emblem-stage" data-emblem-stage>
        {/* Nested pointer-tilt wrapper kept isolated from scroll-controlled transforms */}
        <div ref={tiltRef} className="emblem-tilt-wrap">
          {/* Layer 01: Translucent background plate with electric-blue edge glow */}
          <div
            ref={backPlateRef}
            className="glass-plate glass-plate-rear"
            data-glass-layer="rear"
            aria-hidden="true"
          />

          {/* Layer 02: Offset intermediate glass plate */}
          <div
            className="glass-plate glass-plate-mid"
            data-glass-layer="mid"
            aria-hidden="true"
          />

          {/* Layer 03: Foreground showcase housing transparent official tiger emblem */}
          <div
            ref={frontPlateRef}
            className="glass-plate glass-plate-front"
            data-glass-layer="front"
          >
            <div className="emblem-rim-blue" aria-hidden="true" />
            <div className="emblem-rim-orange" aria-hidden="true" />
            <div className="emblem-art-mask" data-emblem-mask>
              <Image
                src="/mascot-crest.png"
                width={520}
                height={520}
                priority
                alt="Official GCET CUP 2027 Spartan Tiger championship emblem"
                className="hero-emblem-img"
              />
            </div>
            <div className="emblem-footer-stamp">
              <span>GCET CUP</span>
              <i aria-hidden="true">·</i>
              <span>EST. 2027</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
