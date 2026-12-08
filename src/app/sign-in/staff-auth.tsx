import type { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense, type ComponentProps, type ReactNode } from "react";
import styles from "./staff-auth.module.css";

export const staffAuthAppearance = {
  variables: {
    colorPrimary: "#115e53",
    colorForeground: "#122923",
    borderRadius: "0.75rem",
    fontFamily: "system-ui, sans-serif",
  },
  elements: {
    rootBox: styles.clerkRoot,
    cardBox: styles.clerkCard,
  },
} satisfies NonNullable<ComponentProps<typeof SignIn>["appearance"]>;

export function StaffAuth({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.brandPanel}>
          <Link className={styles.homeLink} href="/">
            <span aria-hidden="true">←</span> Back to home
          </Link>
          <div className={styles.brandContent}>
            <p className={styles.brandName}>VoxFlow AI</p>
            <p className={styles.brandContext}>Staff dashboard</p>
          </div>
        </div>
        <div className={styles.formPanel}>
          <Suspense fallback={<p role="status">Loading account form…</p>}>
            {children}
          </Suspense>
        </div>
      </div>
    </main>
  );
}
