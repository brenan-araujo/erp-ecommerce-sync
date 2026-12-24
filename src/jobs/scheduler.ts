import cron from 'node-cron';
import { config } from '../config';
import { EcommerceProvider, ErpProvider } from '../types/domain';
import { syncProducts } from '../sync/products.sync';
import { syncStock } from '../sync/stock.sync';
import { logger } from '../utils/logger';

const status = { productRunning: false, stockRunning: false };

export function getJobStatus() {
  return { ...status };
}

export function startScheduler(erp: ErpProvider, store: EcommerceProvider): void {
  cron.schedule(config.cronProducts, async () => {
    if (status.productRunning) return;
    status.productRunning = true;
    try {
      await syncProducts(erp, store);
    } catch (err: any) {
      logger.error('Job agendado de produtos falhou', { error: err.message });
    } finally {
      status.productRunning = false;
    }
  });

  cron.schedule(config.cronStock, async () => {
    if (status.stockRunning) return;
    status.stockRunning = true;
    try {
      await syncStock(erp, store);
    } catch (err: any) {
      logger.error('Job agendado de estoque falhou', { error: err.message });
    } finally {
      status.stockRunning = false;
    }
  });

  logger.info('Scheduler iniciado', { products: config.cronProducts, stock: config.cronStock });
}
