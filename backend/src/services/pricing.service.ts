import { createAutomationRun, insertPricingDecision, listAutomationRuns, listPricingDecisions, updateAutomationRun } from '../lib/db.js';
import { fetchShopifyProducts, updateShopifyVariantPrice } from './shopify.service.js';
import { getGeminiRecommendation } from './gemini.service.js';
import { getSettings } from './settings.service.js';
import type { PricingResult, ShopifyProduct } from '../types.js';

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function validateRecommendation(product: ShopifyProduct, recommendedPrice: number, maximumAllowedPrice: number) {
  if (!Number.isFinite(recommendedPrice)) return 'Invalid AI response: price is not a valid number.';
  if (recommendedPrice > maximumAllowedPrice) return 'Rejected: recommended price exceeds maximum allowed price.';
  if (recommendedPrice < product.currentPrice) return 'Rejected: recommended price is lower than current price.';
  return null;
}

export async function runPricingCycle(): Promise<{ results: PricingResult[]; summary: { totalProducts: number; eligibleProducts: number; updatedProducts: number; skippedProducts: number } }> {
  const settings = await getSettings();
  const products = await fetchShopifyProducts();
  const results: PricingResult[] = [];
  let eligibleProducts = 0;
  let updatedProducts = 0;
  let skippedProducts = 0;

  const run = createAutomationRun(products.length);

  try {
    for (const product of products) {
      if (product.inventoryQuantity > settings.inventoryThreshold) {
        skippedProducts += 1;
        results.push({
          productName: product.title,
          productId: product.productId,
          variantId: product.variantId,
          currentInventory: product.inventoryQuantity,
          currentPrice: product.currentPrice,
          recommendedPrice: product.currentPrice,
          aiReason: 'Inventory is above threshold, so no price change was applied.',
          status: 'SKIPPED',
          validationNotes: 'Rule 3: only products below or equal to threshold are processed.',
        });
        continue;
      }

      eligibleProducts += 1;
      const recommendation = await getGeminiRecommendation({
        product,
        inventoryThreshold: settings.inventoryThreshold,
        maximumAllowedPrice: Number(settings.maximumAllowedPrice),
        aiBehaviorPrompt: settings.aiBehaviorPrompt,
      });

      if (!recommendation) {
        skippedProducts += 1;
        results.push({
          productName: product.title,
          productId: product.productId,
          variantId: product.variantId,
          currentInventory: product.inventoryQuantity,
          currentPrice: product.currentPrice,
          recommendedPrice: product.currentPrice,
          aiReason: 'AI response was invalid or unavailable.',
          status: 'SKIPPED',
          validationNotes: 'Rule 4: invalid or malformed AI response ignored safely.',
        });
        continue;
      }

      const safePrice = roundCurrency(recommendation.recommendedPrice);
      const validationNotes = validateRecommendation(product, safePrice, Number(settings.maximumAllowedPrice));

      if (validationNotes) {
        skippedProducts += 1;
        results.push({
          productName: product.title,
          productId: product.productId,
          variantId: product.variantId,
          currentInventory: product.inventoryQuantity,
          currentPrice: product.currentPrice,
          recommendedPrice: safePrice,
          aiReason: recommendation.reason,
          status: 'SKIPPED',
          validationNotes,
        });
        continue;
      }

      await updateShopifyVariantPrice(product.productId, product.variantId, safePrice);
      insertPricingDecision({
        shopifyProductId: product.productId,
        shopifyVariantId: product.variantId,
        productTitle: product.title,
        productType: product.productType || null,
        vendor: product.vendor || null,
        oldPrice: product.currentPrice,
        recommendedPrice: safePrice,
        inventoryLevel: product.inventoryQuantity,
        aiReason: recommendation.reason,
        status: 'UPDATED',
        validationNotes: 'Passed all validation rules and Shopify price was updated.',
      });

      updatedProducts += 1;
      results.push({
        productName: product.title,
        productId: product.productId,
        variantId: product.variantId,
        currentInventory: product.inventoryQuantity,
        currentPrice: product.currentPrice,
        recommendedPrice: safePrice,
        aiReason: recommendation.reason,
        status: 'UPDATED',
        validationNotes: 'Price updated automatically in Shopify and saved in database.',
      });
    }

    updateAutomationRun(run.id, { status: 'SUCCESS', eligibleProducts, updatedProducts, skippedProducts });

    return { results, summary: { totalProducts: products.length, eligibleProducts, updatedProducts, skippedProducts } };
  } catch (error) {
    updateAutomationRun(run.id, {
      status: 'FAILED',
      eligibleProducts,
      updatedProducts,
      skippedProducts,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

export async function getDashboardData() {
  const settings = await getSettings();
  const history = listPricingDecisions(50);
  const runs = listAutomationRuns(10);

  const updatedLastCycle = runs[0]?.updatedProducts ?? 0;
  const avgPriceChange = history.length
    ? history.reduce((sum, record) => sum + (Number(record.recommendedPrice) - Number(record.oldPrice)), 0) / history.length
    : 0;

  return {
    settings: {
      ...settings,
      maximumAllowedPrice: Number(settings.maximumAllowedPrice),
    },
    summary: {
      totalRuns: runs.length,
      updatedLastCycle,
      totalPriceUpdates: history.length,
      averagePriceIncrease: roundCurrency(avgPriceChange),
    },
    priceHistory: history.map((item) => ({
      id: item.id,
      productId: item.shopifyProductId,
      variantId: item.shopifyVariantId,
      productName: item.productTitle,
      oldPrice: Number(item.oldPrice),
      newPrice: Number(item.recommendedPrice),
      inventoryLevel: item.inventoryLevel,
      aiReason: item.aiReason,
      status: item.status,
      timestamp: item.createdAt,
    })),
    automationRuns: runs,
  };
}
