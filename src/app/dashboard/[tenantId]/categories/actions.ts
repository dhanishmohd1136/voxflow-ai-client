"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTenant } from "../../../../lib/tenants";
import { requestCategories, uuidPattern, type Category } from "./api";

/** Validate submitted fields, send only touched values on edit, and return to the list on success. */
export async function saveCategory(
  tenantId: string,
  categoryId: string | null,
  _previousError: string,
  formData: FormData,
): Promise<string> {
  if (tenantId.length !== 36 || !uuidPattern.test(tenantId)
    || (categoryId !== null && (categoryId.length !== 36 || !uuidPattern.test(categoryId)))) {
    return "This workspace or category is unavailable.";
  }
  const workspace = await getTenant(tenantId);
  if (workspace.status === "sign-in-required") {
    return "Your session could not be verified. Sign in again.";
  }
  if (workspace.status === "unavailable") {
    return "The workspace service is temporarily unavailable. Try again.";
  }
  if (workspace.status !== "ready" || workspace.membership.role === "staff") {
    return "You do not have permission to manage categories in this workspace.";
  }

  const fields: Record<string, string | number | boolean | null> = {};
  const active = formData.get("is_active");
  if (categoryId && (active === "true" || active === "false")) {
    fields.is_active = active === "true";
  } else {
    for (const field of ["name", "slug", "description", "image_url", "display_order"]) {
      const value = formData.get(field);
      if (typeof value !== "string") {
        continue; // An omitted field stays unchanged in a PATCH.
      }
      if (value.includes("\0")) {
        return "Remove unsupported characters from the category fields.";
      }
      if (field === "name" && (!value.trim() || Array.from(value.trim()).length > 150)) {
        return "Enter a category name of 1 to 150 characters.";
      }
      if (field === "slug" && (value.length > 150 || value.match(/^[a-z0-9]+(-[a-z0-9]+)*$/)?.[0] !== value)) {
        return "Use up to 150 lowercase letters or digits, separated by single hyphens.";
      }
      if (field === "description" && Array.from(value).length > 2000) {
        return "Enter a description of up to 2,000 characters.";
      }
      if (field === "image_url" && value) {
        const url = URL.parse(value);
        if (!url || !/^https?:\/\//i.test(value) || url.username || url.password || value.length > 2083) {
          return "Enter an HTTP or HTTPS image URL without credentials.";
        }
      }
      if (field === "display_order") {
        const order = Number(value);
        if (!/^\d+$/.test(value) || !Number.isInteger(order) || order > 2147483647) {
          return "Enter a whole display order from 0 to 2,147,483,647.";
        }
        fields[field] = order;
      } else {
        fields[field] = value || null;
      }
    }
  }

  if (!categoryId && (!fields.name || !fields.slug)) {
    return "Enter a category name and slug.";
  }
  if (Object.keys(fields).length === 0) {
    return "Change at least one field before saving.";
  }

  const result = await requestCategories<Category>(tenantId, categoryId ? `/${categoryId}` : "", {
    method: categoryId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  if ("error" in result) {
    return result.error;
  }
  const path = `/dashboard/${tenantId}/categories`;
  revalidatePath(path);
  redirect(path);
}
