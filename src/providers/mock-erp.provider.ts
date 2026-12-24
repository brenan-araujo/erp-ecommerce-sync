import { ErpPrice, ErpProduct, ErpProvider, ErpStock } from '../types/domain';

/**
 * Provedor ERP simulado com 12 SKUs B2B fictícios (panificação, embalagens e higiene).
 * Inclui métodos de mutação para demonstrar o Delta Sync via hash MD5.
 */
export class MockErpProvider implements ErpProvider {
  private products: ErpProduct[];
  private prices: Map<number, ErpPrice>;
  private stocks: Map<number, ErpStock>;

  constructor() {
    this.products = [
      { id: 1001, sku: '7891000001001', name: 'Farinha Especial Panificação 25kg', description: 'Farinha tipo 1 de alto rendimento para fermentação longa.', category: 'Panificação', brand: 'Moinho Sol', unit: 'SC', weightKg: 25, isActive: true, isVisible: true },
      { id: 1002, sku: '7891000001002', name: 'Fermento Biológico Seco 500g', description: 'Fermento instantâneo para massas doces e salgadas.', category: 'Panificação', brand: 'VitalMix', unit: 'PC', weightKg: 0.5, isActive: true, isVisible: true },
      { id: 1003, sku: '7891000001003', name: 'Pré-mistura Pão Francês 10kg', description: 'Padronização de crocância e miolo uniforme.', category: 'Panificação', brand: 'Moinho Sol', unit: 'SC', weightKg: 10, isActive: true, isVisible: true },
      { id: 1004, sku: '7891000001004', name: 'Cobertura Chocolate Meio Amargo 2,1kg', description: 'Ideal para confeitaria e banho de doces.', category: 'Confeitaria', brand: 'CacauNobre', unit: 'UN', weightKg: 2.1, isActive: true, isVisible: true },
      { id: 1005, sku: '7891000001005', name: 'Embalagem Torta Média c/ Tampa (cx/100)', description: 'Alta transparência e travamento seguro para delivery.', category: 'Embalagens', brand: 'PackPro', unit: 'CX', weightKg: 4.8, isActive: true, isVisible: true },
      { id: 1006, sku: '7891000001006', name: 'Marmita Térmica Divisória 800ml (cx/100)', description: 'Conservação térmica para operações de food service.', category: 'Embalagens', brand: 'EcoBox', unit: 'CX', weightKg: 3.4, isActive: true, isVisible: true },
      { id: 1007, sku: '7891000001007', name: 'Filme PVC Esticável 28cm x 300m', description: 'Resistência e vedação para preparo profissional.', category: 'Embalagens', brand: 'PackPro', unit: 'RL', weightKg: 1.2, isActive: true, isVisible: true },
      { id: 1008, sku: '7891000001008', name: 'Sacola Kraft Delivery G (pct/250)', description: 'Papel reforçado sustentável com alça torcida.', category: 'Embalagens', brand: 'EcoBox', unit: 'PC', weightKg: 5.5, isActive: true, isVisible: true },
      { id: 1009, sku: '7891000001009', name: 'Papel Toalha Interfolhado Folha Dupla (fd/2000)', description: 'Alta absorção e menor consumo por uso.', category: 'Higiene', brand: 'PureCare', unit: 'FD', weightKg: 4.2, isActive: true, isVisible: true },
      { id: 1010, sku: '7891000001010', name: 'Sabonete Espuma Neutro 800ml (cx/6)', description: 'Refil econômico para dispensers corporativos.', category: 'Higiene', brand: 'PureCare', unit: 'CX', weightKg: 5.1, isActive: true, isVisible: true },
      { id: 1011, sku: '7891000001011', name: 'Detergente Concentrado Cozinha 5L', description: 'Rende até 50L de solução desengordurante.', category: 'Higiene', brand: 'CleanMax', unit: 'GL', weightKg: 5.3, isActive: true, isVisible: true },
      { id: 1012, sku: '7891000001012', name: 'Guardanapo Folha Simples (cx/4000)', description: 'Embalagem econômica para restaurantes de alto giro.', category: 'Embalagens', brand: 'PureCare', unit: 'CX', weightKg: 3.1, isActive: false, isVisible: true },
    ];

    const today = new Date();
    const yesterday = new Date(today.getTime() - 86_400_000).toISOString().slice(0, 10);
    const nextWeek = new Date(today.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
    const lastWeek = new Date(today.getTime() - 7 * 86_400_000).toISOString().slice(0, 10);

    this.prices = new Map<number, ErpPrice>([
      [1001, { productId: 1001, sellingPrice: 129.9, offerPrice: 114.9, offerStartDate: yesterday, offerEndDate: nextWeek }],
      [1002, { productId: 1002, sellingPrice: 24.5 }],
      [1003, { productId: 1003, sellingPrice: 78.0, offerPrice: 69.9, offerStartDate: lastWeek, offerEndDate: yesterday }],
      [1004, { productId: 1004, sellingPrice: 89.9 }],
      [1005, { productId: 1005, sellingPrice: 164.0 }],
      [1006, { productId: 1006, sellingPrice: 142.5 }],
      [1007, { productId: 1007, sellingPrice: 41.9 }],
      [1008, { productId: 1008, sellingPrice: 118.0 }],
      [1009, { productId: 1009, sellingPrice: 95.0 }],
      [1010, { productId: 1010, sellingPrice: 152.0 }],
      [1011, { productId: 1011, sellingPrice: 64.9 }],
      [1012, { productId: 1012, sellingPrice: 73.0 }],
    ]);

    this.stocks = new Map<number, ErpStock>([
      [1001, { productId: 1001, quantity: 180, unlimitedQuantity: false }],
      [1002, { productId: 1002, quantity: 420, unlimitedQuantity: false }],
      [1003, { productId: 1003, quantity: 95, unlimitedQuantity: false }],
      [1004, { productId: 1004, quantity: 62, unlimitedQuantity: false }],
      [1005, { productId: 1005, quantity: 0, unlimitedQuantity: false }],
      [1006, { productId: 1006, quantity: 150, unlimitedQuantity: false }],
      [1007, { productId: 1007, quantity: 84, unlimitedQuantity: false }],
      [1008, { productId: 1008, quantity: 210, unlimitedQuantity: false }],
      [1009, { productId: 1009, quantity: 12, unlimitedQuantity: true }],
      [1010, { productId: 1010, quantity: 48, unlimitedQuantity: false }],
      [1011, { productId: 1011, quantity: 73, unlimitedQuantity: false }],
      [1012, { productId: 1012, quantity: 15, unlimitedQuantity: false }],
    ]);
  }

  async getAllProducts(): Promise<ErpProduct[]> {
    return this.products.map((p) => ({ ...p }));
  }

  async getAllPrices(): Promise<Map<number, ErpPrice>> {
    return new Map(Array.from(this.prices.entries()).map(([k, v]) => [k, { ...v }]));
  }

  async getAllStock(): Promise<Map<number, ErpStock>> {
    return new Map(Array.from(this.stocks.entries()).map(([k, v]) => [k, { ...v }]));
  }

  simulatePriceChange(productId: number, newPrice: number): void {
    const current = this.prices.get(productId);
    if (current) this.prices.set(productId, { ...current, sellingPrice: newPrice });
  }

  simulateStockChange(productId: number, newQuantity: number): void {
    const current = this.stocks.get(productId);
    if (current) this.stocks.set(productId, { ...current, quantity: newQuantity });
  }
}
