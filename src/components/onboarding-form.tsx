"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { createTenant } from "../app/onboarding/actions";
import { generateSlug, validateWorkspace } from "../lib/workspace-form";
import styles from "./workspace.module.css";

/** Let staff review their business name and slug, then create the workspace. */
export function OnboardingForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [signInRequired, setSignInRequired] = useState(false);
  const submitting = useRef(false);

  /** Update the suggestion until the user takes control of the slug field. */
  function changeName(value: string) {
    setName(value);
    if (!slugEdited) {
      setSlug(generateSlug(value));
    }
  }

  /** Keep the user's chosen slug even when they later change the business name. */
  function changeSlug(value: string) {
    setSlugEdited(true);
    setSlug(value);
  }

  /** Validate the form, submit once, and navigate only after FastAPI confirms creation. */
  async function submitWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) {
      return;
    }
    setSignInRequired(false);
    const validationError = validateWorkspace({ name, slug });
    if (validationError) {
      setError(validationError);
      return;
    }

    // Set the lock immediately, before React re-renders with the disabled button.
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const result = await createTenant(new FormData(event.currentTarget));
      if ("tenantId" in result) {
        router.replace(`/dashboard?workspace=${encodeURIComponent(result.tenantId)}`);
        return;
      }
      setError(result.error);
      setSignInRequired(result.signInRequired ?? false);
    } catch {
      setError("We couldn't confirm workspace creation. Check the dashboard before trying again.");
    }
    submitting.current = false;
    setPending(false);
  }

  return (
    <form className={styles.form} method="post" onSubmit={submitWorkspace} noValidate aria-busy={pending}>
      <div className={styles.field}>
        <label htmlFor="business-name">Business name</label>
        <input id="business-name" name="name" value={name} onChange={(event) => changeName(event.target.value)}
          autoComplete="organization" required readOnly={pending} />
      </div>
      <div className={styles.field}>
        <label htmlFor="business-slug">Business slug</label>
        <input id="business-slug" name="slug" value={slug} onChange={(event) => changeSlug(event.target.value)} aria-describedby="slug-hint" autoComplete="off" autoCapitalize="none"
          spellCheck={false} required readOnly={pending} />
        <p id="slug-hint" className={styles.hint}>Use lowercase letters, numbers, and single hyphens.</p>
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}{" "}
          {signInRequired ? <Link href="/sign-in">Sign in</Link> : <Link href="/dashboard" prefetch={false}>Dashboard</Link>}
        </p>
      )}
      <button className={styles.primary} type="submit" disabled={pending}>
        {pending ? "Creating workspace…" : "Create workspace"}
      </button>
    </form>
  );
}
