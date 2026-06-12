import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'pricepulse.db';
const DATABASE_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Singleton database handle. Safe to call from anywhere, including services. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndMigrate();
  }
  return dbPromise;
}

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');
  await migrate(db);
  return db;
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= DATABASE_VERSION) return;

  if (current < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        normalized_name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL DEFAULT 'other',
        unit TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS stores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        city TEXT,
        created_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_stores_name ON stores(name COLLATE NOCASE);
      CREATE TABLE IF NOT EXISTS purchases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
        quantity REAL NOT NULL DEFAULT 1 CHECK (quantity > 0),
        purchased_at TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','ocr')),
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_purchases_product ON purchases(product_id, purchased_at);
      CREATE INDEX IF NOT EXISTS idx_purchases_store ON purchases(store_id, purchased_at);
      CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchased_at);
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

/** Used by backup import: wipe all user data inside one transaction. */
export async function clearAllData(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM purchases');
    await db.execAsync('DELETE FROM products');
    await db.execAsync('DELETE FROM stores');
  });
}
