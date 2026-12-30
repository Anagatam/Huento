import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll-linked top hairline progress bar (GPU scaleX, rAF-throttled, zero layout thrash).
 */
export function ScrollProgress({ className = '' }: { className?: string }) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${pct})`;
    };
    const onScroll = () => { if (!raf) raf = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="fixed top-0 left-0 right-0 z-50 h-[2px] pointer-events-none">
      <div
        ref={barRef}
        className={`h-full w-full origin-left bg-accent ${className}`}
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}

/**
 * IntersectionObserver scroll reveal (GPU opacity + translateY, reduced-motion safe).
 * Never wrap the primary LCP hero headline inside this component.
 */
export function Reveal({
  children,
  delay = 0,
  className = ''
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
      setShown(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'translateY(0)' : 'translateY(18px)',
        transition: `opacity var(--huento-dur-enter, 480ms) var(--huento-ease-enter, cubic-bezier(0.16, 1, 0.3, 1)), transform var(--huento-dur-enter, 480ms) var(--huento-ease-enter, cubic-bezier(0.16, 1, 0.3, 1))`,
        transitionDelay: shown ? `${delay}ms` : '0ms'
      }}
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * Ease-out numerical counter (tabular-nums, reduced-motion instant fallback).
 */
export function AnimatedNumber({
  target,
  duration = 900,
  suffix = ''
}: {
  target: number;
  duration?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(target);
  const ran = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVal(target);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !ran.current) {
          ran.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            setVal(Math.round(target * (1 - Math.pow(1 - t, 3))));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, duration]);

  return <span ref={ref} className="tabular-nums">{val}{suffix}</span>;
}

/**
 * Cursor-tracking subtle spotlight card (pointer-only radial illumination, CSS var driven).
 */
export function SpotlightCard({
  children,
  className = '',
  glowColor = 'rgba(121, 75, 249, 0.14)'
}: {
  children: ReactNode;
  className?: string;
  glowColor?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  function onMove(e: MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--hx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--hy', `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onMouseMove={onMove}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        style={{
          opacity: active ? 1 : 0,
          transition: 'opacity 240ms ease-out',
          background: `radial-gradient(340px circle at var(--hx, 50%) var(--hy, 50%), ${glowColor}, transparent 65%)`
        }}
        className="pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
