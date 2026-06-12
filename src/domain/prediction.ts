import type { PricePoint } from './types';

export interface Prediction {
  /** Predicted unit price (cents) ~30 days from the last observation. */
  predictedCents: number;
  /** Average price change per 30 days, in cents (slope). */
  trendCentsPer30d: number;
  /** Coefficient of determination of the fit, in [0, 1]. */
  r2: number;
}

const MS_PER_DAY = 86_400_000;
const MIN_POINTS = 3;

/**
 * Personal price prediction: ordinary least-squares linear regression of
 * unit price over time, projected 30 days past the last purchase.
 *
 * Deliberately simple — a household typically has a handful of observations
 * per product, far too few for anything fancier to outperform a line. The
 * R² is surfaced so the UI can hedge ("tendance incertaine") when the fit
 * is poor, and predictions are clamped at zero.
 *
 * Returns null with fewer than 3 observations or when all observations
 * share the same date (vertical line — slope undefined).
 */
export function predictPrice(history: PricePoint[]): Prediction | null {
  if (history.length < MIN_POINTS) return null;

  const t0 = new Date(history[0].date).getTime();
  const xs = history.map((p) => (new Date(p.date).getTime() - t0) / MS_PER_DAY);
  const ys = history.map((p) => p.priceCents);
  const n = xs.length;

  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  if (sxx === 0) return null; // all purchases on the same day

  const slope = sxy / sxx; // cents per day
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const fitted = intercept + slope * xs[i];
    ssRes += (ys[i] - fitted) ** 2;
  }
  const r2 = syy === 0 ? 1 : Math.max(0, 1 - ssRes / syy);

  const lastX = xs[n - 1];
  const predicted = Math.max(0, Math.round(intercept + slope * (lastX + 30)));

  return {
    predictedCents: predicted,
    trendCentsPer30d: Math.round(slope * 30),
    r2,
  };
}
