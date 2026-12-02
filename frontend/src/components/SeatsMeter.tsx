import type { ReactNode } from 'react';
import { filledPercent } from '@/lib/seats';
import { cn } from '@/lib/utils';

/**
 * How full a session is: a bar over the line that says it in words. The bar is decorative (`aria-hidden`); the line
 * passed as children ("2 of 12 seats free") is what a screen reader hears. Full sessions turn the bar from the brand
 * gradient to the pink-orange `--meter-full`. The width is set through the DOM style property, which the production CSP (style-src 'self') allows.
 */
export function SeatsMeter({
  taken,
  capacity,
  children,
}: {
  taken: number;
  capacity: number;
  children: ReactNode;
}) {
  const percent = filledPercent(taken, capacity);
  const full = percent >= 100;
  return (
    <div className="grid gap-1.5">
      <div
        data-slot="seats-bar"
        data-full={full}
        aria-hidden="true"
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            'h-full rounded-full',
            full ? 'bg-highlight bg-[image:var(--meter-full)]' : 'bg-primary bg-brand',
          )}
          style={{ width: `${String(percent)}%` }}
        />
      </div>
      {children}
    </div>
  );
}
