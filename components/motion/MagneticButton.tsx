'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { gsap, useGSAP, isDesktopFinePointer, prefersReducedMotion } from '@/lib/motion/gsap-config';

type MagneticButtonProps = {
  href: string;
  className?: string;
  children: ReactNode;
  strength?: number;
};

export default function MagneticButton({
  href,
  className = 'btn',
  children,
  strength = 6,
}: MagneticButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = wrapRef.current;
      if (!el || prefersReducedMotion() || !isDesktopFinePointer()) return;

      const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });

      const onMove = (e: MouseEvent) => {
        const rect = el.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        xTo(relX * strength * 2);
        yTo(relY * strength * 2);
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);

      return () => {
        el.removeEventListener('mousemove', onMove);
        el.removeEventListener('mouseleave', onLeave);
      };
    },
    { scope: wrapRef }
  );

  return (
    <div ref={wrapRef} className="magnetic-wrap">
      <Link href={href} className={className}>
        {children}
      </Link>
    </div>
  );
}
