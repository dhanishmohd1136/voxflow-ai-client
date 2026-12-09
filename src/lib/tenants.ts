import "server-only";

import { synchronizeStaffUser, type SyncResult } from "../app/dashboard/synchronize-staff-user";
import { requestStaffApi } from "./staff-api";

export const tenantsPath = "/api/v1/tenants";

export type TenantMembership = {
  tenant: { id: string; name: string; slug: string };
  role: "owner" | "admin" | "staff";
};

export type WorkspaceError = Exclude<SyncResult, "ready"> | "account-required" | "workspace-unavailable";

type MembershipResult =
  | { status: "ready"; memberships: TenantMembership[] }
  | { status: WorkspaceError };

type WorkspaceResult =
  | { status: "ready"; membership: TenantMembership }
  | { status: WorkspaceError };

/** Check the response shape before treating it as an authorized workspace. */
export function isTenantMembership(value: unknown): value is TenantMembership {
  if (!value || typeof value !== "object" || !("tenant" in value) || !("role" in value)) {
    return false;
  }
  const { tenant, role } = value;
  return !!tenant && typeof tenant === "object"
    && "id" in tenant && typeof tenant.id === "string"
    && "name" in tenant && typeof tenant.name === "string"
    && "slug" in tenant && typeof tenant.slug === "string"
    && (role === "owner" || role === "admin" || role === "staff");
}

/** Sync the staff account and retrieve its active memberships without masking failures as an empty list. */
export async function getTenantMemberships(): Promise<MembershipResult> {
  const syncResult = await synchronizeStaffUser();
  if (syncResult !== "ready") {
    return { status: syncResult };
  }

  try {
    const response = await requestStaffApi(`${tenantsPath}/me`);
    if (!response || response.status === 401) {
      return { status: "sign-in-required" };
    }
    if (response.status === 403) {
      return { status: "account-required" };
    }
    if (response.status === 200) {
      const data = await response.json();
      if (Array.isArray(data?.memberships) && data.memberships.every(isTenantMembership)) {
        return { status: "ready", memberships: data.memberships };
      }
    }
  } catch {
    // A failed lookup cannot establish that the account has zero memberships.
  }
  return { status: "unavailable" };
}

/** Load the selected workspace through FastAPI, which rechecks the current membership. */
export async function getTenant(tenantId: string): Promise<WorkspaceResult> {
  try {
    const response = await requestStaffApi(`${tenantsPath}/${encodeURIComponent(tenantId)}`);
    if (!response || response.status === 401) {
      return { status: "sign-in-required" };
    }
    if (response.status === 403) {
      return { status: "account-required" };
    }
    if (response.status === 404 || response.status === 422) {
      return { status: "workspace-unavailable" };
    }
    if (response.status === 200) {
      const data = await response.json();
      if (isTenantMembership(data) && data.tenant.id === tenantId) {
        return { status: "ready", membership: data };
      }
    }
  } catch {
    // Keep the raw backend response and transport errors out of the page.
  }
  return { status: "unavailable" };
}
