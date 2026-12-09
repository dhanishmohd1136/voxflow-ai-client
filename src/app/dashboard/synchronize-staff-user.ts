"use server";

import { requestStaffApi } from "../../lib/staff-api";

export type SyncResult = "ready" | "sign-in-required" | "ineligible" | "disabled" | "unavailable";

/** Provision the current Clerk user in FastAPI and return a safe setup status. */
export async function synchronizeStaffUser(): Promise<SyncResult> {
  try {
    const response = await requestStaffApi("/auth/sync", { method: "POST" });
    if (!response || response.status === 401) {
      return "sign-in-required";
    }
    if (response.status === 200) {
      return "ready";
    }
    if (response.status === 403) {
      const error = await response.json().catch(() => null);
      if (error?.code === "USER_DISABLED") {
        return "disabled";
      }
      return "ineligible";
    }
  } catch {
    // Network and configuration failures share a safe fallback message.
  }
  return "unavailable";
}
