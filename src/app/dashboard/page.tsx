import { redirect } from "next/navigation";
import styles from "../../components/workspace.module.css";
import { getTenantMemberships } from "../../lib/tenants";
import { StaffInitialization } from "./staff-initialization";

type DashboardProps = { searchParams: Promise<{ workspace?: string | string[] }> };

/** Route staff to onboarding, their only workspace, or the workspace picker. */
export default async function DashboardPage({ searchParams }: DashboardProps) {
  const result = await getTenantMemberships();
  if (result.status !== "ready") {
    return (
      <main className={styles.page}>
        <section className={styles.card}>
          <h1>Staff dashboard</h1>
          <StaffInitialization status={result.status} retryPath="/dashboard" />
        </section>
      </main>
    );
  }

  if (result.memberships.length === 0) {
    redirect("/onboarding");
  }

  const { workspace } = await searchParams;
  // Preserve links from the previous picker only when the account still has access.
  if (workspace !== undefined) {
    const selected = result.memberships.find(({ tenant }) => tenant.id === workspace);
    if (selected) {
      redirect(`/dashboard/${encodeURIComponent(selected.tenant.id)}`);
    }
    redirect("/workspaces");
  }

  if (result.memberships.length === 1) {
    redirect(`/dashboard/${encodeURIComponent(result.memberships[0].tenant.id)}`);
  }
  redirect("/workspaces");
}
