'use client';

import { useEffect, type ReactNode } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function SmoothScrollProvider({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dispose: (() => void) | undefined;

    function configure() {
      dispose?.();
      dispose = undefined;

      if (reducedMotion.matches) return;

      const lenis = new Lenis({
        autoRaf: false,
        duration: 1.2,
        smoothWheel: true,
      });

      const update = () => ScrollTrigger.update();
      const ticker = (time: number) => {
        lenis.raf(time * 1000);
      };

      lenis.on('scroll', update);
      gsap.ticker.add(ticker);

      const onFontsReady = () => ScrollTrigger.refresh();
      if (document.fonts?.ready) {
        document.fonts.ready.then(onFontsReady).catch(() => {});
      }
      window.addEventListener('load', onFontsReady);
      ScrollTrigger.refresh();

      dispose = () => {
        window.removeEventListener('load', onFontsReady);
        gsap.ticker.remove(ticker);
        lenis.off('scroll', update);
        lenis.destroy();
      };
    }

    configure();
    reducedMotion.addEventListener('change', configure);

    return () => {
      reducedMotion.removeEventListener('change', configure);
      dispose?.();
    };
  }, []);

  return <>{children}</>;
}
