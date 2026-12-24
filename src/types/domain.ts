export interface ErpProduct {
  id: number;
  sku: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  unit: string;
  weightKg: number;
  isActive: boolean;
  isVisible: boolean;
}

export interface ErpPrice {
  productId: number;
  sellingPrice: number;
  offerPrice?: number | null;
  offerStartDate?: string | null;
  offerEndDate?: string | null;
}

export interface ErpStock {
  productId: number;
  quantity: number;
  unlimitedQuantity: boolean;
}

export interface StoreProductPayload {
  sku: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  status: 'publish' | 'draft';
  manage_stock: boolean;
  stock_quantity: number;
  stock_status: 'instock' | 'outofstock';
  regular_price: string;
  sale_price: string;
  weight: string;
  meta_data: Array<{ key: string; value: string }>;
}

export interface StoreProductRecord extends StoreProductPayload {
  id: number;
  updatedAt: string;
}

export interface ErpProvider {
  getAllProducts(): Promise<ErpProduct[]>;
  getAllPrices(): Promise<Map<number, ErpPrice>>;
  getAllStock(): Promise<Map<number, ErpStock>>;
}

export interface EcommerceProvider {
  createProduct(payload: StoreProductPayload): Promise<StoreProductRecord>;
  updateProduct(storeId: number, payload: Partial<StoreProductPayload>): Promise<StoreProductRecord>;
  getProduct(storeId: number): Promise<StoreProductRecord | undefined>;
  listProducts(): Promise<StoreProductRecord[]>;
}
