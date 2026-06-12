import { predictPrice } from '../src/domain/prediction';

describe('predictPrice', () => {
  it('returns null with fewer than 3 points', () => {
    expect(
      predictPrice([
        { date: '2026-01-01', priceCents: 500 },
        { date: '2026-02-01', priceCents: 510 },
      ]),
    ).toBeNull();
  });

  it('returns null when all points share one date', () => {
    expect(
      predictPrice([
        { date: '2026-01-01', priceCents: 500 },
        { date: '2026-01-01', priceCents: 510 },
        { date: '2026-01-01', priceCents: 520 },
      ]),
    ).toBeNull();
  });

  it('projects a perfect linear trend with r2 = 1', () => {
    // +10 cents every 10 days => +30 cents over 30 days
    const p = predictPrice([
      { date: '2026-01-01', priceCents: 500 },
      { date: '2026-01-11', priceCents: 510 },
      { date: '2026-01-21', priceCents: 520 },
    ]);
    expect(p).not.toBeNull();
    expect(p!.r2).toBeCloseTo(1);
    expect(p!.trendCentsPer30d).toBe(30);
    expect(p!.predictedCents).toBe(550); // 520 + 30
  });

  it('predicts flat prices as flat', () => {
    const p = predictPrice([
      { date: '2026-01-01', priceCents: 500 },
      { date: '2026-02-01', priceCents: 500 },
      { date: '2026-03-01', priceCents: 500 },
    ]);
    expect(p!.predictedCents).toBe(500);
    expect(p!.trendCentsPer30d).toBe(0);
  });

  it('never predicts below zero', () => {
    const p = predictPrice([
      { date: '2026-01-01', priceCents: 100 },
      { date: '2026-01-02', priceCents: 50 },
      { date: '2026-01-03', priceCents: 5 },
    ]);
    expect(p!.predictedCents).toBe(0);
  });
});
