import type { DraftItem, ParsedReceipt } from './types';
import { normalizeText } from './matching';

/**
 * Heuristic parser turning raw OCR text into reviewable line items.
 *
 * Handles North-American and European receipts: French/English/German/
 * Spanish/Italian/Dutch keywords, GST-PST/TPS-TVQ/TAX/VAT/MwSt/IVA/BTW/TVA
 * tax lines, dot and comma decimals, €/£/$ symbols, "2 @ 1,99" and
 * "2 x 1,99" quantity lines, and day-first vs month-first dates (chosen by
 * the caller from the device region). Output is always shown to the user
 * for confirmation — the parser optimizes for recall (don't lose items)
 * and lets the review screen fix precision.
 */

export interface ParseOptions {
  /**
   * How to read ambiguous numeric dates like 06/12/2026.
   * 'dmy' (rest of the world) is the default; pass 'mdy' for US receipts.
   */
  dateOrder?: 'dmy' | 'mdy';
}

/**
 * Well-known retail banners, used to detect the store name. Grouped by
 * region; matching is word-boundary based so short names ("dia", "iga")
 * can't fire inside longer words.
 */
const KNOWN_STORES = [
  // Canada / Québec
  'maxi', 'iga', 'metro', 'super c', 'provigo', 'jean coutu', 'pharmaprix',
  'uniprix', 'brunet', 'dollarama', 'adonis', 'avril', 'rachelle bery',
  'loblaws', 'no frills', 'food basics', 'giant tiger', 'canadian tire',
  'bulk barn', 'marche richelieu', 'bonichoix', 'sobeys', 'shoppers drug mart',
  // United States
  'walmart', 'costco', 'target', 'kroger', 'safeway', 'publix', 'walgreens',
  'cvs', 'trader joe', 'whole foods', 'heb', 'meijer', 'albertsons',
  'food lion', 'piggly wiggly', 'wegmans', 'stop shop',
  // France / Belgique / Suisse
  'carrefour', 'leclerc', 'intermarche', 'auchan', 'monoprix', 'franprix',
  'casino', 'super u', 'hyper u', 'grand frais', 'picard', 'biocoop',
  'delhaize', 'colruyt', 'migros', 'denner',
  // Germany / Austria
  'lidl', 'aldi', 'edeka', 'rewe', 'kaufland', 'netto', 'penny', 'dm',
  'rossmann', 'norma', 'billa', 'hofer',
  // UK / Ireland
  'tesco', 'sainsbury', 'asda', 'morrisons', 'waitrose', 'co-op', 'boots',
  'marks spencer', 'dunnes',
  // Spain / Italy / Netherlands
  'mercadona', 'dia', 'eroski', 'alcampo', 'esselunga', 'conad', 'coop',
  'albert heijn', 'jumbo', 'spar',
];

/** Lines containing these (normalized) words are never items. */
const NON_ITEM_KEYWORDS = [
  // Subtotals / totals / taxes — NA
  'sous-total', 'sous total', 'subtotal', 'total', 'tps', 'tvq', 'gst', 'qst',
  'hst', 'pst', 'taxe', 'tax',
  // Taxes — Europe
  'tva', 'vat', 'mwst', 'ust', 'iva', 'btw', 'steuer',
  // Totals — Europe
  'summe', 'gesamt', 'zwischensumme', 'totaal', 'betalen', 'a payer',
  'montant', 'importe', 'totale',
  // Payment / change
  'debit', 'credit', 'comptant', 'cash', 'change', 'monnaie', 'remise',
  'visa', 'mastercard', 'interac', 'approuve', 'approved', 'solde', 'balance',
  'ec-karte', 'girocard', 'karte', 'kontaktlos', 'bargeld', 'ruckgeld',
  'rueckgeld', 'tarjeta', 'efectivo', 'cambio', 'contanti', 'carta',
  'pinnen', 'wisselgeld', 'carte bancaire', 'cheque', 'espece',
  // Deposits / discounts
  'coupon', 'rabais total', 'pfand', 'leergut', 'statiegeld', 'consigne',
  'discount', 'reduction', 'sconto', 'descuento',
  // Boilerplate
  'nombre d articles', 'items sold', 'merci', 'thank you', 'bienvenue',
  'danke', 'vielen dank', 'gracias', 'grazie', 'bedankt', 'facture',
  'caisse', 'caissier', 'kasse', 'beleg', 'kassabon', 'transaction',
  'terminal', 'numero', 'tel', 'telephone', 'www', 'survey', 'sondage',
  'points', 'recompense', 'air miles', 'pc optimum', 'clubcard', 'nectar',
  'payback', 'deutschlandcard',
];

/** Keywords that mark the grand-total line (scanned bottom-up). */
const TOTAL_KEYWORDS = ['total', 'summe', 'gesamt', 'betalen', 'a payer', 'importe'];
/** A total line must not contain these (they mark subtotals). */
const TOTAL_EXCLUSIONS = ['sous', 'sub', 'zwischen'];

/** Matches a price at the end of a line: "7.49", "7,49", optional tax code letters. */
const PRICE_AT_END = /(\d{1,4})[.,](\d{2})\s*-?\s*([A-Z]{1,3})?$/;

/** A negative price at line end — a discount or deposit refund, never an item. */
const NEGATIVE_PRICE_AT_END = /(?:^|\s)-\s?\d{1,4}[.,]\d{2}\s*([A-Z]{1,3})?$/;

/** Quantity prefix lines: "2 @ 1,99" (NA) or "2 x 1,99" / "2 × 1,99" (EU). */
const QTY_AT = /^(\d{1,3})\s*(?:@|x|×)\s*(\d{1,4})[.,](\d{2})/i;

