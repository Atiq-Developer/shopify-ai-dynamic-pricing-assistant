export type ShopifyProduct = {
  productId: string;
  variantId: string;
  title: string;
  currentPrice: number;
  inventoryQuantity: number;
  productType?: string | null;
  vendor?: string | null;
};

export type AiRecommendation = {
  recommendedPrice: number;
  reason: string;
};

export type PricingResult = {
  productName: string;
  productId: string;
  variantId: string;
  currentInventory: number;
  currentPrice: number;
  recommendedPrice: number;
  aiReason: string;
  status: 'UPDATED' | 'SKIPPED' | 'FAILED';
  validationNotes?: string;
};
