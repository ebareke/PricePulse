import { findBestMatch, normalizeText, similarity } from '../src/domain/matching';

describe('normalizeText', () => {
  it('lowercases, strips accents and punctuation', () => {
    expect(normalizeText('Crème Glacée — Vanille!')).toBe('creme glacee vanille');
  });
  it('keeps percentages and digits', () => {
    expect(normalizeText('LAIT 2% 4L')).toBe('lait 2% 4l');
  });
});

describe('similarity', () => {
  it('is 1 for identical strings after normalization', () => {
    expect(similarity('Lait 2%', 'LAIT 2%')).toBe(1);
  });
  it('is high for OCR-style variants of the same product', () => {
    expect(similarity('LAIT 2% 4L', 'Lait 2% Natrel 4L')).toBeGreaterThan(0.55);
  });
  it('is low for unrelated products', () => {
    expect(similarity('Ketchup Heinz', 'Papier hygiénique')).toBeLessThan(0.4);
  });
  it('handles empty strings', () => {
    expect(similarity('', 'lait')).toBe(0);
  });
});

describe('findBestMatch', () => {
  const catalog = [
    { id: 1, name: 'Lait 2% 4L' },
    { id: 2, name: 'Pain tranché blanc' },
    { id: 3, name: 'Yogourt grec nature' },
  ];

  it('finds the right product for a noisy OCR name', () => {
    const match = findBestMatch('LAIT 2 4L', catalog);
    expect(match?.id).toBe(1);
  });

  it('returns null when nothing is close enough', () => {
    expect(findBestMatch('Pneus d’hiver', catalog)).toBeNull();
  });

  it('picks the best of several candidates', () => {
    const match = findBestMatch('yogourt grec', catalog);
    expect(match?.id).toBe(3);
  });
});
