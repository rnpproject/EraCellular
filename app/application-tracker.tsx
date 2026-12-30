"use client";
import { useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3 } from "lucide-react";
import { post } from "./ui";
import { Progress } from "./loader";
import "./tracking.css";

const descriptions: Record<string, string> = {
  Baru: "Lamaran Anda sudah masuk dan menunggu pemeriksaan tim rekrutmen.",
  Screening: "Tim rekrutmen sedang meninjau data dan berkas Anda.",
  Interview:
    "Anda memasuki tahap wawancara. Periksa informasi jadwal dari tim rekrutmen.",
  "Tes praktik":
    "Anda memasuki tahap tes praktik. Ikuti petunjuk dari tim rekrutmen.",
  Training: "Anda memasuki tahap pelatihan. Ikuti petunjuk dari tim rekrutmen.",
  Diterima:
    "Selamat, Anda diterima untuk posisi ini. Hubungi tim rekrutmen untuk langkah berikutnya.",
  Ditolak:
    "Terima kasih sudah mengikuti seleksi. Anda belum terpilih untuk posisi ini.",
  Cadangan: "Anda masuk daftar cadangan. Keputusan akhir belum ditetapkan.",
};
type Result = {
  position: string;
  status: string;
  interview?: string;
  training?: string;
  history: { time: number; status: string }[];
};
const date = (time: number) =>
  new Date(time).toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }) + " WIB";

export function ApplicationTracker() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (result) {
    const final = ["Diterima", "Ditolak"].includes(result.status);
    const schedule = result.training || result.interview;
    return (
      <article className="tracker" aria-live="polite">
        <p>{result.position}</p>
        <h2 data-outcome={result.status}>
          {result.status === "Baru" ? "Lamaran masuk" : result.status}
        </h2>
        <p>{descriptions[result.status]}</p>
        {schedule && (
          <p className="appointment">
            <CalendarDays size={19} />
            {date(Date.parse(schedule + "+07:00"))}
          </p>
        )}
        <h3>Riwayat seleksi</h3>
        <ol>
          {result.history.map((entry, i) => (
            <li key={i}>
              {i === result.history.length - 1 && !final ? (
                <Clock3 />
              ) : (
                <CheckCircle2 />
              )}
              <div>
                <strong>
                  {entry.status === "Baru" ? "Lamaran masuk" : entry.status}
                </strong>
                <time dateTime={new Date(entry.time).toISOString()}>
                  {date(entry.time)}
                </time>
              </div>
            </li>
          ))}
        </ol>
        <button className="plain" onClick={() => setResult(null)}>
          Cek lamaran lain <ArrowRight size={17} />
        </button>
      </article>
    );
  }
  return (
    <article className="tracker">
      <p>
        Masukkan kode yang Anda terima setelah melamar dan alamat email yang
        digunakan saat mendaftar.
      </p>
      {busy && <Progress label="Memeriksa lamaran" />}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setError("");
          setBusy(true);
          try {
            setResult(await post("track", new FormData(e.currentTarget)));
          } catch (e) {
            setError(
              e instanceof Error ? e.message : "Tidak dapat memeriksa lamaran.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Kode lamaran
          <input
            required
            name="application"
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="characters"
            maxLength={20}
            placeholder="LAM-…"
          />
        </label>
        <label>
          Email pendaftaran
          <input
            required
            name="email"
            autoComplete="email"
            type="email"
            maxLength={320}
            placeholder="nama@email.com"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "Memeriksa…" : "Cek status lamaran"} <ArrowRight />
        </button>
      </form>
    </article>
  );
}
