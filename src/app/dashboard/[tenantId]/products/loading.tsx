import styles from "../../../../components/workspace.module.css";

/** Announce that product data is being loaded for the selected workspace. */
export default function LoadingProducts() {
  return <main className={styles.page}><section className={styles.card}>
    <h1>Products</h1><p role="status">Loading products…</p>
  </section></main>;
}
