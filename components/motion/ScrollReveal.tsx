'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/motion/gsap-config';
import { MOTION_TOKENS } from '@/lib/motion/motion-tokens';

export default function ScrollReveal({
  children,
  className = '',
  y = 26,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion()) return;

      gsap.from(el, {
        y,
        opacity: 0,
        duration: MOTION_TOKENS.duration.base,
        delay,
        ease: MOTION_TOKENS.ease.entrance,
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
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
