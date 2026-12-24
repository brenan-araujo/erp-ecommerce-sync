import { EcommerceProvider, StoreProductPayload, StoreProductRecord } from '../types/domain';

/**
 * Loja e-commerce simulada em memória (espelha o contrato REST de lojas como WooCommerce).
 */
export class MockStoreProvider implements EcommerceProvider {
  private nextId = 5000;
  private store = new Map<number, StoreProductRecord>();

  async createProduct(payload: StoreProductPayload): Promise<StoreProductRecord> {
    const id = ++this.nextId;
    const record: StoreProductRecord = {
      ...payload,
      id,
      updatedAt: new Date().toISOString(),
    };
    this.store.set(id, record);
    return { ...record };
  }

  async updateProduct(
    storeId: number,
    payload: Partial<StoreProductPayload>,
  ): Promise<StoreProductRecord> {
    const existing = this.store.get(storeId);
    if (!existing) throw new Error(`Produto ${storeId} não encontrado na loja mock.`);
    const updated: StoreProductRecord = {
      ...existing,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    this.store.set(storeId, updated);
    return { ...updated };
  }

  async getProduct(storeId: number): Promise<StoreProductRecord | undefined> {
    const item = this.store.get(storeId);
    return item ? { ...item } : undefined;
  }

  async listProducts(): Promise<StoreProductRecord[]> {
    return Array.from(this.store.values()).map((r) => ({ ...r }));
  }
}
