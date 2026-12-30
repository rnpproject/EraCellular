import { Floating } from "./ui";
export default function Missing() {
  return (
    <main className="wrap inside">
      <h1>Halaman tidak ditemukan</h1>
      <a className="btn" href="/">
        Kembali ke beranda
      </a>
      <Floating />
    </main>
  );
}
