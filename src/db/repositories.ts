import { getDb } from './database';
import { normalizeText } from '../domain/matching';
import type {
  Product,
  PurchaseRow,
  PricePoint,
  Store,
  StorePrice,
} from '../domain/types';

function nowIso(): string {
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

interface ProductDbRow {
  id: number;
  name: string;
  normalized_name: string;
  category: string;
  unit: string | null;
  created_at: string;
}

function toProduct(r: ProductDbRow): Product {
  return {
    id: r.id,
    name: r.name,
    normalizedName: r.normalized_name,
    category: r.category,
    unit: r.unit,
    createdAt: r.created_at,
  };
}

export async function listProducts(): Promise<Product[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ProductDbRow>(
    'SELECT * FROM products ORDER BY name COLLATE NOCASE',
  );
  return rows.map(toProduct);
}

export async function getProduct(id: number): Promise<Product | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<ProductDbRow>('SELECT * FROM products WHERE id = ?', id);
  return row ? toProduct(row) : null;
}

/** Find by exact normalized name, else create. Returns the product id. */
export async function getOrCreateProduct(
  name: string,
  category: string,
  unit: string | null = null,
): Promise<number> {
  const db = await getDb();
  const norm = normalizeText(name);
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM products WHERE normalized_name = ?',
    norm,
  );
  if (existing) return existing.id;
  const res = await db.runAsync(
    'INSERT INTO products (name, normalized_name, category, unit, created_at) VALUES (?, ?, ?, ?, ?)',
    name.trim(),
    norm,
    category,
    unit,
    nowIso(),
  );
  return res.lastInsertRowId;
}

export async function updateProduct(
  id: number,
  fields: { name?: string; category?: string; unit?: string | null },
): Promise<void> {
  const db = await getDb();
  if (fields.name !== undefined) {
    await db.runAsync(
      'UPDATE products SET name = ?, normalized_name = ? WHERE id = ?',
      fields.name.trim(),
      normalizeText(fields.name),
      id,
    );
  }
  if (fields.category !== undefined) {
    await db.runAsync('UPDATE products SET category = ? WHERE id = ?', fields.category, id);
  }
  if (fields.unit !== undefined) {
    await db.runAsync('UPDATE products SET unit = ? WHERE id = ?', fields.unit, id);
  }
}

export async function deleteProduct(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM purchases WHERE product_id = ?', id);
  await db.runAsync('DELETE FROM products WHERE id = ?', id);
}

export async function countProducts(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM products');
  return row?.n ?? 0;
}

// ---------------------------------------------------------------------------
// Stores
// ---------------------------------------------------------------------------

interface StoreDbRow {
  id: number;
  name: string;
  city: string | null;
  created_at: string;
}

export async function listStores(): Promise<Store[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<StoreDbRow>(
    'SELECT * FROM stores ORDER BY name COLLATE NOCASE',
  );
  return rows.map((r) => ({ id: r.id, name: r.name, city: r.city, createdAt: r.created_at }));
}

export async function getOrCreateStore(name: string, city: string | null = null): Promise<number> {
  const db = await getDb();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM stores WHERE name = ? COLLATE NOCASE',
    name.trim(),
  );
  if (existing) return existing.id;
  const res = await db.runAsync(
    'INSERT INTO stores (name, city, created_at) VALUES (?, ?, ?)',
    name.trim(),
    city,
    nowIso(),
  );
  return res.lastInsertRowId;
}

// ---------------------------------------------------------------------------
// Purchases
// ---------------------------------------------------------------------------

export interface NewPurchase {
  productId: number;
  storeId: number;
  priceCents: number;
  quantity: number;
  purchasedAt: string;
  source: 'manual' | 'ocr';
}

export async function addPurchase(p: NewPurchase): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    `INSERT INTO purchases (product_id, store_id, price_cents, quantity, purchased_at, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    p.productId,
    p.storeId,
    p.priceCents,
    p.quantity,
    p.purchasedAt,
    p.source,
    nowIso(),
  );
  return res.lastInsertRowId;
}

export async function deletePurchase(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM purchases WHERE id = ?', id);
}

interface PurchaseJoinRow {
  id: number;
  product_id: number;
  store_id: number;
  price_cents: number;
  quantity: number;
  purchased_at: string;
  source: string;
  created_at: string;
  product_name: string;
  product_category: string;
  store_name: string;
}

function toPurchaseRow(r: PurchaseJoinRow): PurchaseRow {
  return {
    id: r.id,
    productId: r.product_id,
    storeId: r.store_id,
    priceCents: r.price_cents,
    quantity: r.quantity,
    purchasedAt: r.purchased_at,
    source: r.source as 'manual' | 'ocr',
    createdAt: r.created_at,
    productName: r.product_name,
    productCategory: r.product_category,
    storeName: r.store_name,
  };
}

const PURCHASE_SELECT = `
  SELECT pu.*, pr.name AS product_name, pr.category AS product_category, st.name AS store_name
  FROM purchases pu
  JOIN products pr ON pr.id = pu.product_id
  JOIN stores st ON st.id = pu.store_id
