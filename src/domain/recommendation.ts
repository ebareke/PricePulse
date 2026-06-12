import type { StorePrice } from './types';

export interface StoreRecommendation {
  storeId: number;
  storeName: string;
  priceCents: number;
  date: string;
  /** Saving vs the most expensive recent store, in cents. */
  savingCents: number;
}

/** Prices older than this are considered stale and excluded. */
export const RECENCY_WINDOW_DAYS = 120;

/**
 * Recommend the cheapest previously-visited store for a product.
 *
 * Only the latest observed price per store is considered (already enforced
 * by the query), and observations older than RECENCY_WINDOW_DAYS are dropped
 * so a year-old sale price can't win forever. Ties go to the most recent
 * observation. Requires at least two stores with fresh prices — with one
 * store there is nothing to compare.
 */
export function recommendStore(
  prices: StorePrice[],
  now: Date = new Date(),
): StoreRecommendation | null {
  const cutoff = now.getTime() - RECENCY_WINDOW_DAYS * 86_400_000;
  const fresh = prices.filter((p) => new Date(p.date).getTime() >= cutoff);
  if (fresh.length < 2) return null;

  let best = fresh[0];
  let worst = fresh[0];
  for (const p of fresh.slice(1)) {
    if (
      p.priceCents < best.priceCents ||
      (p.priceCents === best.priceCents && p.date > best.date)
    ) {
      best = p;
    }
    if (p.priceCents > worst.priceCents) worst = p;
  }

  return {
    storeId: best.storeId,
    storeName: best.storeName,
    priceCents: best.priceCents,
    date: best.date,
    savingCents: worst.priceCents - best.priceCents,
  };
}
