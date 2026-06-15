# Shopify AI Dynamic Pricing Assistant – Submission Notes

## Project Overview

This project implements an AI-powered Shopify Dynamic Pricing Assistant that automatically analyzes product inventory levels and generates intelligent pricing recommendations using Google Gemini AI.

The system is designed to help merchants optimize product pricing when inventory levels decrease while ensuring all pricing decisions remain within merchant-defined business rules.

---

# Implemented Features

## 1. Shopify Product Integration

The application integrates with the Shopify Admin API to:

- Fetch products from Shopify stores
- Retrieve product information including:
  - Product ID
  - Product Title
  - Current Price
  - Inventory Quantity
  - Product Type
  - Vendor

- Update product prices automatically based on AI recommendations

---

## 2. Settings Management

The application includes a settings page allowing merchants to configure pricing behavior.

### Inventory Threshold

Defines when dynamic pricing logic should be triggered.

Example:

- Threshold = 50
- Inventory > 50 → No pricing changes
- Inventory ≤ 50 → AI pricing evaluation starts

### Maximum Allowed Price

Defines the highest price that can be assigned to a product.

Example:

- Current Price = $100
- Maximum Price = $150

The system ensures generated prices never exceed the configured maximum.

### Review Frequency

Supported scheduling options:

- Hourly
- Daily
- Weekly
- Monthly

The automated pricing engine runs according to the selected schedule.

### AI Behavior Prompt

Merchants can optionally customize AI behavior.

Example:

"Be aggressive for premium products and conservative for low-cost items."

This prompt is included in requests sent to Gemini AI.

---

## 3. Gemini AI Integration

The application uses Google Gemini AI to generate pricing recommendations.

Gemini receives:

- Product information
- Inventory quantity
- Current price
- Merchant configuration
- Optional AI instructions

Gemini returns:

- Recommended Price
- Pricing Reason

---

## 4. Validation Rules

The application strictly enforces the required business rules.

### Rule 1

Recommended price must not exceed the configured maximum price.

### Rule 2

Recommended price must never be lower than the current product price.

### Rule 3

Only products at or below the inventory threshold are processed.

### Rule 4

Malformed or invalid AI responses are ignored safely.

---

## 5. Dashboard

The application includes a monitoring dashboard displaying:

- Product Name
- Inventory Quantity
- Current Price
- Recommended Price
- AI Reason

The dashboard is read-only and intended for monitoring pricing decisions.

---

## 6. Automatic Shopify Price Updates

After successful validation:

- Recommended prices are automatically applied to Shopify products
- Updated prices are synchronized through Shopify Admin API

---

## 7. Price History Tracking

The application stores all pricing changes.

Tracked fields include:

- Product ID
- Old Price
- New Price
- Inventory Level
- Timestamp
- AI Reason

Historical records are displayed within the dashboard.

---

# Technology Stack

## Frontend

- React
- TypeScript
- Vite
- Tailwind CSS

## Backend

- Node.js
- Express.js
- TypeScript

## Database

- SQLite

## AI

- Google Gemini API

## Shopify

- Shopify Admin GraphQL API

---

# Environment Variables

Create a .env file and configure:

SHOPIFY_SHOP_DOMAIN=

SHOPIFY_ACCESS_TOKEN=

SHOPIFY_API_KEY=

SHOPIFY_API_SECRET=

GEMINI_API_KEY=

GEMINI_MODEL=

DATABASE_PATH=

PORT=

FRONTEND_URL=

---

# Installation

## Root

npm install

npm run install:all

## Backend

cd backend

npm run db:init

## Start Application

npm run dev

---

# Project Status

Implemented:

- Shopify Integration
- Gemini AI Integration
- Settings Driven Pricing Rules
- Automated Pricing Engine
- Dashboard
- Price History Tracking
- Automatic Price Updates
- Validation Layer
- SQLite Database Support

---

# Notes For Reviewer

This project was developed as a complete implementation of the Shopify AI Dynamic Pricing Assistant assignment.

To connect a live Shopify store:

1. Create a Shopify custom application.
2. Enable Admin API scopes:
   - read_products
   - write_products
   - read_inventory
   - read_locations

3. Generate a valid Shopify Admin API Access Token.
4. Add Gemini API credentials.
5. Configure environment variables.
6. Run the application.

Once valid credentials are provided, the application can fetch products, generate AI pricing recommendations, update Shopify prices automatically, and maintain pricing history records.

---

# Assignment Requirements Coverage

| Requirement               | Status    |
| ------------------------- | --------- |
| Shopify Product Fetching  | Completed |
| Shopify Price Updates     | Completed |
| Gemini AI Integration     | Completed |
| Inventory Threshold Rules | Completed |
| Maximum Price Validation  | Completed |
| AI Behavior Prompt        | Completed |
| Scheduled Automation      | Completed |
| Dashboard                 | Completed |
| Price History Tracking    | Completed |
| Automatic Updates         | Completed |
| Safe AI Validation        | Completed |
| Environment Configuration | Completed |

All required assignment objectives have been implemented and documented.
