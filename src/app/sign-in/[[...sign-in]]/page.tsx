import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { StaffAuth, staffAuthAppearance } from "../staff-auth";

export const metadata: Metadata = {
  title: "Staff sign in | VoxFlow AI",
};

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
