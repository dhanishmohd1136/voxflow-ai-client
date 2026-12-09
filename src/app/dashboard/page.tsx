import Link from "next/link";
import { redirect } from "next/navigation";
import styles from "../../components/workspace.module.css";
import { getTenant, getTenantMemberships } from "../../lib/tenants";
import { StaffInitialization } from "./staff-initialization";

type DashboardProps = { searchParams: Promise<{ workspace?: string | string[] }> };

/** Show authorized workspace details, ask staff to choose a business, or direct them to onboarding. */
export default async function DashboardPage({ searchParams }: DashboardProps) {
  const result = await getTenantMemberships();
  if (result.status === "ready" && result.memberships.length === 0) {
    redirect("/onboarding");
  }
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

  const { workspace } = await searchParams;
  // Select only an ID from the caller's membership list. Multiple memberships require a choice.
  const selected = workspace === undefined && result.memberships.length === 1
    ? result.memberships[0]
    : result.memberships.find((membership) => membership.tenant.id === workspace);

  if (!selected) {
    return (
      <main className={styles.page}>
        <section className={styles.card}>
          <Link href="/" className={styles.brand}>VoxFlow AI</Link>
          <h1>Choose a workspace</h1>
          {workspace !== undefined && <p role="alert">That workspace is unavailable to your account.</p>}
          <ul className={styles.workspaces}>
            {result.memberships.map(({ tenant, role }) => (
              <li key={tenant.id}>
                <Link href={`/dashboard?workspace=${encodeURIComponent(tenant.id)}`} prefetch={false}>
                  <strong>{tenant.name}</strong>
                  <span>{tenant.slug} · {role}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    );
  }

  const details = await getTenant(selected.tenant.id);
  if (details.status !== "ready") {
    return (
      <main className={styles.page}>
        <section className={styles.card}>
          <h1>Staff dashboard</h1>
          <StaffInitialization status={details.status} retryPath="/dashboard" />
        </section>
      </main>
    );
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
        {result.memberships.length > 1 && <Link href="/dashboard" prefetch={false}>Switch workspace</Link>}
      </section>
    </main>
  );
}
