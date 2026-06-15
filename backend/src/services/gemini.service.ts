import axios from 'axios';
import { env } from '../lib/env.js';
import type { AiRecommendation, ShopifyProduct } from '../types.js';

export async function getGeminiRecommendation(params: {
  product: ShopifyProduct;
  inventoryThreshold: number;
  maximumAllowedPrice: number;
  aiBehaviorPrompt?: string | null;
}): Promise<AiRecommendation | null> {
  const { product, inventoryThreshold, maximumAllowedPrice, aiBehaviorPrompt } = params;

  const prompt = `
You are an ecommerce pricing analyst for a Shopify merchant.
Return valid JSON only in this exact format:
{"recommendedPrice": 120.50, "reason": "Short explanation"}

Business data:
- Current price: ${product.currentPrice}
- Inventory quantity: ${product.inventoryQuantity}
- Inventory threshold: ${inventoryThreshold}
- Maximum allowed price: ${maximumAllowedPrice}
- Product title: ${product.title}
- Product type: ${product.productType || 'Unknown'}
- Vendor: ${product.vendor || 'Unknown'}
- Merchant behavior instruction: ${aiBehaviorPrompt || 'No custom instruction'}

Strict rules:
1. recommendedPrice must be >= current price.
2. recommendedPrice must be <= maximum allowed price.
3. If inventory is far below threshold, price can increase more.
4. Do not recommend random extreme increases.
5. Return JSON only. No markdown. No commentary.
`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`;
    const response = await axios.post(url, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { response_mime_type: 'application/json' },
    }, { timeout: 30000 });

    const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text || typeof text !== 'string') return null;

    const parsed = JSON.parse(text) as AiRecommendation;
    if (typeof parsed.recommendedPrice !== 'number' || typeof parsed.reason !== 'string') return null;
    return parsed;
  } catch (error) {
    console.error('Gemini recommendation failed:', error);
    return null;
  }
}
