import { getSettingsRow, saveSettingsRow, type ReviewFrequency } from '../lib/db.js';

export { type ReviewFrequency };

export async function getSettings() {
  return getSettingsRow();
}

export async function updateSettings(input: {
  inventoryThreshold: number;
  maximumAllowedPrice: number;
  reviewFrequency: ReviewFrequency;
  aiBehaviorPrompt: string;
  automationEnabled: boolean;
}) {
  return saveSettingsRow(input);
}
