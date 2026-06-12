import { recommendStore } from '../src/domain/recommendation';
import type { StorePrice } from '../src/domain/types';

const NOW = new Date('2026-06-11');

function price(storeId: number, storeName: string, priceCents: number, date: string): StorePrice {
  return { storeId, storeName, priceCents, date };
}

describe('recommendStore', () => {
  it('returns null with fewer than two stores', () => {
    expect(recommendStore([price(1, 'Maxi', 500, '2026-06-01')], NOW)).toBeNull();
  });

  it('picks the cheapest store and computes the saving', () => {
    const rec = recommendStore(
      [
        price(1, 'Maxi', 449, '2026-06-01'),
        price(2, 'IGA', 599, '2026-06-05'),
        price(3, 'Metro', 529, '2026-05-20'),
      ],
      NOW,
    );
    expect(rec?.storeName).toBe('Maxi');
    expect(rec?.savingCents).toBe(150);
  });

  it('ignores stale prices outside the recency window', () => {
    const rec = recommendStore(
      [
        price(1, 'Maxi', 199, '2025-01-01'), // ancient sale price
        price(2, 'IGA', 599, '2026-06-05'),
        price(3, 'Metro', 529, '2026-05-20'),
      ],
      NOW,
    );
    expect(rec?.storeName).toBe('Metro');
  });

  it('breaks price ties by recency', () => {
    const rec = recommendStore(
      [price(1, 'Maxi', 500, '2026-05-01'), price(2, 'IGA', 500, '2026-06-01')],
      NOW,
    );
    expect(rec?.storeName).toBe('IGA');
    expect(rec?.savingCents).toBe(0);
  });
});
