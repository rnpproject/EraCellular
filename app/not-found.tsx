import { ArrowLeft, SearchX } from "lucide-react";
import { Floating, Logo } from "./ui";
import styles from "./not-found.module.css";

export default function Missing() {
  return (
    <main className={styles.page}>
      <Logo />
      <section className={styles.content}>
        <div className={styles.code} aria-hidden="true">
          4
          <span className={styles.phone}>
            <SearchX />
          </span>
          4
        </div>
        <h1>
          <span className="sr-only">404. </span>Halaman tidak ditemukan
        </h1>
        <p>
          Periksa kembali alamat halaman atau lanjutkan dari beranda Era
          Cellular.
        </p>
        <a className="back" href="/">
          <ArrowLeft size={18} aria-hidden /> Kembali ke beranda
        </a>
      </section>
      <Floating />
    </main>
  );
}
