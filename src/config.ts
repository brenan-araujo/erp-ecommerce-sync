import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3080),
  syncMode: (process.env.SYNC_MODE || 'mock') as 'mock' | 'woocommerce',
  dbPath: process.env.DB_PATH || path.join(process.cwd(), 'data', 'sync.db'),
  logLevel: process.env.LOG_LEVEL || 'info',
  cronProducts: process.env.CRON_PRODUCTS || '*/30 * * * *',
  cronStock: process.env.CRON_STOCK || '*/15 * * * *',
};
