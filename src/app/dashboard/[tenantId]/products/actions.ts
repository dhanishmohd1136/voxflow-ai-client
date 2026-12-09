"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTenant } from "../../../../lib/tenants";
import { uuidPattern } from "../categories/api";
import { requestProducts, type Product } from "./api";
import { isProductPrice, metadataFields, parseProductAttributes, type ProductError, type ProductField } from "./fields";

/** Validate a single permitted form field and convert only non-price fields to their JSON types. */
function readField(field: ProductField, input: string): { value: unknown } | ProductError {
  const text = field === "name" || field === "sku" ? input.trim() : input;
  const length = Array.from(text).length;
  if (text.includes("\0") || !text.isWellFormed()) return { field, message: "Remove unsupported characters." };
  if (field === "name" && (!text || length > 255)) return { field, message: "Enter a product name of 1 to 255 characters." };
  if (field === "sku" && (!text || length > 100)) return { field, message: "Enter a SKU of 1 to 100 characters." };
  if (field === "slug" && (length > 255 || text.match(/^[a-z0-9]+(-[a-z0-9]+)*$/)?.[0] !== text)) {
    return { field, message: "Use up to 255 lowercase letters or digits with single hyphens." };
  }
  if (field === "price" && !isProductPrice(text)) {
    return { field, message: "Enter a price with up to ten whole digits and two decimal places." };
  }
  if (field === "category_id" && text && (text.length !== 36 || !uuidPattern.test(text))) {
    return { field, message: "Select a category from this workspace." };
  }
  if (field === "description" && length > 2000) return { field, message: "Keep the description under 2,001 characters." };
  if (field === "image_url" && text) {
    const url = URL.parse(text);
    if (!url || !/^https?:\/\//i.test(text) || url.username || url.password || length > 2083) {
      return { field, message: "Enter an HTTP or HTTPS image URL without credentials, up to 2,083 characters." };
    }
  }
  if (field === "low_stock_threshold") {
    const threshold = Number(text);
    if (!/^\d+$/.test(text) || !Number.isInteger(threshold) || threshold > 2147483647) {
      return { field, message: "Enter a whole number from 0 to 2,147,483,647." };
    }
    return { value: threshold };
  }
  if (field === "attributes") {
    try {
      return { value: parseProductAttributes(text) };
    } catch {
      return { field, message: "Enter a valid JSON object using supported characters and numbers." };
    }
  }
  if (field === "category_id" || field === "description" || field === "image_url") return { value: text || null };
  return { value: text };
}

/** Verify current workspace permissions, write only allowed fields, and redirect after success. */
export async function saveProduct(
  tenantId: string, productId: string | null, _previous: ProductError | null, formData: FormData,
): Promise<ProductError> {
  if (tenantId.length !== 36 || !uuidPattern.test(tenantId)
    || (productId !== null && (productId.length !== 36 || !uuidPattern.test(productId)))) {
    return { message: "This workspace or product is unavailable." };
  }

  const workspace = await getTenant(tenantId);
  if (workspace.status === "sign-in-required") return { message: "Your session could not be verified. Sign in again." };
  if (workspace.status === "unavailable") return { message: "The workspace service is temporarily unavailable. Try again." };
  if (workspace.status !== "ready" || workspace.membership.role === "staff") {
    return { message: "You do not have permission to manage products in this workspace." };
  }

  const payload: Record<string, unknown> = {};
  const active = formData.get("is_active");
  if (productId && (active === "true" || active === "false")) {
    payload.is_active = active === "true";
  } else {
    for (const field of metadataFields) {
      const value = formData.get(field);
      if (typeof value !== "string") continue;
      const result = readField(field, value);
      if ("message" in result) return result;
      payload[field] = result.value;
    }
    if (!productId) {
      for (const field of ["name", "slug", "sku", "price"] as const) {
        if (!payload[field]) return { field, message: "This field is required." };
      }
    }
  }

  if (!Object.keys(payload).length) return { message: "Change at least one field before saving." };

  const result = await requestProducts<Product>(tenantId, productId ? `/${productId}` : "", {
    method: productId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if ("error" in result) return result.error;

  const path = `/dashboard/${tenantId}/products`;
  revalidatePath(path);
  if (active !== null) redirect(path);
  redirect(`${path}?view=${encodeURIComponent(result.data.id)}`);
}
