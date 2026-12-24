import { DatabaseSync } from 'node:sqlite';
import { EcommerceProvider, ErpProvider } from '../types/domain';
import { finishSyncLog, getAllProductMaps, getDb, insertSyncLog, SyncCounters } from '../db/database';
import { resolveSalePrice } from './products.sync';
import { logger } from '../utils/logger';

export async function syncStock(
  erp: ErpProvider,
  store: EcommerceProvider,
  db: DatabaseSync = getDb(),
  now = new Date(),
): Promise<SyncCounters> {
  const startedAt = now.toISOString();
  const logId = insertSyncLog('stock', startedAt, db);
  const counters: SyncCounters = { total: 0, created: 0, updated: 0, skipped: 0, errors: 0 };

  try {
    const [stockMap, priceMap] = await Promise.all([erp.getAllStock(), erp.getAllPrices()]);
    const synced = getAllProductMaps(db).filter((m) => m.store_product_id !== null);
    counters.total = synced.length;

    for (const map of synced) {
      try {
        const stock = stockMap.get(map.erp_sku_id);
        const price = priceMap.get(map.erp_sku_id);
        if (!stock && !price) {
          counters.skipped++;
          continue;
        }
        const unlimited = stock?.unlimitedQuantity ?? false;
        const qty = unlimited ? 9999 : Math.floor(Math.max(0, stock?.quantity ?? 0));

        await store.updateProduct(map.store_product_id!, {
          manage_stock: !unlimited,
          stock_quantity: qty,
          stock_status: qty > 0 ? 'instock' : 'outofstock',
          ...(price
            ? {
                regular_price: price.sellingPrice.toFixed(2),
                sale_price: resolveSalePrice(price, now),
              }
            : {}),
        });
        counters.updated++;
      } catch (err: any) {
        counters.errors++;
        logger.error('Erro no sync rápido de estoque', { skuId: map.erp_sku_id, error: err.message });
      }
    }

    finishSyncLog(logId, 'success', counters, null, db);
    logger.info('Sync rápido de estoque finalizado', counters);
    return counters;
  } catch (err: any) {
    finishSyncLog(logId, 'error', counters, err.message, db);
    throw err;
  }
}
