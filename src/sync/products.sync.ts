import { DatabaseSync } from 'node:sqlite';
import {
  EcommerceProvider,
  ErpPrice,
  ErpProduct,
  ErpProvider,
  ErpStock,
  StoreProductPayload,
} from '../types/domain';
import {
  finishSyncLog,
  getDb,
  getProductMap,
  insertSyncLog,
  SyncCounters,
  upsertProductMap,
} from '../db/database';
import { hashObject } from '../utils/hash';
import { logger } from '../utils/logger';

export function resolveSalePrice(price: ErpPrice | undefined, now = new Date()): string {
  if (!price?.offerPrice) return '';
  const start = price.offerStartDate ? new Date(`${price.offerStartDate}T00:00:00Z`) : null;
  const end = price.offerEndDate ? new Date(`${price.offerEndDate}T23:59:59Z`) : null;
  const active = (!start || now >= start) && (!end || now <= end);
  return active ? price.offerPrice.toFixed(2) : '';
}

export function buildStorePayload(
  product: ErpProduct,
  price: ErpPrice | undefined,
  stock: ErpStock | undefined,
  now = new Date(),
): StoreProductPayload {
  const unlimited = stock?.unlimitedQuantity ?? false;
  const qty = unlimited ? 9999 : Math.floor(Math.max(0, stock?.quantity ?? 0));
  const regularPrice = price?.sellingPrice ?? 0;

  return {
    sku: product.sku,
    name: product.name,
    description: product.description,
    category: product.category,
    brand: product.brand,
    status: product.isActive && product.isVisible ? 'publish' : 'draft',
    manage_stock: !unlimited,
    stock_quantity: qty,
    stock_status: qty > 0 ? 'instock' : 'outofstock',
    regular_price: regularPrice.toFixed(2),
    sale_price: resolveSalePrice(price, now),
    weight: product.weightKg.toFixed(2),
    meta_data: [
      { key: '_erp_sku_id', value: String(product.id) },
      { key: '_erp_unit', value: product.unit },
    ],
  };
}

export async function syncProducts(
  erp: ErpProvider,
  store: EcommerceProvider,
  db: DatabaseSync = getDb(),
  now = new Date(),
): Promise<SyncCounters> {
  const startedAt = now.toISOString();
  const logId = insertSyncLog('products', startedAt, db);
  const counters: SyncCounters = { total: 0, created: 0, updated: 0, skipped: 0, errors: 0 };

  try {
    const [products, priceMap, stockMap] = await Promise.all([
      erp.getAllProducts(),
      erp.getAllPrices(),
      erp.getAllStock(),
    ]);
    counters.total = products.length;

    for (const product of products) {
      try {
        const payload = buildStorePayload(product, priceMap.get(product.id), stockMap.get(product.id), now);
        const hash = hashObject(payload);
        const existing = getProductMap(product.id, db);

        if (existing?.store_product_id && existing.last_hash === hash) {
          counters.skipped++;
          continue;
        }

        if (existing?.store_product_id) {
          await store.updateProduct(existing.store_product_id, payload);
          upsertProductMap(product.id, existing.store_product_id, hash, db);
          counters.updated++;
        } else {
          const created = await store.createProduct(payload);
          upsertProductMap(product.id, created.id, hash, db);
          counters.created++;
        }
      } catch (err: any) {
        counters.errors++;
        logger.error('Erro ao sincronizar SKU', { skuId: product.id, error: err.message });
      }
    }

    finishSyncLog(logId, 'success', counters, null, db);
    logger.info('Sync de produtos finalizado', counters);
    return counters;
  } catch (err: any) {
    finishSyncLog(logId, 'error', counters, err.message, db);
    throw err;
  }
}
