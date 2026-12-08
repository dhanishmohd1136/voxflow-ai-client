"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { synchronizeStaffUser } from "./synchronize-staff-user";

type SyncStatus = "pending" | Awaited<ReturnType<typeof synchronizeStaffUser>>;

export function StaffInitialization() {
  const [status, setStatus] = useState<SyncStatus>("pending");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void synchronizeStaffUser().then(
      (result) => {
        if (current) setStatus(result);
      },
      () => {
        if (current) setStatus("unavailable");
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  if (status === "pending") {
    return <p role="status">Preparing your staff account…</p>;
  }
  if (status === "ready") {
    return <p role="status">Your staff account is ready.</p>;
  }
  if (status === "sign-in-required") {
    return <p role="alert">Your session could not be verified. <Link href="/sign-in">Sign in again</Link>.</p>;
  }
  if (status === "ineligible") {
    return <p role="alert">Your account could not be synchronized. Check that your primary email is verified or contact support.</p>;
  }

  return (
    <>
      <p role="alert">Account synchronization is temporarily unavailable.</p>
      <button
        type="button"
        onClick={() => {
          setStatus("pending");
          setAttempt((previous) => previous + 1);
        }}
      >
        Retry account sync
      </button>
    </>
  );
}
