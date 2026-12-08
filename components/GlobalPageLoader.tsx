'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import ChampionshipLoader from './ChampionshipLoader';

function RouteChangeWatcher({ onRouteReady }: { onRouteReady: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams?.toString() ?? ''}`;

  useEffect(() => {
    onRouteReady();
  }, [key, onRouteReady]);

  return null;
}

export default function GlobalPageLoader() {
  const [bootVisible, setBootVisible] = useState(true);
  const [bootLeaving, setBootLeaving] = useState(false);

  const [navBarVisible, setNavBarVisible] = useState(false);
  const [navOverlayVisible, setNavOverlayVisible] = useState(false);
  const [navOverlayLeaving, setNavOverlayLeaving] = useState(false);

  const overlayDelayRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);
  const fadeOutRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (overlayDelayRef.current !== null) {
      window.clearTimeout(overlayDelayRef.current);
      overlayDelayRef.current = null;
    }
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }
    if (fadeOutRef.current !== null) {
      window.clearTimeout(fadeOutRef.current);
      fadeOutRef.current = null;
    }
  }, []);

  const finishNavigation = useCallback(() => {
    clearTimers();
    setNavBarVisible(false);
    setNavOverlayVisible((visible) => {
      if (!visible) return false;
      setNavOverlayLeaving(true);
      fadeOutRef.current = window.setTimeout(() => {
        setNavOverlayVisible(false);
        setNavOverlayLeaving(false);
      }, 280);
      return true;
    });
  }, [clearTimers]);

  const startNavigation = useCallback(() => {
    clearTimers();
    setNavBarVisible(true);
    setNavOverlayLeaving(false);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      overlayDelayRef.current = window.setTimeout(() => {
        setNavOverlayVisible(true);
      }, 150);
    }

    failsafeRef.current = window.setTimeout(() => {
      finishNavigation();
    }, 8000);
  }, [clearTimers, finishNavigation]);

  // Initial hard reload / cold boot reveal
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setBootVisible(false);
      return;
    }

    let cancelled = false;
    const minReveal = new Promise((r) => window.setTimeout(r, 340));
    const fontsReady =
      document.fonts?.ready?.catch(() => undefined) ?? Promise.resolve();
    const maxWait = new Promise((r) => window.setTimeout(r, 700));

    Promise.all([minReveal, Promise.race([fontsReady, maxWait])]).then(() => {
      if (cancelled) return;
      setBootLeaving(true);
      window.setTimeout(() => {
        if (!cancelled) setBootVisible(false);
      }, 360);
    });

    const hardStop = window.setTimeout(() => {
      if (!cancelled) setBootVisible(false);
    }, 1400);

    return () => {
      cancelled = true;
      window.clearTimeout(hardStop);
    };
  }, []);

  // Intercept internal Next.js link clicks & browser history transitions
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute('href') || '';
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        anchor.hasAttribute('download') ||
        anchor.target === '_blank' ||
        anchor.dataset.noLoader === 'true'
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

      const nextRoute = `${url.pathname}${url.search}`;
      const currentRoute = `${window.location.pathname}${window.location.search}`;
      if (nextRoute === currentRoute) return;

      startNavigation();
    };

    const onPopState = () => {
      startNavigation();
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPopState);
      clearTimers();
    };
  }, [clearTimers, startNavigation]);

  return (
    <>
      <Suspense fallback={null}>
        <RouteChangeWatcher onRouteReady={finishNavigation} />
      </Suspense>

      {navBarVisible && (
        <div className="gcet-route-progress" role="progressbar" aria-label="Loading page">
          <div className="gcet-route-beam" />
        </div>
      )}

      {bootVisible && (
        <ChampionshipLoader
          variant="fullscreen"
          label="ENTERING ARENA…"
          sublabel="GCET CUP 2027 · Geethanjali College of Engineering & Technology"
          leaving={bootLeaving}
        />
      )}

      {!bootVisible && navOverlayVisible && (
        <ChampionshipLoader
          variant="fullscreen"
          label="LOADING NEXT VIEW…"
          sublabel="Preparing championship experience"
          leaving={navOverlayLeaving}
        />
      )}
    </>
  );
}
