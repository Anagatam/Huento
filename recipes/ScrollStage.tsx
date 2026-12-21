'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export interface ScrollStageProps {
  children: ReactNode;
  className?: string;
  /** CSS variable name driven from 0 (entering) to 1 (exiting). */
  cssVar?: string;
}

/**
 * Zero-dependency scroll progress stage.
 * Updates a single CSS custom property (--colopha-p: 0..1) via requestAnimationFrame.
 * Automatically jumps to 1 (final resting state) under prefers-reduced-motion.
 */
export function ScrollStage({ children, className, cssVar = '--colopha-p' }: ScrollStageProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      el.style.setProperty(cssVar, '1');
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, rect.height - window.innerHeight * 0.4);
      const raw = (window.innerHeight * 0.65 - rect.top) / total;
      const clamped = Math.max(0, Math.min(1, raw));
      el.style.setProperty(cssVar, clamped.toFixed(4));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [cssVar]);

  return (
    <div ref={ref} className={className} style={{ [cssVar]: 0 } as React.CSSProperties}>
      {children}
    </div>
  );
}
