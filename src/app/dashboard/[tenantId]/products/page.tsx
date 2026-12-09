import Link from "next/link";
import styles from "../../../../components/workspace.module.css";
import { getTenant } from "../../../../lib/tenants";
import { StaffInitialization } from "../../staff-initialization";
import { requestCategories, uuidPattern, type Category } from "../categories/api";
import { getProductCategories, requestProducts, type Product, type ProductPage } from "./api";
import { ProductForm, ProductStatusForm } from "./product-form";
import { ProductDetails, ProductFilters, ProductTable } from "./product-views";

type PageProps = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Verify the workspace and render its filtered catalog, product details, or an authorized form. */
export default async function ProductsPage({ params, searchParams }: PageProps) {
  const tenantId = (await params).tenantId.toLowerCase();
  const query = await searchParams;
  const dashboardPath = `/dashboard/${tenantId}`;
  const path = `${dashboardPath}/products`;
  if (tenantId.length !== 36 || !uuidPattern.test(tenantId)) {
    return (
      <main className={styles.page}><section className={styles.card}>
        <h1>Products</h1><p role="alert">This workspace is unavailable to your account.</p>
        <Link href="/workspaces" prefetch={false}>View workspaces</Link>
      </section></main>
    );
  }
  const workspace = await getTenant(tenantId);
  if (workspace.status !== "ready") {
    return (
      <main className={styles.page}><section className={styles.card}>
        <h1>Products</h1><StaffInitialization status={workspace.status} retryPath={path} />
        <Link href="/workspaces" prefetch={false}>View workspaces</Link>
      </section></main>
    );
  }
  const canManage = workspace.membership.role === "owner" || workspace.membership.role === "admin";
  const filters = new URLSearchParams();
  for (const key of ["q", "category_id", "is_active", "min_price", "max_price"]) {
    const value = query[key];
    if (typeof value === "string" && value.trim()) filters.set(key, value.trim());
  }
  const firstPage = filters.size ? `${path}?${filters}` : path;
  const listQuery = new URLSearchParams(filters);
  if (typeof query.cursor === "string" && query.cursor) listQuery.set("cursor", query.cursor);
  const listPath = listQuery.size ? `${path}?${listQuery}` : path;
  const join = listQuery.size ? "&" : "?";

  const editing = typeof query.edit === "string" && query.edit !== "";
  const viewing = typeof query.view === "string" && query.view !== "";
  const creating = query.add === "1" && !editing && !viewing;
  const productId = editing ? query.edit as string : viewing ? query.view as string : null;
  const form = creating || editing;
  const catalog = !form && !viewing;
  let product: Product | undefined;
  let products: ProductPage | undefined;
  let categories: Category[] = [];
  let category: Category | undefined;
  let error = "";
  let categoryError = "";

  if (form && !canManage) {
    error = "Your role allows you to view products.";
  } else if (productId && (productId.length !== 36 || !uuidPattern.test(productId))) {
    error = "This product is unavailable.";
  } else if (catalog) {
    const [list, options] = await Promise.all([
      requestProducts<ProductPage>(tenantId, `?${listQuery}`),
      getProductCategories(tenantId),
    ]);
    if ("error" in list) error = list.error.message;
    else products = list.data;
    if ("error" in options) categoryError = options.error.message;
    else categories = options.data;
  } else {
    if (productId) {
      const result = await requestProducts<Product>(tenantId, `/${productId}`);
      if ("error" in result) error = result.error.message;
      else product = result.data;
    }
    if (!error && form) {
      const options = await getProductCategories(tenantId);
      if ("error" in options) error = options.error.message;
      else categories = options.data;
    }
    if (!error && !form && product?.category_id) {
      const result = await requestCategories<Category>(tenantId, `/${encodeURIComponent(product.category_id)}`);
      if ("error" in result) categoryError = result.error;
      else category = result.data;
    }
  }
  const nextQuery = new URLSearchParams(filters);
  if (products?.next_cursor) nextQuery.set("cursor", products.next_cursor);
  const retry = new URLSearchParams(listQuery);
  if (creating) retry.set("add", "1");
  if (productId) retry.set(editing ? "edit" : "view", productId);

  return (
    <main className={styles.page}>
      <section className={`${styles.card} ${styles.categoryCard}`}>
        <Link href={dashboardPath} prefetch={false}>{workspace.membership.tenant.name}</Link>
        <h1>{creating ? "Add product" : editing ? "Edit product" : product?.name ?? "Products"}</h1>
        {!catalog && <Link href={listPath} prefetch={false}>Back to products</Link>}
        {catalog && canManage && <Link href={`${listPath}${join}add=1`} prefetch={false}>Add product</Link>}
        {catalog && <ProductFilters path={path} filters={filters} categories={categories} />}
        {(error || categoryError) && (
          <div>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            {categoryError && <p role="alert" className={styles.error}>{categoryError}</p>}
            <form method="get" action={path}>
              {Array.from(retry, ([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
              <button type="submit">Try again</button>
            </form>
          </div>
        )}
        {!error && form && <ProductForm key={`${tenantId}/${product?.id ?? "new"}`} tenantId={tenantId}
          product={product} categories={categories} listPath={listPath} />}
        {!error && !form && product && <>
          <ProductDetails product={product} category={category} />
          {canManage && <>
            <Link href={`${listPath}${join}edit=${encodeURIComponent(product.id)}`} prefetch={false}>Edit product</Link>
            <ProductStatusForm tenantId={tenantId} product={product} />
          </>}
        </>}
        {products && <>
          {products.items.length ? <ProductTable tenantId={tenantId} products={products.items}
            categories={categories} listPath={listPath} canManage={canManage} /> : <p>No products found.</p>}
          {(listQuery.has("cursor") || products.next_cursor) && (
            <nav className={styles.categoryNav} aria-label="Product pages">
              {listQuery.has("cursor") && <Link href={firstPage} prefetch={false}>First page</Link>}
              {products.next_cursor && <Link href={`${path}?${nextQuery}`} prefetch={false}>Next page</Link>}
            </nav>
          )}
        </>}
      </section>
    </main>
  );
}
