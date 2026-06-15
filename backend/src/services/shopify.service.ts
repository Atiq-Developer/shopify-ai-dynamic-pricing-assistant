import axios from 'axios';
import { env } from '../lib/env.js';
import type { ShopifyProduct } from '../types.js';

const endpoint = `https://${env.SHOPIFY_SHOP_DOMAIN}/admin/api/${env.SHOPIFY_API_VERSION}/graphql.json`;

async function shopifyGraphQL<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await axios.post(
    endpoint,
    { query, variables },
    {
      headers: {
        'X-Shopify-Access-Token': env.SHOPIFY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    },
  );

  if (response.data.errors?.length) {
    throw new Error(`Shopify GraphQL error: ${JSON.stringify(response.data.errors)}`);
  }

  return response.data.data as T;
}

const PRODUCTS_QUERY = `#graphql
  query ProductsForDynamicPricing($first: Int!) {
    products(first: $first, sortKey: UPDATED_AT, reverse: true) {
      edges {
        node {
          id
          title
          productType
          vendor
          variants(first: 10) {
            edges {
              node {
                id
                price
                inventoryQuantity
              }
            }
          }
        }
      }
    }
  }
`;

type ProductsResponse = {
  products: {
    edges: Array<{
      node: {
        id: string;
        title: string;
        productType?: string | null;
        vendor?: string | null;
        variants: {
          edges: Array<{
            node: {
              id: string;
              price: string;
              inventoryQuantity: number | null;
            };
          }>;
        };
      };
    }>;
  };
};

export async function fetchShopifyProducts(): Promise<ShopifyProduct[]> {
  const data = await shopifyGraphQL<ProductsResponse>(PRODUCTS_QUERY, { first: 100 });

  return data.products.edges.flatMap(({ node }) =>
    node.variants.edges.map(({ node: variant }) => ({
      productId: node.id,
      variantId: variant.id,
      title: node.title,
      currentPrice: Number(variant.price),
      inventoryQuantity: Number(variant.inventoryQuantity ?? 0),
      productType: node.productType,
      vendor: node.vendor,
    })),
  );
}

const UPDATE_VARIANT_MUTATION = `#graphql
  mutation UpdateVariantPrice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, variants: $variants) {
      productVariants {
        id
        price
      }
      userErrors {
        field
        message
      }
    }
  }
`;

type UpdateVariantResponse = {
  productVariantsBulkUpdate: {
    productVariants: Array<{ id: string; price: string }>;
    userErrors: Array<{ field?: string[]; message: string }>;
  };
};

export async function updateShopifyVariantPrice(productId: string, variantId: string, newPrice: number) {
  const data = await shopifyGraphQL<UpdateVariantResponse>(UPDATE_VARIANT_MUTATION, {
    productId,
    variants: [{ id: variantId, price: newPrice.toFixed(2) }],
  });

  const errors = data.productVariantsBulkUpdate.userErrors;
  if (errors.length > 0) {
    throw new Error(`Shopify price update failed: ${errors.map((e) => e.message).join(', ')}`);
  }

  return data.productVariantsBulkUpdate.productVariants[0];
}
