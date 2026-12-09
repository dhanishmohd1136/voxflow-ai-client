import Link from "next/link";
import type { WorkspaceError } from "../../lib/tenants";

/** Explain a failed account or workspace check and give the user a recovery path. */
export function StaffInitialization({
  status,
  retryPath,
}: {
  status: WorkspaceError;
  retryPath: string;
}) {
  if (status === "sign-in-required") {
    return (
      <p role="alert">
        Your session could not be verified. <Link href="/sign-in">Sign in again</Link>.
      </p>
    );
  }
  if (status === "disabled") {
    return <p role="alert">Your staff account is disabled. Contact support for access.</p>;
  }
  if (status === "ineligible") {
    return <p role="alert">Verify your primary email before opening a workspace, or contact support.</p>;
  }

  let message = "The workspace service is temporarily unavailable. Try again in a moment.";
  if (status === "account-required") {
    message = "An active staff account is required. Retry account setup or contact support.";
  } else if (status === "workspace-unavailable") {
    message = "This workspace is no longer available to your account.";
  }

  return (
    <>
      <p role="alert">{message}</p>
      <form action={retryPath} method="get">
        <button type="submit">Try again</button>
      </form>
    </>
  );
}
