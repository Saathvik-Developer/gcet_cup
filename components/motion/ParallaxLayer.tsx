'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP, isDesktopFinePointer, prefersReducedMotion } from '@/lib/motion/gsap-config';

export default function ParallaxLayer({
  children,
  className = '',
  offset = 30,
}: {
  children: ReactNode;
  className?: string;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion() || !isDesktopFinePointer()) return;

      gsap.to(el, {
        y: -offset,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
        },
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
