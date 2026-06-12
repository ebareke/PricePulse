import { parseReceipt } from '../src/domain/receiptParser';

const MAXI_RECEIPT = `MAXI LONGUEUIL
1234 BOUL ROLAND-THERRIEN
LONGUEUIL QC J4J 2C1
2026-06-08 14:32
LAIT 2% 4L 7.49
PAIN TRANCHE BLANC 3,99
2 @ 1,99
BANANES
3.98
SOUS-TOTAL 15.46
TPS 0.00
TVQ 0.00
TOTAL 15.46
DEBIT 15.46
MERCI DE MAGASINER CHEZ MAXI`;

describe('parseReceipt — Québec grocery receipt', () => {
  const parsed = parseReceipt(MAXI_RECEIPT);

  it('detects the store banner', () => {
    expect(parsed.storeName).toBe('Maxi');
  });

  it('detects the date in ISO form', () => {
    expect(parsed.date).toBe('2026-06-08');
  });

  it('detects the grand total, not the subtotal', () => {
    expect(parsed.totalCents).toBe(1546);
  });

  it('extracts items with prices, both dot and comma decimals', () => {
    const names = parsed.items.map((i) => i.name);
    expect(names).toContain('LAIT 2% 4L');
    expect(names).toContain('PAIN TRANCHE BLANC');
    const lait = parsed.items.find((i) => i.name === 'LAIT 2% 4L')!;
    expect(lait.priceCents).toBe(749);
    const pain = parsed.items.find((i) => i.name === 'PAIN TRANCHE BLANC')!;
    expect(pain.priceCents).toBe(399);
  });

  it('excludes tax/total/payment lines from items', () => {
    const names = parsed.items.map((i) => i.name.toLowerCase());
    for (const banned of ['total', 'tps', 'tvq', 'debit', 'merci']) {
      expect(names.some((n) => n.includes(banned))).toBe(false);
    }
  });
});

describe('parseReceipt — quantity and weight lines', () => {
  it('applies "n @ price" to the following item', () => {
    const parsed = parseReceipt(`IGA
2 @ 1,99
YOGOURT GREC 3.98`);
    const item = parsed.items.find((i) => i.name.includes('YOGOURT'))!;
    expect(item.quantity).toBe(2);
    expect(item.priceCents).toBe(199);
  });

  it('applies weight pricing to the following item', () => {
    const parsed = parseReceipt(`METRO
0,956 kg @ 4,39/kg
POMMES GALA 4.20`);
    const item = parsed.items.find((i) => i.name.includes('POMMES'))!;
    expect(item.quantity).toBeCloseTo(0.956);
    expect(item.priceCents).toBe(439);
  });
});

describe('parseReceipt — date formats', () => {
  it('parses day-first dates (fr-CA convention)', () => {
    expect(parseReceipt('IGA\n25/01/2026\nLAIT 5.99').date).toBe('2026-01-25');
  });
  it('disambiguates when the day is > 12', () => {
    expect(parseReceipt('IGA\n01/25/2026\nLAIT 5.99').date).toBe('2026-01-25');
  });
});

describe('parseReceipt — German receipt (Lidl)', () => {
  const parsed = parseReceipt(`LIDL
HAUPTSTR. 12 BERLIN
12.06.2026 18:22
MILCH 3,5% 1L 1,09 A
2 x 1,99
BIO EIER 10ER 3,98 A
PFAND -0,25
ZWISCHENSUMME 5,07
SUMME 5,07 €
EC-KARTE 5,07
MWST A 7% 0,33
VIELEN DANK`);

  it('detects the store banner', () => {
    expect(parsed.storeName).toBe('Lidl');
  });

  it('parses dotted day-first dates', () => {
    expect(parsed.date).toBe('2026-06-12');
  });

  it('detects SUMME as the grand total, ignoring ZWISCHENSUMME and €', () => {
    expect(parsed.totalCents).toBe(507);
  });

  it('extracts items with German tax-class letters and "x" quantities', () => {
    const milch = parsed.items.find((i) => i.name.includes('MILCH'))!;
    expect(milch.priceCents).toBe(109);
    const eier = parsed.items.find((i) => i.name.includes('EIER'))!;
    expect(eier.quantity).toBe(2);
    expect(eier.priceCents).toBe(199);
  });

  it('excludes deposit refunds, tax, payment and greeting lines', () => {
    const names = parsed.items.map((i) => i.name.toLowerCase());
    for (const banned of ['pfand', 'summe', 'mwst', 'karte', 'dank']) {
      expect(names.some((n) => n.includes(banned))).toBe(false);
    }
    expect(parsed.items).toHaveLength(2);
  });
});

describe('parseReceipt — UK receipt (Tesco)', () => {
  const parsed = parseReceipt(`TESCO EXPRESS
LONDON ROAD
12/06/2026
SEMI SKIMMED MILK 1.15
HOVIS BREAD 1.40
TOTAL TO PAY £2.55
VAT NUMBER 220430231
THANK YOU FOR SHOPPING`);

  it('detects the store and day-first date', () => {
    expect(parsed.storeName).toBe('Tesco');
    expect(parsed.date).toBe('2026-06-12');
  });

  it('reads the £ total', () => {
    expect(parsed.totalCents).toBe(255);
  });

  it('keeps the two items and drops VAT/total lines', () => {
    expect(parsed.items.map((i) => i.name)).toEqual(['SEMI SKIMMED MILK', 'HOVIS BREAD']);
  });
});

describe('parseReceipt — US receipt (month-first dates)', () => {
  const parsed = parseReceipt(
    `WALMART SUPERCENTER
06/12/2026
GV MILK 1GAL 3.42
SUBTOTAL 3.42
TAX 0.28
TOTAL 3.70
VISA TEND 3.70`,
    { dateOrder: 'mdy' },
  );

  it('reads month-first dates when asked to', () => {
    expect(parsed.date).toBe('2026-06-12');
  });

  it('detects store, items and total', () => {
    expect(parsed.storeName).toBe('Walmart');
    expect(parsed.items.map((i) => i.name)).toEqual(['GV MILK 1GAL']);
    expect(parsed.totalCents).toBe(370);
  });
});

describe('parseReceipt — discounts are not items', () => {
  it('skips negative-amount lines', () => {
    const parsed = parseReceipt(`IGA
LAIT 2% 4L 7.49
RABAIS MEMBRE -0,50`);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].name).toBe('LAIT 2% 4L');
  });
});

describe('parseReceipt — junk resilience', () => {
  it('returns no items for unreadable text', () => {
    const parsed = parseReceipt('@@@@\n12345\n----');
    expect(parsed.items).toHaveLength(0);
  });

  it('strips leading UPC codes from item names', () => {
    const parsed = parseReceipt('MAXI\n062639412345 KETCHUP HEINZ 4.99');
    expect(parsed.items[0].name).toBe('KETCHUP HEINZ');
  });
});
