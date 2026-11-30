/** How full a session is, as a whole percentage kept between 0 and 100 (0 when there are no seats). */
export function filledPercent(taken: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((taken / capacity) * 100)));
}
