import "server-only";

import { requestStaffApi } from "../../../../lib/staff-api";
import { tenantsPath } from "../../../../lib/tenants";

export type Category = {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CategoryPage = { items: Category[]; next_cursor: string | null };
type CategoryResult<Data> = { data: Data } | { error: string };

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Send a tenant-scoped request and translate backend failures into safe messages. */
export async function requestCategories<Data>(
  tenantId: string,
  suffix = "",
  options?: RequestInit,
): Promise<CategoryResult<Data>> {
  try {
    const response = await requestStaffApi(`${tenantsPath}/${encodeURIComponent(tenantId)}/categories${suffix}`, options);
    if (!response || response.status === 401) {
      return { error: "Your session could not be verified. Sign in again." };
    }
    if (response.ok) {
      return { data: await response.json() };
    }

    const body = await response.json().catch(() => null);
    if (response.status === 409 && body?.code === "DUPLICATE_SLUG") {
      return { error: "That slug is already in use in this workspace." };
    }
    if (response.status === 400 && body?.code === "INVALID_CURSOR") {
      return { error: "This page link is invalid. Return to the first page." };
    }
    if (response.status === 403) {
      return { error: "Your account does not have permission for this category operation." };
    }
    if (response.status === 404) {
      return { error: "This workspace or category is unavailable to your account." };
    }
    if (response.status === 422) {
      return { error: "Some category values are invalid. Check the fields and try again." };
    }
    if (response.status !== 503) {
      return { error: "An unexpected category service error occurred. Try again." };
    }
  } catch {
    // Transport errors and raw API details stay on the server.
  }
  return { error: "The category service is temporarily unavailable. Try again." };
}
