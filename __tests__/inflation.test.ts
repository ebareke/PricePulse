import {
  computeInflationSeries,
  latestMomPct,
  totalInflationPct,
  type ProductMonthAvg,
} from '../src/domain/inflation';

function row(productId: number, month: string, avg: number, spend: number): ProductMonthAvg {
  return { productId, month, avgPriceCents: avg, spendCents: spend };
}

describe('computeInflationSeries', () => {
  it('returns empty for no data', () => {
    expect(computeInflationSeries([])).toEqual([]);
  });

  it('starts at index 100', () => {
    const series = computeInflationSeries([row(1, '2026-01', 500, 500)]);
    expect(series).toEqual([{ month: '2026-01', index: 100, momPct: null }]);
  });

  it('computes a simple 10% increase on a matched product', () => {
    const series = computeInflationSeries([
      row(1, '2026-01', 500, 500),
      row(1, '2026-02', 550, 550),
    ]);
    expect(series[1].index).toBeCloseTo(110);
    expect(series[1].momPct).toBeCloseTo(10);
  });

  it('weights by spend across products', () => {
    // Product 1: +10%, total spend 1000+1100=2100. Product 2: 0%, spend 100+100=200.
    const series = computeInflationSeries([
      row(1, '2026-01', 1000, 1000),
      row(2, '2026-01', 100, 100),
      row(1, '2026-02', 1100, 1100),
      row(2, '2026-02', 100, 100),
    ]);
    const expected = ((1.1 * 2100 + 1.0 * 200) / 2300 - 1) * 100;
    expect(series[1].momPct).toBeCloseTo(expected);
  });

  it('ignores unmatched products (new in the basket)', () => {
    const series = computeInflationSeries([
      row(1, '2026-01', 500, 500),
      row(1, '2026-02', 500, 500),
      row(2, '2026-02', 9999, 9999), // new product, must not register as inflation
    ]);
    expect(series[1].momPct).toBeCloseTo(0);
  });

  it('carries the index flat through months with no overlap', () => {
    const series = computeInflationSeries([
      row(1, '2026-01', 500, 500),
      row(2, '2026-02', 300, 300),
    ]);
    expect(series[1].index).toBe(100);
    expect(series[1].momPct).toBe(0);
  });

  it('chains across three months', () => {
    const series = computeInflationSeries([
      row(1, '2026-01', 100, 100),
      row(1, '2026-02', 110, 110),
      row(1, '2026-03', 121, 121),
    ]);
    expect(series[2].index).toBeCloseTo(121);
    expect(totalInflationPct(series)).toBeCloseTo(21);
    expect(latestMomPct(series)).toBeCloseTo(10);
  });
});
