import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { StaffAuth, staffAuthAppearance } from "../staff-auth";

export const metadata: Metadata = {
  title: "Staff sign in | VoxFlow AI",
};

/** Show Clerk's sign-in form inside the shared staff account layout. */
export default function SignInPage() {
  return (
    <StaffAuth>
      <SignIn
        appearance={staffAuthAppearance}
        routing="path"
        path="/sign-in"
        fallbackRedirectUrl="/dashboard"
      />
    </StaffAuth>
  );
}
