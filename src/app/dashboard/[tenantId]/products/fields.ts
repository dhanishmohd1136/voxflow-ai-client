export const pricePattern = "[0-9]{1,10}([.][0-9]{1,2})?";
export const metadataFields = [
  "name", "slug", "sku", "category_id", "description", "price", "low_stock_threshold", "image_url", "attributes",
] as const;

export type ProductField = typeof metadataFields[number];
export type ProductError = { message: string; field?: ProductField };

/** Parse the JSON editor and reject values that cannot be represented safely in JSONB. */
export function parseProductAttributes(text: string): Record<string, unknown> {
  const attributes: unknown = JSON.parse(text.trim() || "{}");
  if (typeof attributes !== "object" || attributes === null || Array.isArray(attributes)) {
    throw new Error("Enter a JSON object for attributes.");
  }

  const pending: unknown[] = [attributes];
  while (pending.length) {
    const value = pending.pop();
    if (typeof value === "string" && (value.includes("\0") || !value.isWellFormed())) {
      throw new Error("Attributes contain unsupported characters.");
    }
    if (typeof value === "number" && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
      throw new Error("Use a JSON string for numbers outside JavaScript’s safe range.");
    }
    if (value && typeof value === "object") {
      // Include object keys because JSONB also validates their text.
      for (const [key, child] of Object.entries(value)) pending.push(key, child);
    }
  }
  return attributes as Record<string, unknown>;
}

/** Validate a price as text without converting it to a floating-point value. */
export function isProductPrice(value: string): boolean {
  return value.match(new RegExp(`^${pricePattern}$`))?.[0] === value;
}
