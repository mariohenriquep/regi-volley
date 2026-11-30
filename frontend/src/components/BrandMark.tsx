import { cn } from '@/lib/utils';

/**
 * The RegiVolley mark: an indoor ball in the highlight yellow. Decorative; the word "RegiVolley" next to it carries the
 * name for screen readers. The same drawing is public/favicon.svg.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn('size-6 shrink-0 text-highlight', className)}
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 2a10 10 0 0 1 4 8M2.5 9.5A10 10 0 0 1 12 12m0 0a10 10 0 0 1-6 8.5M12 12a10 10 0 0 1 9.5 2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
