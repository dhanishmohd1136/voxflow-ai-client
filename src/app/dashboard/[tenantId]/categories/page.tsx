import Link from "next/link";
import styles from "../../../../components/workspace.module.css";
import { getTenant } from "../../../../lib/tenants";
import { StaffInitialization } from "../../staff-initialization";
import { requestCategories, uuidPattern, type Category, type CategoryPage } from "./api";
import { CategoryForm, CategoryStatusForm } from "./category-form";

type PageProps = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Verify workspace access and load a filtered category page or a single editing form. */
export default async function CategoriesPage({ params, searchParams }: PageProps) {
  const tenantId = (await params).tenantId.toLowerCase();
  const query = await searchParams;
  const dashboardPath = `/dashboard/${tenantId}`;
  const path = `${dashboardPath}/categories`;

  if (tenantId.length !== 36 || !uuidPattern.test(tenantId)) {
    return (
      <main className={styles.page}><section className={styles.card}>
        <h1>Categories</h1>
        <p role="alert">This workspace is unavailable to your account.</p>
        <Link href="/workspaces" prefetch={false}>View workspaces</Link>
      </section></main>
    );
  }

  const workspace = await getTenant(tenantId);
  if (workspace.status !== "ready") {
    return (
      <main className={styles.page}><section className={styles.card}>
        <h1>Categories</h1>
        <StaffInitialization status={workspace.status} retryPath={path} />
        <Link href="/workspaces" prefetch={false}>View workspaces</Link>
      </section></main>
    );
  }

  const canManage = workspace.membership.role !== "staff";
  const search = typeof query.q === "string" ? Array.from(query.q.trim()).slice(0, 150).join("") : "";
  const status = query.is_active === "true" || query.is_active === "false" ? query.is_active : "";
  const filters = new URLSearchParams();
  if (search) filters.set("q", search);
  if (status) filters.set("is_active", status);
  const firstPage = filters.size ? `${path}?${filters}` : path;
  const cursor = typeof query.cursor === "string" ? query.cursor : "";
  if (cursor) filters.set("cursor", cursor);
  const listPath = filters.size ? `${path}?${filters}` : path;

  const editing = typeof query.edit === "string" ? query.edit : "";
  const creating = query.add === "1";
  let category: Category | undefined;
  let categories: CategoryPage | undefined;
  let error = "";
  if (creating || editing) {
    if (!canManage) {
      error = "Your role allows you to view categories.";
    } else if (editing) {
      if (editing.length !== 36 || !uuidPattern.test(editing)) {
        error = "This category is unavailable.";
      } else {
        const result = await requestCategories<Category>(tenantId, `/${editing}`);
        if ("error" in result) error = result.error;
        else category = result.data;
      }
    }
  } else {
    const result = await requestCategories<CategoryPage>(tenantId, `?${filters}`);
    if ("error" in result) error = result.error;
    else categories = result.data;
  }
  const formTitle = editing ? "Edit category" : "Add category";
  const connection = listPath.includes("?") ? "&" : "?";
  if (categories?.next_cursor) filters.set("cursor", categories.next_cursor);

  return (
    <main className={styles.page}>
      <section className={`${styles.card} ${styles.categoryCard}`}>
        <Link href={dashboardPath} prefetch={false}>{workspace.membership.tenant.name}</Link>
        <h1>{creating || editing ? formTitle : "Categories"}</h1>
        {error && (
          <div>
            <p role="alert" className={styles.error}>{error}</p>
            <Link href={firstPage} prefetch={false}>Back to category list</Link>
            <form method="get" action={path}>
              {search && <input type="hidden" name="q" value={search} />}
              {status && <input type="hidden" name="is_active" value={status} />}
              {cursor && <input type="hidden" name="cursor" value={cursor} />}
              {editing && <input type="hidden" name="edit" value={editing} />}
              <button type="submit">Try again</button>
            </form>
          </div>
        )}
        {!error && (creating || category) && (
          <CategoryForm key={`${tenantId}/${category?.id ?? "new"}`} tenantId={tenantId}
            category={category} listPath={listPath} />
        )}
        {categories && (
          <>
            {canManage && <Link href={`${listPath}${connection}add=1`} prefetch={false}>Add category</Link>}
            <form method="get" action={path} className={styles.categoryFilters}>
              <label className={styles.field}>Search by name or slug
                <input name="q" type="search" maxLength={150} defaultValue={search} key={search} />
              </label>
              <label className={styles.field}>Status
                <select name="is_active" defaultValue={status} key={status}>
                  <option value="">All categories</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </label>
              <button type="submit" className={styles.primary}>Apply filters</button>
            </form>
            {categories.items.length === 0 ? <p>No categories found.</p> : (
              <div className={styles.categoryTableRegion} tabIndex={0} role="region" aria-label="Category table">
                <table className={styles.categoryTable} aria-label="Categories">
                  <thead><tr>
                    <th scope="col">Name</th><th scope="col">Slug</th><th scope="col">Description</th>
                    <th scope="col">Display order</th><th scope="col">Status</th>
                    {canManage && <th scope="col">Actions</th>}
                  </tr></thead>
                  <tbody>
                    {categories.items.map((item) => (
                      <tr key={item.id}>
                        <th scope="row">{item.name}</th><td>{item.slug}</td><td>{item.description || "—"}</td>
                        <td>{item.display_order}</td><td>{item.is_active ? "Active" : "Inactive"}</td>
                        {canManage && <td>
                          <Link href={`${listPath}${connection}edit=${encodeURIComponent(item.id)}`}
                            aria-label={`Edit ${item.name}`} prefetch={false}>Edit</Link>
                          <CategoryStatusForm tenantId={tenantId} category={item} />
                        </td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {(cursor || categories.next_cursor) && <nav className={styles.categoryNav} aria-label="Category pages">
              {cursor && <Link href={firstPage} prefetch={false}>First page</Link>}
              {categories.next_cursor && <Link href={`${path}?${filters}`} prefetch={false}>Next page</Link>}
            </nav>}
          </>
        )}
      </section>
    </main>
  );
}
