import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

type BaseProps = {
  variant?: 'primary' | 'secondary';
  children: ReactNode;
  icon?: 'arrow-right' | 'arrow-up-right';
  className?: string;
};

type ButtonProps = BaseProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = BaseProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

const ArrowGlyph = ({ kind }: { kind: 'arrow-right' | 'arrow-up-right' }) =>
  kind === 'arrow-up-right' ? (
    <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

/**
 * Zero-dependency sculpted Track-and-Thumb capsule CTA.
 * Hover expands the elevated pill thumb smoothly across the recessed track
 * to absorb the trailing arrow icon (540ms cubic-bezier(0.22, 1, 0.36, 1)).
 * Automatically respects prefers-reduced-motion.
 */
export function TrackCapsuleButton(props: ButtonProps | LinkProps) {
  const {
    variant = 'primary',
    icon = variant === 'primary' ? 'arrow-up-right' : 'arrow-right',
    children,
    className = '',
    ...rest
  } = props;

  const isPrimary = variant === 'primary';
  const trackClasses = isPrimary
    ? 'bg-[#F2F1F8] border-[#E3E1EF] hover:border-[#D4D0EC] shadow-[inset_0_1.5px_3px_rgba(7,5,40,0.07),0_1px_0_rgba(255,255,255,0.95)]'
    : 'bg-[#F4F3F9] border-[#E5E3F1] hover:border-[#D2CFE6] shadow-[inset_0_1.5px_3px_rgba(7,5,40,0.06),0_1px_0_rgba(255,255,255,0.95)]';

  const thumbBgClasses = isPrimary
    ? 'bg-[#070528] group-hover:bg-[#131047]'
    : 'bg-white shadow-[0_1px_3px_rgba(7,5,40,0.08)]';

  const labelClasses = isPrimary ? 'text-white' : 'text-[#070528]';
  const iconClasses = isPrimary
    ? 'text-[#070528] group-hover:text-white'
    : 'text-[#070528] group-hover:text-[var(--c-accent,#6D28FF)]';

  const inner = (
    <>
      {/* Expanding pill thumb resting on left, expanding to cover arrow on hover */}
      <span
        aria-hidden="true"
        className={`absolute top-[4px] bottom-[4px] left-[4px] right-[48px] rounded-full transition-[right,background-color] duration-[540ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none group-hover:right-[4px] ${thumbBgClasses}`}
      />
      <span className={`relative z-10 flex items-center whitespace-nowrap pl-6 pr-5 text-[13.5px] font-semibold tracking-[-0.01em] ${labelClasses}`}>
        {children}
      </span>
      <span
        className={`relative z-10 flex h-[44px] w-[44px] shrink-0 items-center justify-center transition-colors duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${iconClasses}`}
      >
        <ArrowGlyph kind={icon} />
      </span>
    </>
  );

  const sharedClass = `group relative inline-flex h-[54px] items-center rounded-full border p-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-accent,#6D28FF)] ${trackClasses} ${className}`;

  if ('href' in rest && rest.href !== undefined) {
    return (
      <a {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)} className={sharedClass}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)} className={`${sharedClass} cursor-pointer`}>
      {inner}
    </button>
  );
}
