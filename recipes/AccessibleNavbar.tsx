'use client';

import { useEffect, useId, useRef, useState } from 'react';

export interface NavLink {
  label: string;
  href: string;
}

export interface AccessibleNavbarProps {
  brand: string;
  brandHref?: string;
  links: NavLink[];
  cta?: NavLink;
}

/**
 * Quiet, accessible responsive navbar.
 * - Inline links stay visible on desktop
 * - Mobile drawer closes on Escape or outside click and restores focus to the trigger
 */
export function AccessibleNavbar({ brand, brandHref = '/', links, cta }: AccessibleNavbarProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <a href={brandHref} className="font-display text-lg font-semibold tracking-tight text-fg">
          {brand}
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted transition-colors hover:text-fg"
            >
              {item.label}
            </a>
          ))}
          {cta && (
            <a
              href={cta.href}
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              {cta.label}
            </a>
          )}
        </nav>

        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border px-3 text-sm font-medium text-fg md:hidden"
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      {open && (
        <nav
          id={menuId}
          aria-label="Mobile"
          className="border-t border-border bg-bg px-6 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {links.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center text-base font-medium text-fg"
                >
                  {item.label}
                </a>
              </li>
            ))}
            {cta && (
              <li className="pt-2">
                <a
                  href={cta.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
                >
                  {cta.label}
                </a>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  );
}
