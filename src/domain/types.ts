/**
 * Core domain types. All monetary amounts are stored as integer cents
 * to avoid floating-point drift in aggregations.
 */

export interface Product {
  id: number;
  name: string;
  normalizedName: string;
  category: string;
  unit: string | null; // e.g. "kg", "L", "un"
  createdAt: string; // ISO 8601
}

export interface Store {
  id: number;
  name: string;
  city: string | null;
  createdAt: string;
}

export interface Purchase {
  id: number;
  productId: number;
  storeId: number;
  priceCents: number; // unit price paid, in cents (CAD)
  quantity: number;
  purchasedAt: string; // ISO 8601 date
  source: 'manual' | 'ocr';
  createdAt: string;
}

/** Purchase joined with product + store names for display. */
export interface PurchaseRow extends Purchase {
  productName: string;
  productCategory: string;
  storeName: string;
}

/** A line item parsed from a receipt, pending user confirmation. */
export interface DraftItem {
  rawText: string;
  name: string;
  priceCents: number;
  quantity: number;
  /** Existing product suggested by fuzzy matching, if any. */
  suggestedProductId?: number;
  suggestedProductName?: string;
}

export interface ParsedReceipt {
  storeName: string | null;
  date: string | null; // ISO 8601 date
  items: DraftItem[];
  totalCents: number | null;
}

export interface PricePoint {
  date: string; // ISO 8601
  priceCents: number;
}

export interface StorePrice {
  storeId: number;
  storeName: string;
  priceCents: number;
  date: string;
}

export interface InflationPoint {
  /** Month in YYYY-MM form. */
  month: string;
  /** Chained index, base 100 at the first month with data. */
  index: number;
  /** Month-over-month change in percent, null for the first month. */
  momPct: number | null;
}