`;

export async function listRecentPurchases(limit: number = 50): Promise<PurchaseRow[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<PurchaseJoinRow>(
    `${PURCHASE_SELECT} ORDER BY pu.purchased_at DESC, pu.id DESC LIMIT ?`,
    limit,
  );
  return rows.map(toPurchaseRow);
}

export async function listPurchasesForProduct(productId: number): Promise<PurchaseRow[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<PurchaseJoinRow>(
    `${PURCHASE_SELECT} WHERE pu.product_id = ? ORDER BY pu.purchased_at ASC, pu.id ASC`,
    productId,
  );
  return rows.map(toPurchaseRow);
}

/** Unit-price history for one product (chart input). */
export async function priceHistory(productId: number): Promise<PricePoint[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ purchased_at: string; price_cents: number }>(
    `SELECT purchased_at, price_cents FROM purchases
     WHERE product_id = ? ORDER BY purchased_at ASC, id ASC`,
    productId,
  );
  return rows.map((r) => ({ date: r.purchased_at, priceCents: r.price_cents }));
}

/** Latest unit price per store for one product, most recent first. */
export async function latestPriceByStore(productId: number): Promise<StorePrice[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    store_id: number;
    store_name: string;
    price_cents: number;
    purchased_at: string;
  }>(
    `SELECT pu.store_id, st.name AS store_name, pu.price_cents, pu.purchased_at
     FROM purchases pu
     JOIN stores st ON st.id = pu.store_id
     WHERE pu.product_id = ?
       AND pu.purchased_at = (
         SELECT MAX(p2.purchased_at) FROM purchases p2
         WHERE p2.product_id = pu.product_id AND p2.store_id = pu.store_id
       )
     GROUP BY pu.store_id`,
    productId,
  );
  return rows.map((r) => ({
    storeId: r.store_id,
    storeName: r.store_name,
    priceCents: r.price_cents,
    date: r.purchased_at,
  }));
}

/** Total spend (price × quantity) grouped by YYYY-MM month. */
export async function monthlySpend(): Promise<{ month: string; totalCents: number }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ month: string; total: number }>(
    `SELECT substr(purchased_at, 1, 7) AS month,
            CAST(ROUND(SUM(price_cents * quantity)) AS INTEGER) AS total
     FROM purchases GROUP BY month ORDER BY month ASC`,
  );
  return rows.map((r) => ({ month: r.month, totalCents: r.total }));
}

/** Spend by category for a given YYYY-MM month. */
export async function spendByCategory(
  month: string,
): Promise<{ category: string; totalCents: number }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ category: string; total: number }>(
    `SELECT pr.category AS category,
            CAST(ROUND(SUM(pu.price_cents * pu.quantity)) AS INTEGER) AS total
     FROM purchases pu JOIN products pr ON pr.id = pu.product_id
     WHERE substr(pu.purchased_at, 1, 7) = ?
     GROUP BY pr.category ORDER BY total DESC`,
    month,
  );
  return rows.map((r) => ({ category: r.category, totalCents: r.total }));
}

/**
 * Monthly average unit price + spend per product, for the inflation index.
 * Returns one row per (product, month) with data.
 */
export async function monthlyProductAverages(): Promise<
  { productId: number; month: string; avgPriceCents: number; spendCents: number }[]
> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    product_id: number;
    month: string;
    avg_price: number;
    spend: number;
  }>(
    `SELECT product_id, substr(purchased_at, 1, 7) AS month,
            AVG(price_cents) AS avg_price,
            SUM(price_cents * quantity) AS spend
     FROM purchases GROUP BY product_id, month ORDER BY month ASC`,
  );
  return rows.map((r) => ({
    productId: r.product_id,
    month: r.month,
    avgPriceCents: r.avg_price,
    spendCents: r.spend,
  }));
}

// ---------------------------------------------------------------------------
// Backup support
// ---------------------------------------------------------------------------

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  products: ProductDbRow[];
  stores: StoreDbRow[];
  purchases: Omit<PurchaseJoinRow, 'product_name' | 'product_category' | 'store_name'>[];
}

export async function dumpAllData(): Promise<BackupPayload> {
  const db = await getDb();
  const products = await db.getAllAsync<ProductDbRow>('SELECT * FROM products');
  const stores = await db.getAllAsync<StoreDbRow>('SELECT * FROM stores');
  const purchases = await db.getAllAsync<BackupPayload['purchases'][number]>(
    'SELECT * FROM purchases',
  );
  return { version: 1, exportedAt: nowIso(), products, stores, purchases };
}

/** Replace all local data with the payload (used by import). */
export async function restoreAllData(payload: BackupPayload): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM purchases; DELETE FROM products; DELETE FROM stores;');
    for (const p of payload.products) {
      await db.runAsync(
        'INSERT INTO products (id, name, normalized_name, category, unit, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        p.id, p.name, p.normalized_name, p.category, p.unit, p.created_at,
      );
    }
    for (const s of payload.stores) {
      await db.runAsync(
        'INSERT INTO stores (id, name, city, created_at) VALUES (?, ?, ?, ?)',
        s.id, s.name, s.city, s.created_at,
      );
    }
    for (const pu of payload.purchases) {
      await db.runAsync(
        `INSERT INTO purchases (id, product_id, store_id, price_cents, quantity, purchased_at, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        pu.id, pu.product_id, pu.store_id, pu.price_cents, pu.quantity, pu.purchased_at, pu.source, pu.created_at,
      );
    }
  });
}
