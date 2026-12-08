'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

let registered = false;

export function ensureGsapRegistered() {
  if (typeof window === 'undefined' || registered) return;
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  registered = true;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isDesktopFinePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches;
}

export { gsap, ScrollTrigger, useGSAP };
