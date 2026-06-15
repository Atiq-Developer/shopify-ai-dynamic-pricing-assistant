import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const rawUrl = process.env.DATABASE_URL || 'file:./dev.sqlite';
const dbPath = rawUrl.startsWith('file:') ? rawUrl.replace('file:', '') : rawUrl;
const absolutePath = resolve(process.cwd(), dbPath);

if (!existsSync(dirname(absolutePath))) mkdirSync(dirname(absolutePath), { recursive: true });

export const db = new DatabaseSync(absolutePath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export type ReviewFrequency = 'HOURLY' | 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type Settings = {
  id: number;
  inventoryThreshold: number;
  maximumAllowedPrice: number;
  reviewFrequency: ReviewFrequency;
  aiBehaviorPrompt: string;
  automationEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PricingDecisionRecord = {
  id: number;
  shopifyProductId: string;
  shopifyVariantId: string;
  productTitle: string;
  productType: string | null;
  vendor: string | null;
  oldPrice: number;
  recommendedPrice: number;
  inventoryLevel: number;
  aiReason: string;
  status: string;
  validationNotes: string | null;
  createdAt: string;
};

export type AutomationRunRecord = {
  id: number;
  status: string;
  totalProducts: number;
  eligibleProducts: number;
  updatedProducts: number;
  skippedProducts: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

function now() {
  return new Date().toISOString();
}

function boolToInt(value: boolean) {
  return value ? 1 : 0;
}

function rowToSettings(row: any): Settings {
  return {
    id: row.id,
    inventoryThreshold: row.inventoryThreshold,
    maximumAllowedPrice: Number(row.maximumAllowedPrice),
    reviewFrequency: row.reviewFrequency,
    aiBehaviorPrompt: row.aiBehaviorPrompt || '',
    automationEnabled: Boolean(row.automationEnabled),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      inventoryThreshold INTEGER NOT NULL DEFAULT 50,
      maximumAllowedPrice REAL NOT NULL DEFAULT 150,
      reviewFrequency TEXT NOT NULL DEFAULT 'DAILY',
      aiBehaviorPrompt TEXT NOT NULL DEFAULT '',
      automationEnabled INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pricing_decisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shopifyProductId TEXT NOT NULL,
      shopifyVariantId TEXT NOT NULL,
      productTitle TEXT NOT NULL,
      productType TEXT,
      vendor TEXT,
      oldPrice REAL NOT NULL,
      recommendedPrice REAL NOT NULL,
      inventoryLevel INTEGER NOT NULL,
      aiReason TEXT NOT NULL,
      status TEXT NOT NULL,
      validationNotes TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS automation_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL,
      totalProducts INTEGER NOT NULL DEFAULT 0,
      eligibleProducts INTEGER NOT NULL DEFAULT 0,
      updatedProducts INTEGER NOT NULL DEFAULT 0,
      skippedProducts INTEGER NOT NULL DEFAULT 0,
      errorMessage TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  const existing = db.prepare('SELECT id FROM settings WHERE id = 1').get();
  if (!existing) {
    const t = now();
    db.prepare(`
      INSERT INTO settings (id, inventoryThreshold, maximumAllowedPrice, reviewFrequency, aiBehaviorPrompt, automationEnabled, createdAt, updatedAt)
      VALUES (1, 50, 150, 'DAILY', 'Use moderate price increases. Be more careful for budget products and slightly more aggressive for premium products.', 1, ?, ?)
    `).run(t, t);
  }
}

initDb();

export function getSettingsRow(): Settings {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  if (!row) {
    initDb();
    return rowToSettings(db.prepare('SELECT * FROM settings WHERE id = 1').get());
  }
  return rowToSettings(row);
}

export function saveSettingsRow(input: {
  inventoryThreshold: number;
  maximumAllowedPrice: number;
  reviewFrequency: ReviewFrequency;
  aiBehaviorPrompt: string;
  automationEnabled: boolean;
}): Settings {
  db.prepare(`
    UPDATE settings
    SET inventoryThreshold = ?, maximumAllowedPrice = ?, reviewFrequency = ?, aiBehaviorPrompt = ?, automationEnabled = ?, updatedAt = ?
    WHERE id = 1
  `).run(input.inventoryThreshold, input.maximumAllowedPrice, input.reviewFrequency, input.aiBehaviorPrompt, boolToInt(input.automationEnabled), now());
  return getSettingsRow();
}

export function createAutomationRun(totalProducts: number): AutomationRunRecord {
  const t = now();
  const result = db.prepare(`
    INSERT INTO automation_runs (status, totalProducts, eligibleProducts, updatedProducts, skippedProducts, errorMessage, createdAt, updatedAt)
    VALUES ('RUNNING', ?, 0, 0, 0, NULL, ?, ?)
  `).run(totalProducts, t, t);
  return db.prepare('SELECT * FROM automation_runs WHERE id = ?').get(result.lastInsertRowid) as AutomationRunRecord;
}

export function updateAutomationRun(id: number, input: Partial<Omit<AutomationRunRecord, 'id' | 'createdAt' | 'updatedAt'>>) {
  const current = db.prepare('SELECT * FROM automation_runs WHERE id = ?').get(id) as AutomationRunRecord;
  if (!current) return;
  db.prepare(`
    UPDATE automation_runs
    SET status = ?, totalProducts = ?, eligibleProducts = ?, updatedProducts = ?, skippedProducts = ?, errorMessage = ?, updatedAt = ?
    WHERE id = ?
  `).run(
    input.status ?? current.status,
    input.totalProducts ?? current.totalProducts,
    input.eligibleProducts ?? current.eligibleProducts,
    input.updatedProducts ?? current.updatedProducts,
    input.skippedProducts ?? current.skippedProducts,
    input.errorMessage ?? current.errorMessage,
    now(),
    id,
  );
}

export function insertPricingDecision(input: Omit<PricingDecisionRecord, 'id' | 'createdAt'>) {
  db.prepare(`
    INSERT INTO pricing_decisions
    (shopifyProductId, shopifyVariantId, productTitle, productType, vendor, oldPrice, recommendedPrice, inventoryLevel, aiReason, status, validationNotes, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.shopifyProductId,
    input.shopifyVariantId,
    input.productTitle,
    input.productType,
    input.vendor,
    input.oldPrice,
    input.recommendedPrice,
    input.inventoryLevel,
    input.aiReason,
    input.status,
    input.validationNotes,
    now(),
  );
}

export function listPricingDecisions(limit = 50): PricingDecisionRecord[] {
  return db.prepare('SELECT * FROM pricing_decisions ORDER BY datetime(createdAt) DESC LIMIT ?').all(limit) as PricingDecisionRecord[];
}

export function listAutomationRuns(limit = 10): AutomationRunRecord[] {
  return db.prepare('SELECT * FROM automation_runs ORDER BY datetime(createdAt) DESC LIMIT ?').all(limit) as AutomationRunRecord[];
}
