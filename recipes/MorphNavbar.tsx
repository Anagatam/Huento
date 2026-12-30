import { useEffect, useState, type ReactNode } from 'react';

export interface MorphNavItem {
  label: string;
  href: string;
}

export interface MorphNavbarProps {
  brand: ReactNode;
  links: MorphNavItem[];
  secondaryAction?: MorphNavItem;
  primaryAction: MorphNavItem;
  scrollThreshold?: number;
}

/**
 * Zero-dependency Scroll-Morphing Navbar.
 * Starts flat & full-width at scrollY=0, then smoothly morphs into a centered
 * translucent floating capsule pill on scroll — keeping at most one filled CTA.
 */
export function MorphNavbar({
  brand,
  links,
  secondaryAction,
  primaryAction,
  scrollThreshold = 36
}: MorphNavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > scrollThreshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [scrollThreshold]);

  return (
    <div className="sticky top-0 z-40 w-full px-0 sm:px-4 pointer-events-none">
      <header
        className={`pointer-events-auto mx-auto flex items-center justify-between transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          scrolled
            ? 'mt-3 max-w-[1160px] h-[62px] rounded-full border border-[#E7E6F0] bg-white/88 px-5 sm:px-6 backdrop-blur-xl shadow-[0_12px_36px_-18px_rgba(7,5,40,0.14)]'
            : 'mt-0 max-w-full h-[75px] rounded-none border-b border-[#F1F0F6] bg-white/96 px-5 lg:px-[8.5vw] backdrop-blur-md shadow-none'
        }`}
      >
        <div className="flex shrink-0 items-center">{brand}</div>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium text-[#070528]/78 transition-colors hover:text-[#070528] whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-5">
          {secondaryAction && (
            <a
              href={secondaryAction.href}
              className="hidden sm:inline-flex text-[13.5px] font-medium text-[#070528]/78 transition-colors hover:text-[#070528] whitespace-nowrap"
            >
              {secondaryAction.label}
            </a>
          )}
          <a
            href={primaryAction.href}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#070528] px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_6px_18px_-8px_rgba(7,5,40,0.45)] transition-transform duration-200 hover:-translate-y-[1px] hover:bg-[#131047] whitespace-nowrap"
          >
            <span>{primaryAction.label}</span>
            <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </header>
    </div>
  );
}
