import { clerkMiddleware } from "@clerk/nextjs/server";

/** Send signed-out workspace visitors to Clerk's sign-in page. */
export default clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl;

    const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
    const isOnboarding = pathname === "/onboarding" || pathname.startsWith("/onboarding/");
    const isWorkspaces = pathname === "/workspaces" || pathname.startsWith("/workspaces/");
    if (isDashboard || isOnboarding || isWorkspaces) {
      await auth.protect();
    }
  },
  { signInUrl: "/sign-in" },
);

export const config = {
  // Run Clerk on page and API requests while skipping common static files.
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/dashboard/:path*",
    "/workspaces/:path*",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
