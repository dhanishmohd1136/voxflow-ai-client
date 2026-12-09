import styles from "../../../../components/workspace.module.css";

/** Show a neutral loading state while authentication or category data is pending. */
export default function LoadingCategories() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Categories</h1>
        <p role="status">Loading categories…</p>
      </section>
    </main>
  );
}
