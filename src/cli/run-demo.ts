import { getDb, resetDb } from '../db/database';
import { MockErpProvider } from '../providers/mock-erp.provider';
import { MockStoreProvider } from '../providers/mock-store.provider';
import { syncProducts } from '../sync/products.sync';
import { syncStock } from '../sync/stock.sync';

async function main() {
  const db = getDb(':memory:');
  const erp = new MockErpProvider();
  const store = new MockStoreProvider();

  console.log('\n=== Rodada 1: Carga inicial (todos os 12 SKUs devem ser criados) ===');
  const r1 = await syncProducts(erp, store, db);
  console.log(r1);

  console.log('\n=== Rodada 2: Reexecução sem mudanças (Delta MD5 deve pular todos) ===');
  const r2 = await syncProducts(erp, store, db);
  console.log(r2);

  console.log('\n=== Simulando alteração de preço (SKU 1002) e estoque (SKU 1005) ===');
  erp.simulatePriceChange(1002, 27.9);
  erp.simulateStockChange(1005, 65);

  console.log('\n=== Rodada 3: Delta Sync (deve atualizar apenas os 2 alterados) ===');
  const r3 = await syncProducts(erp, store, db);
  console.log(r3);

  console.log('\n=== Rodada 4: Sync rápido de estoque e preço ===');
  const r4 = await syncStock(erp, store, db);
  console.log(r4);

  const products = await store.listProducts();
  const activePromo = products.find((p) => p.sku === '7891000001001');
  const expiredPromo = products.find((p) => p.sku === '7891000001003');
  console.log(`\nConferência de vigência promocional:`);
  console.log(`  SKU 1001 (vigente):  regular=${activePromo?.regular_price} sale=${activePromo?.sale_price}`);
  console.log(`  SKU 1003 (expirada): regular=${expiredPromo?.regular_price} sale="${expiredPromo?.sale_price}"`);

  resetDb(db);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
