export const maxBusinessNameLength = 150;
export const maxBusinessSlugLength = 100;

export type WorkspaceFields = { name: string; slug: string };

/** Suggest a lowercase slug from the business name and limit it to the API's length. */
export function generateSlug(name: string): string {
  return name.normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, maxBusinessSlugLength)
    .replace(/-+$/, "");
}

/** Validate the workspace fields on both sides of the Server Action. */
export function validateWorkspace({ name, slug }: WorkspaceFields): string | null {
  const trimmedName = name.trim();
  if (!trimmedName || Array.from(trimmedName).length > maxBusinessNameLength || trimmedName.includes(String.fromCharCode(0))) {
    return "Enter a business name of 1 to 150 characters.";
  }
  // Compare the whole match so a trailing line break also fails validation.
  const slugMatch = slug.match(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  if (slug.length > maxBusinessSlugLength || slugMatch?.[0] !== slug) {
    return "Enter a slug of 1 to 100 lowercase letters or numbers, with single hyphens between words.";
  }
  return null;
}
