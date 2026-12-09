"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { generateSlug } from "../../../../lib/workspace-form";
import styles from "../../../../components/workspace.module.css";
import type { Category } from "./api";
import { saveCategory } from "./actions";

type FormProps = { tenantId: string; category?: Category; listPath: string };

/** Keep edit values on failure and omit fields whose values still match the loaded category. */
export function CategoryForm({ tenantId, category, listPath }: FormProps) {
  const initial = {
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    image_url: category?.image_url ?? "",
    display_order: String(category?.display_order ?? 0),
  };
  const [values, setValues] = useState(initial);
  const [manualSlug, setManualSlug] = useState(!!category);
  const [error, action, pending] = useActionState(saveCategory.bind(null, tenantId, category?.id ?? null), "");

  /** Send a partial edit by removing unchanged controls from the submitted data. */
  function submit(data: FormData) {
    if (category) {
      for (const field of Object.keys(initial) as (keyof typeof initial)[]) {
        if (data.get(field) === initial[field]) {
          data.delete(field);
        }
      }
    }
    action(data);
  }

  return (
    <form action={submit} className={styles.form}>
      <fieldset disabled={pending} className={styles.categoryFields}>
        <label className={styles.field}>Category name
          <input name="name" required maxLength={150} value={values.name} onChange={(event) => {
            const name = event.target.value;
            setValues({ ...values, name, slug: manualSlug ? values.slug : generateSlug(name, 150) });
          }} />
        </label>
        <label className={styles.field}>Slug
          <input name="slug" required maxLength={150} pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Lowercase letters or digits with single hyphens between words"
            value={values.slug} onChange={(event) => {
              setManualSlug(true);
              setValues({ ...values, slug: event.target.value });
            }} />
        </label>
        <label className={styles.field}>Description
          <textarea name="description" rows={4} maxLength={2000} value={values.description}
            onChange={(event) => setValues({ ...values, description: event.target.value })} />
        </label>
        <label className={styles.field}>Image URL (optional)
          <input name="image_url" type="url" maxLength={2083} value={values.image_url}
            onChange={(event) => setValues({ ...values, image_url: event.target.value })} />
        </label>
        <label className={styles.field}>Display order
          <input name="display_order" type="number" required min={0} max={2147483647} step={1}
            value={values.display_order} onChange={(event) => setValues({ ...values, display_order: event.target.value })} />
        </label>
        <button type="submit" className={styles.primary}>{pending ? "Saving…" : "Save category"}</button>
      </fieldset>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <Link href={listPath} prefetch={false}>Cancel</Link>
    </form>
  );
}

/** Confirm deactivation and show per-category mutation errors without clearing the list. */
export function CategoryStatusForm({ tenantId, category }: { tenantId: string; category: Category }) {
  const [error, action, pending] = useActionState(saveCategory.bind(null, tenantId, category.id), "");
  const label = category.is_active ? "Deactivate" : "Reactivate";

  /** Give the user a chance to cancel before an active category is hidden. */
  function confirmDeactivation(data: FormData) {
    if (pending || (category.is_active && !window.confirm(`Deactivate ${category.name}?`))) {
      return;
    }
    action(data);
  }

  return (
    <form action={confirmDeactivation}>
      <input type="hidden" name="is_active" value={String(!category.is_active)} />
      <button type="submit" disabled={pending} aria-label={`${label} ${category.name}`}>
        {pending ? "Saving…" : label}
      </button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </form>
  );
}
