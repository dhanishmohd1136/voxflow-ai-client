import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceList } from "../../components/workspace-list";
import styles from "../../components/workspace.module.css";
import { getTenantMemberships } from "../../lib/tenants";
import { StaffInitialization } from "../dashboard/staff-initialization";

export const metadata: Metadata = {
  title: "Business workspaces | VoxFlow AI",
};

/** List the signed-in user's active memberships and offer the existing creation flow. */
export default async function WorkspacesPage() {
  const result = await getTenantMemberships();

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="workspaces-heading">
        <Link href="/" className={styles.brand}>VoxFlow AI</Link>
        <h1 id="workspaces-heading">Choose a workspace</h1>
        {result.status === "ready" ? (
          <>
            {result.memberships.length > 0 ? (
              <WorkspaceList memberships={result.memberships} />
            ) : (
              <p>You don’t have any active workspaces yet.</p>
            )}
            <Link href="/onboarding" prefetch={false}>
              {result.memberships.length > 0 ? "Create another business" : "Create your business"}
            </Link>
          </>
        ) : (
          <StaffInitialization status={result.status} retryPath="/workspaces" />
        )}
      </section>
    </main>
  );
}
