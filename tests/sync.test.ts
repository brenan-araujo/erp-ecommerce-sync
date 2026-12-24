import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDb, resetDb } from '../src/db/database';
import { MockErpProvider } from '../src/providers/mock-erp.provider';
import { MockStoreProvider } from '../src/providers/mock-store.provider';
import { resolveSalePrice, syncProducts } from '../src/sync/products.sync';
import { syncStock } from '../src/sync/stock.sync';
import { hashObject } from '../src/utils/hash';

describe('ERP -> E-commerce Delta Sync', () => {
  it('gera o mesmo hash MD5 independente da ordem das chaves', () => {
    const h1 = hashObject({ b: 2, a: 1, nested: { y: true, x: 'ok' } });
    const h2 = hashObject({ nested: { x: 'ok', y: true }, a: 1, b: 2 });
    assert.equal(h1, h2);
  });

  it('cria na primeira execução, pula inalterados e atualiza apenas o delta', async () => {
    const db = getDb(':memory:');
    const erp = new MockErpProvider();
    const store = new MockStoreProvider();

    const first = await syncProducts(erp, store, db);
    assert.equal(first.created, 12);
    assert.equal(first.updated, 0);
    assert.equal(first.skipped, 0);

    const second = await syncProducts(erp, store, db);
    assert.equal(second.created, 0);
    assert.equal(second.updated, 0);
    assert.equal(second.skipped, 12);

    erp.simulatePriceChange(1002, 29.9);
    erp.simulateStockChange(1005, 50);

    const third = await syncProducts(erp, store, db);
    assert.equal(third.created, 0);
    assert.equal(third.updated, 2);
    assert.equal(third.skipped, 10);

    const stockRun = await syncStock(erp, store, db);
    assert.equal(stockRun.updated, 12);
    resetDb(db);
  });

  it('respeita janela de vigência de preço promocional', () => {
    const ref = new Date('2026-06-15T12:00:00Z');
    assert.equal(
      resolveSalePrice(
        { productId: 1, sellingPrice: 100, offerPrice: 80, offerStartDate: '2026-06-01', offerEndDate: '2026-06-30' },
        ref,
      ),
      '80.00',
    );

    assert.equal(
      resolveSalePrice(
        { productId: 1, sellingPrice: 100, offerPrice: 80, offerStartDate: '2026-05-01', offerEndDate: '2026-05-31' },
        ref,
      ),
      '',
    );
  });
});
