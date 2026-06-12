import type { InflationPoint } from './types';

export interface ProductMonthAvg {
  productId: number;
  month: string; // YYYY-MM
  avgPriceCents: number;
  spendCents: number;
}

/**
 * Personal inflation index — a chained, spend-weighted price index.
 *
 * For each consecutive pair of months, we look at products purchased in BOTH
 * months ("matched pairs"), compute each product's price relative
 * (avg price now / avg price before), weight it by the user's spend on that
 * product across the two months, and chain the weighted average into a
 * running index (base 100 at the first month).
 *
 * This is essentially how Statistics Canada chains the CPI, scaled down to a
 * single household's basket. Matched pairs make the index robust to basket
 * changes: a new product appearing doesn't register as "inflation".
 *
 * Months with no overlapping products carry the index forward unchanged
 * (momPct = 0) so the series stays continuous for charting.
 */
export function computeInflationSeries(data: ProductMonthAvg[]): InflationPoint[] {
  if (data.length === 0) return [];

  // month -> productId -> {price, spend}
  const byMonth = new Map<string, Map<number, { price: number; spend: number }>>();
  for (const row of data) {
    let m = byMonth.get(row.month);
    if (!m) {
      m = new Map();
      byMonth.set(row.month, m);
    }
    m.set(row.productId, { price: row.avgPriceCents, spend: row.spendCents });
  }

  const months = [...byMonth.keys()].sort();
  const series: InflationPoint[] = [{ month: months[0], index: 100, momPct: null }];

  for (let i = 1; i < months.length; i++) {
    const prev = byMonth.get(months[i - 1])!;
    const curr = byMonth.get(months[i])!;

    let weightedRelative = 0;
    let totalWeight = 0;
    for (const [productId, currEntry] of curr) {
      const prevEntry = prev.get(productId);
      if (!prevEntry || prevEntry.price <= 0) continue;
      const relative = currEntry.price / prevEntry.price;
      const weight = currEntry.spend + prevEntry.spend;
      weightedRelative += relative * weight;
      totalWeight += weight;
    }

    const ratio = totalWeight > 0 ? weightedRelative / totalWeight : 1;
    const prevIndex = series[i - 1].index;
    const index = prevIndex * ratio;
    series.push({
      month: months[i],
      index,
      momPct: (ratio - 1) * 100,
    });
  }

  return series;
}

/**
 * Overall inflation between the first and last month of the series,
 * in percent. Null when there is less than two months of data.
 */
export function totalInflationPct(series: InflationPoint[]): number | null {
  if (series.length < 2) return null;
  const first = series[0].index;
  const last = series[series.length - 1].index;
  if (first === 0) return null;
  return ((last - first) / first) * 100;
}

/** Latest month-over-month change, in percent. Null without enough data. */
export function latestMomPct(series: InflationPoint[]): number | null {
  if (series.length < 2) return null;
  return series[series.length - 1].momPct;
}
