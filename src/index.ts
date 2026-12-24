import express from 'express';
import { config } from './config';
import { getAllProductMaps, getRecentLogs } from './db/database';
import { getJobStatus, startScheduler } from './jobs/scheduler';
import { MockErpProvider } from './providers/mock-erp.provider';
import { MockStoreProvider } from './providers/mock-store.provider';
import { syncProducts } from './sync/products.sync';
import { syncStock } from './sync/stock.sync';
import { logger } from './utils/logger';

const erp = new MockErpProvider();
const store = new MockStoreProvider();

const app = express();
app.use(express.json());

app.get('/status', (_req, res) => {
  res.json({
    status: 'ok',
    mode: config.syncMode,
    jobs: getJobStatus(),
    uptime: Math.floor(process.uptime()),
  });
});

app.get('/logs', (req, res) => {
  const limit = Number(req.query.limit || 20);
  res.json(getRecentLogs(limit));
});

app.get('/products', async (_req, res) => {
  res.json({ mapped: getAllProductMaps(), storeProducts: await store.listProducts() });
});

app.post('/sync/products', async (_req, res) => {
  const counters = await syncProducts(erp, store);
  res.json({ ok: true, counters });
});

app.post('/sync/stock', async (_req, res) => {
  const counters = await syncStock(erp, store);
  res.json({ ok: true, counters });
});

if (require.main === module) {
  app.listen(config.port, async () => {
    logger.info(`ERP -> E-commerce Sync rodando em http://localhost:${config.port} (mode=${config.syncMode})`);
    await syncProducts(erp, store);
    startScheduler(erp, store);
  });
}

export default app;
