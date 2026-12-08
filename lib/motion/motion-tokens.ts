export const MOTION_TOKENS = {
  ease: {
    entrance: 'power3.out',
    overshoot: 'back.out(1.35)',
    expo: 'expo.out',
    smooth: 'power2.inOut',
  },
  duration: {
    fast: 0.35,
    base: 0.65,
    heroTitle: 0.85,
    emblem: 0.95,
  },
  stagger: {
    tight: 0.06,
    cards: 0.09,
    layers: 0.12,
  },
  scrub: 0.75,
} as const;
