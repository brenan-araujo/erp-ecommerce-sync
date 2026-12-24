import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config';

/**
 * Camada de estado local usando o módulo nativo `node:sqlite` (Node.js 22+).
 * Mantém o mapeamento ERP <-> E-commerce, o hash MD5 para delta sync e o
 * histórico estruturado de execuções sem exigir compilação nativa C++.
 */
let db: DatabaseSync | null = null;

export function getDb(customPath?: string): DatabaseSync {
  const target = customPath || config.dbPath;
  if (db && !customPath) return db;

  if (target !== ':memory:') {
    fs.mkdirSync(path.dirname(target), { recursive: true });
  }
  const instance = new DatabaseSync(target);
  instance.exec('PRAGMA journal_mode = WAL;');
  instance.exec('PRAGMA foreign_keys = ON;');
  runMigrations(instance);

  if (!customPath) db = instance;
  return instance;
}

export function resetDb(instance?: DatabaseSync): void {
  if (instance) {
    instance.close();
  } else if (db) {
    db.close();
    db = null;
  }
}

function runMigrations(instance: DatabaseSync): void {
  instance.exec(`
    CREATE TABLE IF NOT EXISTS product_map (
      erp_sku_id       INTEGER PRIMARY KEY,
      store_product_id INTEGER,
      last_hash        TEXT,
      synced_at        TEXT
    );

    CREATE TABLE IF NOT EXISTS sync_log (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      type        TEXT    NOT NULL,
      status      TEXT    NOT NULL,
      total       INTEGER DEFAULT 0,
      created     INTEGER DEFAULT 0,
      updated     INTEGER DEFAULT 0,
      skipped     INTEGER DEFAULT 0,
      errors      INTEGER DEFAULT 0,
      message     TEXT,
      started_at  TEXT    NOT NULL,
      finished_at TEXT
    );

    CREATE TABLE IF NOT EXISTS kv_store (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export interface ProductMapRow {
  erp_sku_id: number;
  store_product_id: number | null;
  last_hash: string | null;
  synced_at: string | null;
}

export interface SyncCounters {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  errors: number;
}

export function getProductMap(erpSkuId: number, instance = getDb()): ProductMapRow | undefined {
  return instance
    .prepare('SELECT * FROM product_map WHERE erp_sku_id = ?')
    .get(erpSkuId) as ProductMapRow | undefined;
}

export function getAllProductMaps(instance = getDb()): ProductMapRow[] {
  return instance.prepare('SELECT * FROM product_map ORDER BY erp_sku_id').all() as unknown as ProductMapRow[];
}

export function upsertProductMap(
  erpSkuId: number,
  storeProductId: number | null,
  hash: string,
  instance = getDb(),
): void {
  instance
    .prepare(
      `INSERT INTO product_map (erp_sku_id, store_product_id, last_hash, synced_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(erp_sku_id) DO UPDATE SET
         store_product_id = excluded.store_product_id,
         last_hash        = excluded.last_hash,
         synced_at        = excluded.synced_at`,
    )
    .run(erpSkuId, storeProductId, hash);
}

export function insertSyncLog(type: string, startedAt: string, instance = getDb()): number {
  const result = instance
    .prepare(
      `INSERT INTO sync_log (type, status, total, created, updated, skipped, errors, started_at)
       VALUES (?, 'running', 0, 0, 0, 0, 0, ?)`,
    )
    .run(type, startedAt);
  return Number(result.lastInsertRowid);
}

export function finishSyncLog(
  id: number,
  status: 'success' | 'error',
  counters: SyncCounters,
  message: string | null = null,
  instance = getDb(),
): void {
  instance
    .prepare(
      `UPDATE sync_log
       SET status = ?, total = ?, created = ?, updated = ?, skipped = ?, errors = ?, message = ?, finished_at = datetime('now')
       WHERE id = ?`,
    )
    .run(status, counters.total, counters.created, counters.updated, counters.skipped, counters.errors, message, id);
}

export function getRecentLogs(limit = 20, instance = getDb()): unknown[] {
  return instance.prepare('SELECT * FROM sync_log ORDER BY id DESC LIMIT ?').all(limit);
}
