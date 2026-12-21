'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

/**
 * Restrained opacity + vertical settle reveal.
 * Renders immediately without travel when prefers-reduced-motion is enabled.
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: reduced ? 0 : 0.42, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export interface TabOption {
  id: string;
  label: string;
}

export interface SharedTabsProps {
  tabs: TabOption[];
  activeId: string;
  onChange: (id: string) => void;
  layoutId?: string;
  ariaLabel: string;
}

/**
 * Accessible horizontal tabs with smooth shared underline (requires `motion`).
 */
export function SharedTabs({
  tabs,
  activeId,
  onChange,
  layoutId = 'colopha-tab-indicator',
  ariaLabel
}: SharedTabsProps) {
  const reduced = useReducedMotion();
  return (
    <div role="tablist" aria-label={ariaLabel} className="inline-flex gap-1 border-b border-border">
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className="relative min-h-11 px-4 text-sm font-medium text-muted transition-colors hover:text-fg aria-selected:text-fg"
          >
            {tab.label}
            {active && (
              <motion.span
                layoutId={reduced ? undefined : layoutId}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-0 -bottom-px h-0.5 bg-accent"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
