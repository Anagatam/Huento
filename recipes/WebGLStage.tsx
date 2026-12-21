'use client';

import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

interface BoundaryState {
  failed: boolean;
}

class CanvasErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export interface WebGLStageProps {
  /** Crisp static fallback shown for LCP, reduced motion, off-screen, or WebGL errors. */
  posterSrc: string;
  posterAlt: string;
  width: number;
  height: number;
  children: ReactNode;
  className?: string;
}

/**
 * LCP-safe & GPU-governed 3D/WebGL wrapper.
 * - Renders static poster first so LCP never waits on Three.js
 * - Mounts interactive children only while visible & motion is allowed
 * - Falls back silently to the poster on WebGL failure or reduced-motion
 */
export function WebGLStage({
  posterSrc,
  posterAlt,
  width,
  height,
  children,
  className
}: WebGLStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mountScene, setMountScene] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => setMountScene(entry.isIntersecting),
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const poster = (
    <img
      src={posterSrc}
      alt={posterAlt}
      width={width}
      height={height}
      fetchPriority="high"
      className="h-full w-full object-cover"
    />
  );

  return (
    <div ref={hostRef} className={className}>
      {mountScene ? (
        <CanvasErrorBoundary fallback={poster}>
          <Suspense fallback={poster}>{children}</Suspense>
        </CanvasErrorBoundary>
      ) : (
        poster
      )}
    </div>
  );
}
