import { ClerkProvider, Show, UserButton } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

export const metadata: Metadata = {
  title: "VoxFlow AI",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" afterSignOutUrl="/">
          <header>
            <nav aria-label="Staff account" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <Suspense>
                <Show when="signed-out">
                  <Link href="/sign-in">Staff sign in</Link>
                  <Link href="/sign-up">Staff sign up</Link>
                </Show>
                <Show when="signed-in">
                  <Link href="/dashboard">Dashboard</Link>
                  <UserButton />
                </Show>
              </Suspense>
            </nav>
          </header>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
