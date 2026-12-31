/**
 * FoodHealth Scanner — Database Service
 * Uses expo-sqlite for local storage of scan history
 */

import { deleteLocalImage } from './imageService';
import * as SQLite from 'expo-sqlite';
import {
  ScanRecord,
  MostScannedProduct,
  GrokAnalysisResult,
} from '@/constants/Types';

const DB_NAME = 'foodhealth.db';

let opening: Promise<SQLite.SQLiteDatabase> | undefined;

function getDb() {
  opening ??= SQLite.openDatabaseAsync(DB_NAME)
    .then(async (database) => {
      await initializeDb(database);
      return database;
    })
    .catch((error) => {
      opening = undefined;
      throw error;
    });
  return opening;
}

/**
 * Initialize database tables
 */
async function initializeDb(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      product_name TEXT NOT NULL,
      rating REAL NOT NULL,
      rating_label TEXT NOT NULL,
      summary TEXT NOT NULL,
      response_json TEXT NOT NULL,
      image_uri TEXT,
      timestamp INTEGER NOT NULL,
      scan_count INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS product_matches (
      scan_id TEXT PRIMARY KEY,
      photo_key TEXT NOT NULL,
      barcode TEXT,
      reuses INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS photo_lookup ON product_matches(photo_key);
    CREATE INDEX IF NOT EXISTS barcode_lookup ON product_matches(barcode);
    CREATE TRIGGER IF NOT EXISTS remove_product_match AFTER DELETE ON scans
    BEGIN
      DELETE FROM product_matches WHERE scan_id=OLD.id;
    END;
  `);
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * Save a new scan result
 */
export async function saveScan(
  result: GrokAnalysisResult,
  imageUri: string | null,
  match?: { photoKey: string; barcode: string | null },
): Promise<string> {
  const database = await getDb();
  const id = generateId();
  const timestamp = Date.now();

  await database.runAsync(
    `INSERT INTO scans (id, product_name, rating, rating_label, summary, response_json, image_uri, timestamp, scan_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      result.product_name,
      result.rating,
      result.rating_label,
      result.summary,
      JSON.stringify(result),
      imageUri,
      timestamp,
      1,
    ],
  );

  if (match) {
    // Cache indexing should never discard a successful report.
    await database
      .runAsync(
        'INSERT INTO product_matches(scan_id,photo_key,barcode) SELECT id,?,? FROM scans WHERE id=?',
        [match.photoKey, match.barcode, id],
      )
      .catch(() => console.warn('Report saved without a lookup index'));
  }
  return id;
}

export type ProductMatch = Pick<
  ScanRecord,
  'id' | 'product_name' | 'timestamp'
>;

// Page through pre-index scans without loading the entire photo library in memory.
export async function nextUnindexed(before: number) {
  const db = await getDb();
  return db.getFirstAsync<{ cursor: number; id: string; image_uri: string }>(
    `SELECT s.rowid AS cursor,s.id,s.image_uri FROM scans s
     LEFT JOIN product_matches m ON m.scan_id=s.id
     WHERE s.rowid < ? AND m.scan_id IS NULL AND s.image_uri IS NOT NULL
     ORDER BY s.rowid DESC LIMIT 1`,
    [before],
  );
}

export async function indexExisting(
  id: string,
  key: string,
  barcode: string | null,
) {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR IGNORE INTO product_matches(scan_id,photo_key,barcode) SELECT id,?,? FROM scans WHERE id=?',
    [key, barcode, id],
  );
}

export async function findSaved(
  kind: 'photo' | 'barcode',
  value: string,
): Promise<ProductMatch | null> {
  if (!value) return null;
  const db = await getDb();
  const field = kind === 'photo' ? 'photo_key' : 'barcode';
  return db.getFirstAsync<ProductMatch>(
    `SELECT s.id,s.product_name,s.timestamp FROM product_matches m
     JOIN scans s ON s.id=m.scan_id WHERE m.${field}=?
     ORDER BY s.timestamp DESC,s.rowid DESC LIMIT 1`,
    [value],
  );
}

export async function recordReuse(id: string) {
  const db = await getDb();
  const result = await db.runAsync(
    'UPDATE product_matches SET reuses=reuses+1 WHERE scan_id=?',
    [id],
  );
  return result.changes > 0;
}

/**
 * Get a scan by ID
 */
export async function getScanById(id: string): Promise<ScanRecord | null> {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return null;
  }
  const database = await getDb();
  const result = await database.getFirstAsync<ScanRecord>(
    'SELECT * FROM scans WHERE id = ?',
    [id],
  );
  return result || null;
}

/**
 * Get all scan history, ordered by date descending
 */
export async function getHistory(limit: number = 100): Promise<ScanRecord[]> {
  const database = await getDb();
  const results = await database.getAllAsync<ScanRecord>(
    'SELECT * FROM scans ORDER BY timestamp DESC, rowid DESC LIMIT ?',
    [limit],
  );
  return results;
}

/**
 * Get most scanned products (up to 6)
 */
export async function getMostScanned(
  limit: number = 6,
): Promise<MostScannedProduct[]> {
  const database = await getDb();
  const results = await database.getAllAsync<MostScannedProduct>(
    `WITH ranked AS (
       SELECT product_name, rating, image_uri, id AS latest_scan_id, timestamp,
              SUM(1+COALESCE(m.reuses,0)) OVER (PARTITION BY product_name) AS scan_count,
              ROW_NUMBER() OVER (PARTITION BY product_name ORDER BY timestamp DESC, scans.rowid DESC) AS position
       FROM scans LEFT JOIN product_matches m ON m.scan_id=scans.id
     )
     SELECT *, timestamp AS latest_timestamp FROM ranked WHERE position = 1
     ORDER BY scan_count DESC, timestamp DESC
     LIMIT ?`,
    [limit],
  );
  return results;
}

/**
 * Delete a scan by ID
 */
export async function deleteScan(id: string): Promise<void> {
  const database = await getDb();
  const row = await database.getFirstAsync<{ image_uri: string | null }>(
    'DELETE FROM scans WHERE id = ? RETURNING image_uri',
    [id],
  );
  if (row?.image_uri) await deleteLocalImage(row.image_uri);
}

/**
 * Clear all scan history
 */
export async function clearHistory(): Promise<void> {
  const database = await getDb();
  const rows = await database.getAllAsync<{ image_uri: string | null }>(
    'DELETE FROM scans RETURNING image_uri',
  );
  for (const row of rows) {
    if (row.image_uri) await deleteLocalImage(row.image_uri);
  }
}

/**
 * Get total count of scans
 */
export async function getScanCount(): Promise<number> {
  const database = await getDb();
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM scans',
  );
  return result?.count ?? 0;
}

/**
 * Save a setting
 */
export async function saveSetting(key: string, value: string): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value],
  );
}

/**
 * Get a setting
 */
export async function getSetting(key: string): Promise<string | null> {
  const database = await getDb();
  const result = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  return result?.value ?? null;
}

/**
 * Calculate approximate cache size
 */
export async function getCacheSize(): Promise<string> {
  const database = await getDb();
  const result = await database.getFirstAsync<{ total: number }>(
    "SELECT SUM(LENGTH(response_json) + LENGTH(COALESCE(image_uri, ''))) as total FROM scans",
  );
  const bytes = result?.total ?? 0;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
