import "server-only";

import { requestStaffApi } from "../../../../lib/staff-api";
import { tenantsPath } from "../../../../lib/tenants";
import { requestCategories, type Category, type CategoryPage } from "../categories/api";
import { metadataFields, type ProductError } from "./fields";

export type Product = {
  id: string;
  tenant_id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  price: string;
  currency: string;
  stock_quantity: number;
  low_stock_threshold: number;
  image_url: string | null;
  attributes: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductPage = { items: Product[]; next_cursor: string | null };
type ProductResult<Data> = { data: Data } | { error: ProductError };

const errorMessages: Record<string, ProductError> = {
  DUPLICATE_SKU: { message: "That SKU is already in use in this workspace.", field: "sku" },
  DUPLICATE_SLUG: { message: "That slug is already in use in this workspace.", field: "slug" },
  CATEGORY_UNAVAILABLE: { message: "Select an active category in this workspace.", field: "category_id" },
  CURRENCY_MISMATCH: { message: "The product must use the workspace currency.", field: "price" },
  INVALID_PRICE: { message: "Enter a nonnegative price with at most two decimal places.", field: "price" },
  INVALID_PRICE_RANGE: { message: "Minimum price cannot exceed maximum price." },
};

const unavailable = { message: "The product service is temporarily unavailable. Try again." };

/** Send a private product request and map backend failures without returning raw response content. */
export async function requestProducts<Data>(
  tenantId: string, suffix = "", options?: RequestInit,
): Promise<ProductResult<Data>> {
  try {
    const response = await requestStaffApi(`${tenantsPath}/${encodeURIComponent(tenantId)}/products${suffix}`, options);
    if (!response || response.status === 401) {
      return { error: { message: "Your session could not be verified. Sign in again." } };
    }
    if (response.ok) return { data: await response.json() };
    if (response.status === 403) {
      return { error: { message: "Your account does not have permission for this product operation." } };
    }
    if (response.status === 404) {
      return { error: { message: "This workspace or product is unavailable to your account." } };
    }
    if (response.status === 503) return { error: unavailable };
    if (response.status === 409 || response.status === 422) {
      const body = await response.json().catch(() => null);
      const code = body?.code;
      if (typeof code === "string" && Object.hasOwn(errorMessages, code)) {
        return { error: errorMessages[code] };
      }
      const location = Array.isArray(body?.detail) ? body.detail[0]?.loc : null;
      const field = metadataFields.find((name) => Array.isArray(location) && location[1] === name);
      return { error: {
        message: field ? `Check the ${field.replaceAll("_", " ")} value and try again.` : "Check the product fields or filters and try again.",
        field,
      } };
    }
    return { error: { message: "An unexpected product service error occurred. Try again." } };
  } catch {
    return { error: unavailable };
  }
}

/** Follow category cursors to populate the workspace’s filter and assignment options. */
export async function getProductCategories(tenantId: string): Promise<ProductResult<Category[]>> {
  const categories: Category[] = [];
  const seen = new Set<string>();
  const query = new URLSearchParams({ limit: "100" });
  while (true) {
    const result = await requestCategories<CategoryPage>(tenantId, `?${query}`);
    if ("error" in result) return { error: { message: result.error } };
    categories.push(...result.data.items);
    const next = result.data.next_cursor;
    if (!next) return { data: categories };
    if (seen.has(next)) return { error: { message: "The category list could not be completed. Try again." } };
    seen.add(next);
    query.set("cursor", next);
  }
}