/** Weight lines: "0,956 kg @ 4,39/kg" or "0.956 kg x 4.39". */
const WEIGHT_AT = /^(\d{1,3}[.,]\d{1,3})\s*(?:kg|lb)\s*(?:@|x|×)\s*(\d{1,4})[.,](\d{2})/i;

/** Trailing currency tokens stripped before price matching. */
const CURRENCY_AT_END = /\s*(?:€|£|\$|EUR|CHF|USD|CAD|GBP)\s*$/i;

function toIsoDate(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseCents(whole: string, frac: string): number {
  return Number(whole) * 100 + Number(frac);
}

function isNonItemLine(line: string): boolean {
  const norm = normalizeText(line);
  return NON_ITEM_KEYWORDS.some((k) => norm.includes(k));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function detectStore(lines: string[]): string | null {
  // Store banner is almost always within the first few printed lines.
  for (const line of lines.slice(0, 6)) {
    const norm = normalizeText(line);
    for (const store of KNOWN_STORES) {
      const re = new RegExp(`\\b${escapeRegExp(store)}\\b`);
      if (re.test(norm)) {
        return store
          .split(' ')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      }
    }
  }
  // Fall back to the first line with letters and no price.
  for (const line of lines.slice(0, 3)) {
    if (/[a-zA-Z]{3,}/.test(line) && !PRICE_AT_END.test(line.trim())) {
      return line.trim();
    }
  }
  return null;
}

function detectDate(lines: string[], order: 'dmy' | 'mdy'): string | null {
  for (const line of lines) {
    // ISO-ish: 2026-06-11, 2026/06/11, 2026.06.11
    let m = line.match(/(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) {
      const iso = toIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));
      if (iso) return iso;
    }
    // Numeric: 11/06/2026, 11-06-26, 12.06.2026 — order is region-dependent.
    m = line.match(/(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})(?!\d)/);
    if (m) {
      const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
      const a = Number(m[1]);
      const b = Number(m[2]);
      // Unambiguous: a number over 12 can only be the day.
      let iso: string | null;
      if (a > 12 && b <= 12) iso = toIsoDate(year, b, a);
      else if (b > 12 && a <= 12) iso = toIsoDate(year, a, b);
      else iso = order === 'mdy' ? toIsoDate(year, a, b) : toIsoDate(year, b, a);
      if (iso) return iso;
    }
  }
  return null;
}

function detectTotal(lines: string[]): number | null {
  // Scan bottom-up: the grand total is below subtotals.
  for (let i = lines.length - 1; i >= 0; i--) {
    const norm = normalizeText(lines[i]);
    if (
      TOTAL_KEYWORDS.some((k) => norm.includes(k)) &&
      !TOTAL_EXCLUSIONS.some((k) => norm.includes(k))
    ) {
      const m = lines[i].trim().match(PRICE_AT_END);
      if (m) return parseCents(m[1], m[2]);
    }
  }
  return null;
}

/** Strip trailing price/tax-code and clean an item name for display. */
function cleanItemName(line: string): string {
  let name = line.replace(PRICE_AT_END, '').trim();
  name = name.replace(/^\d{6,}\s*/, ''); // leading UPC/PLU codes
  name = name.replace(/[*#€£$]+/g, ' ').replace(/\s+/g, ' ').trim();
  return name;
}

export function parseReceipt(rawText: string, options: ParseOptions = {}): ParsedReceipt {
  const dateOrder = options.dateOrder ?? 'dmy';

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim().replace(CURRENCY_AT_END, ''))
    .filter((l) => l.length > 0);

  const storeName = detectStore(lines);
  const date = detectDate(lines, dateOrder);
  const totalCents = detectTotal(lines);

  const items: DraftItem[] = [];
  let pendingQty: { quantity: number; unitCents: number } | null = null;

  for (const line of lines) {
    // Quantity prefix line ("2 @ 1,99" / "2 x 1,99") — applies to the NEXT
    // priced line on some banners, or the same line on others.
    const qtyMatch = line.match(QTY_AT);
    const weightMatch = line.match(WEIGHT_AT);
    if (qtyMatch && !PRICE_AT_END.test(line.replace(QTY_AT, '').trim())) {
      pendingQty = {
        quantity: Number(qtyMatch[1]),
        unitCents: parseCents(qtyMatch[2], qtyMatch[3]),
      };
      continue;
    }
    if (weightMatch) {
      pendingQty = {
        quantity: Number(weightMatch[1].replace(',', '.')),
        unitCents: parseCents(weightMatch[2], weightMatch[3]),
      };
      continue;
    }

    if (isNonItemLine(line)) continue;

    // Discounts and deposit refunds (negative amounts) are not products.
    if (NEGATIVE_PRICE_AT_END.test(line)) {
      pendingQty = null;
      continue;
    }

    const priceMatch = line.match(PRICE_AT_END);
    if (!priceMatch) continue;

    const name = cleanItemName(line);
    // Discard junk: pure numbers, single chars, leftover codes.
    if (name.length < 2 || !/[a-zA-Z]{2,}/.test(name)) {
      pendingQty = null;
      continue;
    }

    const lineCents = parseCents(priceMatch[1], priceMatch[2]);
    if (pendingQty) {
      items.push({
        rawText: line,
        name,
        priceCents: pendingQty.unitCents,
        quantity: pendingQty.quantity,
      });
      pendingQty = null;
    } else {
      items.push({ rawText: line, name, priceCents: lineCents, quantity: 1 });
    }
  }

  return { storeName, date, items, totalCents };
}
