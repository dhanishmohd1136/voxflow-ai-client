"use client";

import Link from "next/link";
import { useActionState, useState, type ChangeEvent } from "react";
import { generateSlug } from "../../../../lib/workspace-form";
import styles from "../../../../components/workspace.module.css";
import type { Category } from "../categories/api";
import type { Product } from "./api";
import { saveProduct } from "./actions";
import { metadataFields, parseProductAttributes, pricePattern, type ProductError } from "./fields";

type ProductFormProps = { tenantId: string; product?: Product; categories: Category[]; listPath: string };

/** Edit controlled product values, preserving them when validation or saving fails. */
export function ProductForm({ tenantId, product, categories, listPath }: ProductFormProps) {
  const [original] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    sku: product?.sku ?? "",
    category_id: product?.category_id ?? "",
    description: product?.description ?? "",
    price: product?.price ?? "",
    low_stock_threshold: String(product?.low_stock_threshold ?? 5),
    image_url: product?.image_url ?? "",
    attributes: product ? JSON.stringify(product.attributes, null, 2) : "",
  });
  const [values, setValues] = useState(original);
  const [manualSlug, setManualSlug] = useState(!!product);
  const [localError, setLocalError] = useState<ProductError | null>(null);
  const [serverError, action, pending] = useActionState(saveProduct.bind(null, tenantId, product?.id ?? null), null);
  const error = localError ?? serverError;
  const activeCategories = categories.filter((category) => category.is_active);
  const currentCategory = categories.find((category) => category.id === original.category_id);

  /** Update an input and suggest a slug until the user takes control of it. */
  function changeField(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.currentTarget;
    const next = { ...values, [name]: value };
    if (name === "name" && !manualSlug) next.slug = generateSlug(value, 255);
    if (name === "slug") setManualSlug(true);
    setValues(next);
    setLocalError(null);
  }

  /** Drop unchanged fields on edit and validate the attribute editor before dispatch. */
  function submit(data: FormData) {
    if (pending) return;
    if (product) {
      for (const field of metadataFields) {
        // Compare the controlled value because a disabled inactive-category option may be absent.
        if (values[field] === original[field]) data.delete(field);
        else data.set(field, values[field]);
      }
    }
    const attributes = data.get("attributes");
    if (typeof attributes === "string") {
      try {
        parseProductAttributes(attributes);
      } catch {
        setLocalError({ field: "attributes", message: "Enter a valid JSON object using supported characters and numbers." });
        return;
      }
    }
    setLocalError(null);
    action(data);
  }

  return (
    <form action={submit} className={styles.form}>
      <fieldset disabled={pending} className={styles.categoryFields}>
        <label className={styles.field}>Product name
          <input name="name" required maxLength={255} value={values.name} onChange={changeField}
            aria-invalid={error?.field === "name"} />
        </label>
        <label className={styles.field}>Slug
          <input name="slug" required maxLength={255} pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Lowercase letters or digits with single hyphens" value={values.slug} onChange={changeField}
            aria-invalid={error?.field === "slug"} />
        </label>
        <label className={styles.field}>SKU
          <input name="sku" required maxLength={100} value={values.sku} onChange={changeField}
            aria-invalid={error?.field === "sku"} />
        </label>
        <label className={styles.field}>Category
          <select name="category_id" value={values.category_id} onChange={changeField}
            aria-invalid={error?.field === "category_id"}>
            <option value="">Uncategorized</option>
            {original.category_id && !currentCategory?.is_active && (
              <option value={original.category_id} disabled>{currentCategory?.name ?? "Current category"} (inactive)</option>
            )}
            {activeCategories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className={styles.field}>Description
          <textarea name="description" rows={3} maxLength={2000} value={values.description} onChange={changeField}
            aria-invalid={error?.field === "description"} />
        </label>
        <label className={styles.field}>Price
          <input name="price" required inputMode="decimal" pattern={pricePattern} maxLength={13}
            title="Up to ten whole digits and two decimal places" value={values.price} onChange={changeField}
            aria-invalid={error?.field === "price"} aria-describedby="product-currency" />
        </label>
        <p className={styles.hint} id="product-currency">
          {product ? `Currency: ${product.currency}` : "Currency: applied automatically from workspace settings."}
        </p>
        <label className={styles.field}>Low-stock threshold
          <input name="low_stock_threshold" type="number" required min={0} max={2147483647} step={1}
            value={values.low_stock_threshold} onChange={changeField} aria-invalid={error?.field === "low_stock_threshold"} />
        </label>
        <label className={styles.field}>Image URL (optional)
          <input name="image_url" type="url" maxLength={2083} value={values.image_url} onChange={changeField}
            aria-invalid={error?.field === "image_url"} />
        </label>
        <label className={styles.field}>Attributes (optional JSON object)
          <textarea name="attributes" rows={4} placeholder={'{"color": "black"}'} value={values.attributes}
            onChange={changeField} aria-invalid={error?.field === "attributes"} />
        </label>
        <button type="submit" className={styles.primary}>{pending ? "Saving…" : "Save product"}</button>
      </fieldset>
      {error && <p role="alert" className={styles.error}>{error.message}</p>}
      <Link href={listPath} prefetch={false}>Cancel</Link>
    </form>
  );
}

/** Confirm a deactivation and report errors from the status-only write. */
export function ProductStatusForm({ tenantId, product }: { tenantId: string; product: Product }) {
  const [error, action, pending] = useActionState(saveProduct.bind(null, tenantId, product.id), null);
  const label = product.is_active ? "Deactivate" : "Reactivate";

  /** Dispatch the new active flag after the user confirms the deactivation. */
  function confirmStatus(data: FormData) {
    if (pending || (product.is_active && !window.confirm(`Deactivate ${product.name}?`))) return;
    action(data);
  }

  return (
    <form action={confirmStatus}>
      <input type="hidden" name="is_active" value={String(!product.is_active)} />
      <button type="submit" disabled={pending} aria-label={`${label} ${product.name}`}>
        {pending ? "Saving…" : label}
      </button>
      {error && <p role="alert" className={styles.error}>{error.message}</p>}
    </form>
  );
}
