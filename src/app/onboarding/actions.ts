"use server";

import { revalidatePath } from "next/cache";
import { requestStaffApi } from "../../lib/staff-api";
import { isTenantMembership, tenantsPath } from "../../lib/tenants";
import { validateWorkspace } from "../../lib/workspace-form";

type CreateResult = { tenantId: string } | { error: string; signInRequired?: boolean };

/** Verify the session, submit business details to FastAPI, and return a confirmed workspace ID or safe error. */
export async function createTenant(formData: FormData): Promise<CreateResult> {
  const name = formData.get("name");
  const slug = formData.get("slug");
  if (typeof name !== "string" || typeof slug !== "string") {
    return { error: "Enter a business name and slug." };
  }
  const validationError = validateWorkspace({ name, slug });
  if (validationError) {
    return { error: validationError };
  }

  try {
    const response = await requestStaffApi(tenantsPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), slug }),
    });
    if (!response || response.status === 401) {
      return { error: "Your session is missing or has expired. Sign in again to continue.", signInRequired: true };
    }
    if (response.status === 403) {
      return { error: "Your staff account is unavailable. Return to the dashboard to retry account setup, or contact support." };
    }
    if (response.status === 409) {
      return { error: "This business slug is already in use. Choose a different slug." };
    }
    if (response.status === 422) {
      const validation = await response.json().catch(() => null);
      if (Array.isArray(validation?.detail)) {
        for (const issue of validation.detail) {
          if (issue?.loc?.[1] === "name") {
            return { error: "FastAPI rejected the business name. Enter 1 to 150 characters." };
          }
          if (issue?.loc?.[1] === "slug") {
            return { error: "FastAPI rejected the slug. Use lowercase letters, numbers, and single hyphens." };
          }
        }
      }
      return { error: "Check the business name and slug, then try again." };
    }
    if (response.status === 503) {
      return { error: "The workspace service is temporarily unavailable. Try again in a moment." };
    }
    if (response.status === 201) {
      const membership = await response.json();
      if (isTenantMembership(membership) && membership.role === "owner") {
        revalidatePath("/dashboard");
        revalidatePath("/workspaces");
        return { tenantId: membership.tenant.id };
      }
    }
  } catch {
    // A network failure can occur after commit, so the dashboard can confirm what exists.
  }
  return { error: "We couldn't confirm workspace creation. Check the dashboard before trying again." };
}
