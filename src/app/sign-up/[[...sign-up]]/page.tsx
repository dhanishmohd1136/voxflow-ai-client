import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { StaffAuth, staffAuthAppearance } from "../../sign-in/staff-auth";

export const metadata: Metadata = {
  title: "Staff sign up | VoxFlow AI",
};

/** Show Clerk's registration form inside the shared staff account layout. */
export default function SignUpPage() {
  return (
    <StaffAuth>
      <SignUp
        appearance={staffAuthAppearance}
        routing="path"
        path="/sign-up"
        fallbackRedirectUrl="/dashboard"
      />
    </StaffAuth>
  );
}
