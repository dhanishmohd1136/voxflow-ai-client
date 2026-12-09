import Link from "next/link";
import styles from "../../../../components/workspace.module.css";
import type { Category } from "../categories/api";
import type { Product } from "./api";
import { pricePattern } from "./fields";
import { ProductStatusForm } from "./product-form";

/** Render a GET form whose filters intentionally omit the previous page cursor. */
export function ProductFilters({
  path, filters, categories,
}: { path: string; filters: URLSearchParams; categories: Category[] }) {
  return (
    <form method="get" action={path} className={styles.categoryFilters} key={filters.toString()}>
      <label className={styles.field}>Search by name, SKU or slug
        <input name="q" type="search" maxLength={255} defaultValue={filters.get("q") ?? ""} />
      </label>
      <label className={styles.field}>Category
        <select name="category_id" defaultValue={filters.get("category_id") ?? ""}>
          <option value="">All categories</option>
          {categories.map((category) => (
            <option value={category.id} key={category.id}>{category.name}{!category.is_active && " (inactive)"}</option>
          ))}
        </select>
      </label>
      <label className={styles.field}>Status
        <select name="is_active" defaultValue={filters.get("is_active") ?? ""}>
          <option value="">All products</option><option value="true">Active</option><option value="false">Inactive</option>
        </select>
      </label>
      <label className={styles.field}>Minimum price
        <input name="min_price" inputMode="decimal" pattern={pricePattern} maxLength={13}
          defaultValue={filters.get("min_price") ?? ""} />
      </label>
      <label className={styles.field}>Maximum price
        <input name="max_price" inputMode="decimal" pattern={pricePattern} maxLength={13}
          defaultValue={filters.get("max_price") ?? ""} />
      </label>
      <button type="submit" className={styles.primary}>Apply filters</button>
    </form>
  );
}

type TableProps = {
  tenantId: string;
  products: Product[];
  categories: Category[];
  listPath: string;
  canManage: boolean;
};

/** Display an authorized page of products with independent inventory and active-status columns. */
export function ProductTable({ tenantId, products, categories, listPath, canManage }: TableProps) {
  const names = new Map(categories.map((category) => [category.id, category.name]));
  const join = listPath.includes("?") ? "&" : "?";
  return (
    <div className={styles.categoryTableRegion} tabIndex={0} role="region" aria-label="Product table">
      <table className={styles.categoryTable} aria-label="Products">
        <thead><tr>
          <th scope="col">Name</th><th scope="col">SKU</th><th scope="col">Category</th><th scope="col">Price</th>
          <th scope="col">Stock</th><th scope="col">Status</th><th scope="col">Actions</th>
        </tr></thead>
        <tbody>{products.map((product) => (
          <tr key={product.id}>
            <th scope="row">{product.name}</th>
            <td>{product.sku}</td>
            <td>{product.category_id ? names.get(product.category_id) ?? "Category unavailable" : "Uncategorized"}</td>
            <td>{product.price} {product.currency}</td>
            <td>{product.stock_quantity === 0 ? "0 · Out of stock" : product.stock_quantity}</td>
            <td>{product.is_active ? "Active" : "Inactive"}</td>
            <td>
              <Link href={`${listPath}${join}view=${encodeURIComponent(product.id)}`}
                aria-label={`View ${product.name}`} prefetch={false}>View details</Link>
              {canManage && <>
                {" · "}<Link href={`${listPath}${join}edit=${encodeURIComponent(product.id)}`}
                  aria-label={`Edit ${product.name}`} prefetch={false}>Edit</Link>
                <ProductStatusForm tenantId={tenantId} product={product} />
              </>}
            </td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

/** Show the verified product, rendering image metadata and JSON as plain text. */
export function ProductDetails({ product, category }: { product: Product; category?: Category }) {
  return (
    <dl className={styles.details}>
      <dt>SKU</dt><dd>{product.sku}</dd>
      <dt>Slug</dt><dd>{product.slug}</dd>
      <dt>Description</dt><dd>{product.description || "—"}</dd>
      <dt>Category</dt><dd>{product.category_id ? category?.name ?? "Category unavailable" : "Uncategorized"}
        {category && !category.is_active && " (inactive)"}</dd>
      <dt>Price</dt><dd>{product.price} {product.currency}</dd>
      <dt>Current stock</dt><dd>{product.stock_quantity === 0 ? "0 · Out of stock" : product.stock_quantity}</dd>
      <dt>Low-stock threshold</dt><dd>{product.low_stock_threshold}</dd>
      <dt>Image URL</dt><dd>{product.image_url || "—"}</dd>
      <dt>Attributes</dt><dd><pre className={styles.productAttributes}>{JSON.stringify(product.attributes, null, 2)}</pre></dd>
      <dt>Status</dt><dd>{product.is_active ? "Active" : "Inactive"}</dd>
      <dt>Created</dt><dd><time dateTime={product.created_at}>{product.created_at}</time></dd>
      <dt>Updated</dt><dd><time dateTime={product.updated_at}>{product.updated_at}</time></dd>
    </dl>
  );
}
