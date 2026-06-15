import cron, { ScheduledTask } from 'node-cron';
import { getSettings } from '../services/settings.service.js';
import { runPricingCycle } from '../services/pricing.service.js';

let task: ScheduledTask | null = null;

const schedules = {
  HOURLY: '0 * * * *',
  DAILY: '0 9 * * *',
  WEEKLY: '0 9 * * 1',
  MONTHLY: '0 9 1 * *',
};

export async function startScheduler() {
  if (task) task.stop();
  const settings = await getSettings();
  if (!settings.automationEnabled) {
    console.log('Automation disabled by merchant settings.');
    return;
  }

  const expression = schedules[settings.reviewFrequency];
  task = cron.schedule(expression, async () => {
    try {
      console.log(`[scheduler] Running ${settings.reviewFrequency} pricing cycle`);
      await runPricingCycle();
    } catch (error) {
      console.error('[scheduler] Pricing cycle failed:', error);
    }
  });
  console.log(`[scheduler] Active: ${settings.reviewFrequency} (${expression})`);
}

export async function restartScheduler() {
  await startScheduler();
}
