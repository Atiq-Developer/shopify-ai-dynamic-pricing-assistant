import { Router } from 'express';
import { z } from 'zod';
import { getDashboardData, runPricingCycle } from '../services/pricing.service.js';
import { fetchShopifyProducts } from '../services/shopify.service.js';
import { getSettings, updateSettings } from '../services/settings.service.js';
import { restartScheduler } from '../jobs/scheduler.js';

export const apiRouter = Router();

const reviewFrequencySchema = z.enum(['HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY']);

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, app: 'Shopify AI Dynamic Pricing Assistant' });
});

apiRouter.get('/dashboard', async (_req, res, next) => {
  try {
    res.json(await getDashboardData());
  } catch (error) {
    next(error);
  }
});

apiRouter.get('/products', async (_req, res, next) => {
  try {
    res.json({ products: await fetchShopifyProducts() });
  } catch (error) {
    next(error);
  }
});

apiRouter.get('/settings', async (_req, res, next) => {
  try {
    res.json(await getSettings());
  } catch (error) {
    next(error);
  }
});

const settingsSchema = z.object({
  inventoryThreshold: z.coerce.number().int().min(0),
  maximumAllowedPrice: z.coerce.number().positive(),
  reviewFrequency: reviewFrequencySchema,
  aiBehaviorPrompt: z.string().max(1000).default(''),
  automationEnabled: z.boolean().default(true),
});

apiRouter.put('/settings', async (req, res, next) => {
  try {
    const input = settingsSchema.parse(req.body);
    const settings = await updateSettings(input);
    await restartScheduler();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
});

apiRouter.post('/pricing/run', async (_req, res, next) => {
  try {
    const result = await runPricingCycle();
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});
