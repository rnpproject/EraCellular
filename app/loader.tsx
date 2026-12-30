export function Progress({ label }: { label: string }) {
  return <div className="eraProgress" role="progressbar" aria-label={label} />;
}

export function Loader() {
  return (
    <div className="eraLoader" role="status">
      <img src="/logo-era-cellular.webp" width="72" height="72" alt="" />
      <strong>Era Cellular</strong>
      <span className="sr-only">Memuat halaman…</span>
      <div className="eraProgress" />
    </div>
  );
}
