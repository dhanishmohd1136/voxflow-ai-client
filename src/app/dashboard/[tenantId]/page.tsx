import Link from "next/link";
import { WorkspaceList } from "../../../components/workspace-list";
import styles from "../../../components/workspace.module.css";
import { getTenant, getTenantMemberships, type WorkspaceError } from "../../../lib/tenants";
import { StaffInitialization } from "../staff-initialization";

type TenantDashboardProps = { params: Promise<{ tenantId: string }> };

const tenantIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Render a generic tenant dashboard error with a path back to the authorized workspace list. */
function WorkspaceDashboardError({ status, retryPath }: { status: WorkspaceError; retryPath: string }) {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Staff dashboard</h1>
        {status === "workspace-unavailable" ? (
          <p role="alert">This workspace is unavailable to your account.</p>
        ) : (
          <StaffInitialization status={status} retryPath={retryPath} />
        )}
        <Link href="/workspaces" prefetch={false}>View workspaces</Link>
      </section>
    </main>
  );
}

/** Authorize the selected tenant in FastAPI before rendering workspace details and the switcher. */
export default async function TenantDashboardPage({ params }: TenantDashboardProps) {
  const { tenantId } = await params;
  if (tenantId.length !== 36 || !tenantIdPattern.test(tenantId)) {
    return <WorkspaceDashboardError status="workspace-unavailable" retryPath="/workspaces" />;
  }

  const normalizedId = tenantId.toLowerCase();
  const retryPath = `/dashboard/${normalizedId}`;
  const result = await getTenantMemberships();
  if (result.status !== "ready") {
    return <WorkspaceDashboardError status={result.status} retryPath={retryPath} />;
  }

  // The URL selects a tenant. FastAPI checks active membership again before returning the details.
  const details = await getTenant(normalizedId);
  if (details.status !== "ready") {
    return <WorkspaceDashboardError status={details.status} retryPath={retryPath} />;
  }

  const { tenant, role } = details.membership;
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <Link href="/" className={styles.brand}>VoxFlow AI</Link>
        <h1>{tenant.name}</h1>
        <dl className={styles.details}>
          <dt>Business slug</dt>
          <dd>{tenant.slug}</dd>
          <dt>Your role</dt>
          <dd>{role}</dd>
        </dl>
        <Link href={`/dashboard/${tenant.id}/categories`} prefetch={false}>Categories</Link>
        {" · "}<Link href={`/dashboard/${tenant.id}/products`} prefetch={false}>Products</Link>
        <nav aria-labelledby="workspace-switcher-heading">
          <h2 id="workspace-switcher-heading" className={styles.sectionHeading}>Switch workspace</h2>
          <WorkspaceList memberships={result.memberships} currentMembership={details.membership} />
          <Link href="/workspaces" prefetch={false}>Manage workspaces</Link>
        </nav>
      </section>
    </main>
  );
}
