import type { Metadata } from "next";
import Link from "next/link";
import { OnboardingForm } from "../../components/onboarding-form";
import styles from "../../components/workspace.module.css";
import { getTenantMemberships } from "../../lib/tenants";
import { StaffInitialization } from "../dashboard/staff-initialization";

export const metadata: Metadata = {
  title: "Create your business | VoxFlow AI",
};

/** Render the creation form for an active account creating its first or an additional workspace. */
export default async function OnboardingPage() {
  const result = await getTenantMemberships();

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="onboarding-heading">
        <Link href="/" className={styles.brand}>VoxFlow AI</Link>
        <h1 id="onboarding-heading">Create your business</h1>
        {result.status === "ready" ? (
          <>
            <p className={styles.intro}>Set up a workspace for your business.</p>
            {result.memberships.length > 0 && (
              <Link href="/workspaces" prefetch={false}>Back to workspaces</Link>
            )}
            <OnboardingForm />
          </>
        ) : (
          <StaffInitialization status={result.status} retryPath="/onboarding" />
        )}
      </section>
    </main>
  );
}
