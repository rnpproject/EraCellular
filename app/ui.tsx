"use client";
import { useState, useEffect } from "react";
import {
  Menu,
  X,
  Send,
  Star,
  MapPin,
  ChevronDown,
  ArrowRight,
  Clock3,
  CheckCircle2,
  FileUp,
  ImagePlus,
  GraduationCap,
  UserRound,
  Files,
} from "lucide-react";
import {
  wa,
  Row,
  hours,
  applicationFileLimit,
  applicationFileMB,
} from "../lib/data";
import Script from "next/script";
import { Progress } from "./loader";
export function Chat() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M4 17a10 10 0 1 1 3 3L2 22Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M8 6q-3 2 0 6.5T16 17q2-.4 1.8-3l-3-1.5-1.6 1.6q-3-1.6-3.7-3.8l1.2-1.6L9.5 6Z"
      />
    </svg>
  );
}
export function Logo() {
  return (
    <a href="/" className="logo">
      <img src="/logo-era-cellular.webp" alt="" />
      Era Cellular
    </a>
  );
}

export function Header({ path, services }: { path: string; services: Row[] }) {
  const [open, set] = useState(false);
  const [menu, show] = useState(false);
  const [current, activate] = useState(path === "ulasan" ? "#ulasan" : path);
  function close() {
    set(false);
    show(false);
  }
  useEffect(() => {
    const outside = (event: Event) => {
      if (!(event.target as Element)?.closest?.("header")) close();
    };
    const update = () => {
      if (path) return;
      const active = ["produk", "lokasi", "ulasan", "tim"]
        .filter(
          (id) =>
            (document.getElementById(id)?.getBoundingClientRect().top ??
              Infinity) <= 132,
        )
        .at(-1);
      activate(active === "tim" ? "karier" : active ? "#" + active : "");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("scroll", update);
      document.removeEventListener("pointerdown", outside);
    };
  }, [path]);
  function link(k: string, t: string) {
    return (
      <a
        onClick={close}
        href={"/" + k}
        aria-current={current === k ? "location" : undefined}
        className={current === k ? "active" : ""}
      >
        {t}
      </a>
    );
  }
  return (
    <header
      id="navigation"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      onBlur={(e) => {
        if (
          e.relatedTarget &&
          !e.currentTarget.contains(e.relatedTarget as Node)
        )
          close();
      }}
    >
      <div className="wrap flex items-center justify-between">
        <Logo />
        <nav
          id="main-menu"
          aria-label="Navigasi utama"
          className={open ? "open" : ""}
        >
          {link("", "Beranda")}
          {services.length > 0 && (
            <div className="serviceMenu">
              <button
                aria-expanded={menu}
                aria-controls="service-menu"
                className={current === "#produk" ? "active" : ""}
                onClick={() => show(!menu)}
              >
                Produk & Layanan <ChevronDown size={15} />
              </button>
              {menu && (
                <div id="service-menu">
                  {services.map((p) => (
                    <a key={p.id} href={"/#produk/" + p.id} onClick={close}>
                      {p.title}
                      <ArrowRight size={15} />
                    </a>
                  ))}
                  <a href="/#produk/all" onClick={close}>
                    Lihat semua layanan <ArrowRight size={16} />
                  </a>
                </div>
              )}
            </div>
          )}
          {link("#ulasan", "Ulasan")}
          {link("karier", "Karier")}
          {link("laporan", "Pengaduan")}
          <div className="mobileHours">
            <Clock3 size={17} />
            Setiap hari, {hours}
          </div>
        </nav>
        <a
          className="branchLink"
          onClick={close}
          href="/#lokasi"
          aria-current={current === "#lokasi" ? "location" : undefined}
        >
          <MapPin size={18} strokeWidth={2.25} aria-hidden="true" />
          Lokasi Cabang
        </a>
        <button
          className="burger"
          aria-controls="main-menu"
          aria-expanded={open}
          aria-label={open ? "Tutup menu" : "Menu"}
          onClick={() => {
            set(!open);
            show(false);
          }}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
export function Floating() {
  return (
    <a
      className="floating"
      href={wa(
        "Halo Era Cellular, saya ingin bertanya tentang produk dan layanan.",
      )}
      aria-label="Chat WhatsApp"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Chat />
    </a>
  );
}
export async function post(action: string, f = new FormData()) {
  f.set("action", action);
  const r = await fetch("/api", {
    method: "POST",
    body: f,
    headers: { "x-era": "1" },
  });
  if (!r.headers.get("content-type")?.includes("json"))
    throw Error("Permintaan gagal. Periksa koneksi dan ukuran file.");
  const data = await r.json();
  if (data.error) throw Error(data.error);
  return data;
}

function EducationField() {
  const [level, setLevel] = useState("");
  return (
    <div className="fullField">
      <label>
        Pendidikan terakhir
        <span className="educationPicker">
          <select
            name={level === "Lainnya" ? undefined : "education"}
            required
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="" disabled>
              Pilih jenjang pendidikan
            </option>
            {[
              "SD",
              "SMP",
              "SMA",
              "SMK",
              "MA",
              "D1",
              "D2",
              "D3",
              "D4",
              "S1",
              "S2",
              "S3",
              "Lainnya",
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <ChevronDown size={18} aria-hidden />
        </span>
      </label>
      {level === "Lainnya" && (
        <input
          aria-label="Jenjang pendidikan lainnya"
          name="education"
          required
          maxLength={500}
          placeholder="Tulis pendidikan terakhir Anda"
        />
      )}
    </div>
  );
}

function ExperienceField() {
  const [firstJob, setFirstJob] = useState(false);
  return (
    <div className="fullField experienceField">
      <label htmlFor="workHistory">Pengalaman kerja</label>
      <label className="firstJob">
        <input
          type="checkbox"
          checked={firstJob}
          onChange={(e) => setFirstJob(e.target.checked)}
        />
        Belum pernah bekerja
      </label>
      <textarea
        id="workHistory"
        name="experience"
        rows={3}
        required
        maxLength={500}
        hidden={firstJob}
        disabled={firstJob}
        placeholder="Tulis posisi, tempat kerja, dan lama bekerja."
      />
      {firstJob && (
        <input type="hidden" name="experience" value="Belum pernah bekerja" />
      )}
    </div>
  );
}

function SalaryField() {
  return (
    <label className="fullField">
      Gaji yang diharapkan <span className="salaryOptional">(opsional)</span>
      <span className="salaryInput">
        <span aria-hidden>Rp</span>
        <input
          name="salary"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          aria-label="Gaji yang diharapkan dalam rupiah per bulan"
          onInput={(e) => {
            const input = e.currentTarget;
            const raw = input.value.replace(/,0{1,2}$/, "");
            const suffix = raw.slice(input.selectionStart ?? raw.length);
            const right = suffix.replace(/\D/g, "").length;
            const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
            input.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
            let pos = input.value.length;
            for (let n = right; n > 0 && pos > 0;)
              if (input.value[--pos] !== ".") n--;
            if (
              input.value[pos - 1] === "." &&
              (e.nativeEvent as InputEvent).inputType ===
                "deleteContentBackward"
            )
              pos--;
            input.setSelectionRange(pos, pos);
          }}
        />
        <span aria-hidden>per bulan</span>
      </span>
    </label>
  );
}

function ApplicationFile({ photo = false }: { photo?: boolean }) {
  const [filename, setFilename] = useState("");
  const Icon = photo ? ImagePlus : FileUp;
  const title = photo ? "Foto diri (wajib)" : "CV (wajib)";
  return (
    <label className="applicationFile">
      <Icon aria-hidden size={20} />
      <span>
        {title}
        <span>
          {filename ||
            (photo ? "JPG atau PNG" : "PDF") +
              ", maksimal " +
              applicationFileMB +
              " MB"}
        </span>
      </span>
      <b>{filename ? "Ganti" : "Pilih file"}</b>
      <input
        type="file"
        required
        name={photo ? "photo" : "cv"}
        accept={photo ? "image/jpeg,image/png" : "application/pdf"}
        onChange={(e) => {
          const input = e.currentTarget,
            file = input.files?.[0];
          setFilename(file?.name || "");
          input.setCustomValidity(
            file && file.size > applicationFileLimit
              ? "Ukuran file maksimal " + applicationFileMB + " MB."
              : "",
          );
          if (!input.validity.customError) return;
          input.reportValidity();
        }}
      />
    </label>
  );
}
async function uploadDocuments(f: FormData) {
  const cv = f.get("cv"),
    photo = f.get("photo");
  if (
    !(cv instanceof File) ||
    !cv.size ||
    !(photo instanceof File) ||
    !photo.size
  )
    throw new Error("CV dan foto diri wajib diunggah.");
  if (cv.size > applicationFileLimit || photo.size > applicationFileLimit)
    throw new Error("Ukuran setiap file maksimal 5 MB.");
  f.delete("cv");
  f.delete("photo");
  f.set("photoType", photo.type);
  const upload = await post("prepareUpload", f);
  await Promise.all(
    (
      [
        ["cv", cv],
        ["photo", photo],
      ] as const
    ).map(async ([kind, file]) => {
      const response = await fetch(upload[kind], {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": kind === "cv" ? "application/pdf" : file.type,
        },
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok)
        throw new Error("Unggahan gagal. Periksa dokumen lalu kirim ulang.");
    }),
  );
  f.delete("cf-turnstile-response");
  f.set("ticket", upload.ticket);
}

export function PublicForm({
  directUpload = false,
  kind,
  job,
  initialRating = 0,
  branches = [],
}: {
  kind: string;
  directUpload?: boolean;
  job?: Row;
  initialRating?: number;
  branches?: Row[];
}) {
  const [res, set] = useState<Row>({}),
    [busy, wait] = useState(false),
    [stars, rate] = useState(initialRating);
  const apply = kind === "apply",
    feedback = kind === "feedback",
    key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (res.application) document.getElementById("form")?.scrollIntoView();
  }, [res.application]);
  if (res.sent)
    return (
      <article role="status">
        <CheckCircle2 />
        <h2>
          {feedback ? "Laporan diterima" : "Terima kasih atas ulasan Anda!"}
        </h2>
        <p>
          {feedback
            ? "Terima kasih atas masukan Anda. Pengelola akan meninjau laporan ini secara rahasia."
            : "Ulasan Anda sudah terbit."}
        </p>
        <a href={feedback ? "/" : "/#ulasan"} className="link">
          {feedback ? "Kembali ke beranda" : "Lihat ulasan di beranda"}
        </a>
      </article>
    );
  if (res.application)
    return (
      <article id="form" className="applicationSuccess" role="status">
        <CheckCircle2 />
        <h2>Lamaran berhasil dikirim</h2>
        <p>
          {res.emailSent
            ? "Kode lamaran telah dikirim ke email pendaftaran Anda. Periksa juga folder spam."
            : "Kode belum terkirim melalui email. Simpan kode di bawah ini. Anda tidak perlu mengirim ulang lamaran."}
        </p>
        <strong>{res.application}</strong>
        <a className="plain" href="/lacak-lamaran">
          Lacak lamaran <ArrowRight />
        </a>
      </article>
    );
  return (
    <article id="form">
      {busy && <Progress label="Mengirim formulir" />}
      <form
        aria-busy={busy}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          wait(true);
          set({});
          try {
            if (apply && directUpload) await uploadDocuments(f);
            set(await post(kind, f));
          } catch (e: any) {
            set({ error: e.message });
            (window as any).turnstile?.reset();
          } finally {
            wait(false);
          }
        }}
      >
        {apply ? (
          <>
            <div className="applicationIntro">
              <h2>Formulir lamaran</h2>
              <p>
                Posisi {job!.title} di {job!.location}
              </p>
            </div>
            <input type="hidden" name="job" value={job!.id} />
            <fieldset>
              <legend>
                <UserRound aria-hidden size={20} />
                Data diri
              </legend>
              <div className="applicationGrid">
                <label className="fullField">
                  Nama lengkap
                  <input
                    name="name"
                    autoComplete="name"
                    placeholder="Nama sesuai identitas"
                    required
                    maxLength={500}
                  />
                </label>
                <label>
                  Nomor WhatsApp
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    maxLength={500}
                    placeholder="08xxxxxxxxxx"
                  />
                </label>
                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={500}
                    placeholder="nama@email.com"
                  />
                </label>
                <label>
                  Domisili
                  <input
                    name="city"
                    autoComplete="address-level2"
                    required
                    maxLength={500}
                    placeholder="Kota atau kabupaten"
                  />
                </label>
                <label>
                  Tanggal lahir
                  <input
                    name="birth"
                    type="date"
                    autoComplete="bday"
                    required
                  />
                </label>
              </div>
            </fieldset>
            <fieldset>
              <legend>
                <GraduationCap aria-hidden size={21} />
                Pendidikan dan pengalaman
              </legend>
              <div className="applicationGrid">
                <EducationField />
                <ExperienceField />
                <label className="fullField">
                  Keahlian
                  <input
                    name="skills"
                    required
                    maxLength={500}
                    placeholder="Keahlian yang relevan dengan posisi ini"
                  />
                </label>
                {/teknisi|technician/i.test(job!.title) && (
                  <div className="fullField technicianSkills">
                    {["Ganti LCD", "Reball", "Software"].map((x) => (
                      <label key={x}>
                        <input type="checkbox" name="skill" value={x} /> {x}
                      </label>
                    ))}
                  </div>
                )}
                <SalaryField />
              </div>
            </fieldset>
            <fieldset>
              <legend>
                <Files aria-hidden size={20} />
                Dokumen lamaran
              </legend>
              <ApplicationFile />
              <ApplicationFile photo />
            </fieldset>
            <label className="applicationConsent">
              <input type="checkbox" name="consent" required />
              <span>
                Saya menyatakan bahwa data yang saya isi benar dan menyetujui{" "}
                <a
                  className="link"
                  href="/kebijakan-privasi"
                  target="_blank"
                  rel="noopener"
                >
                  kebijakan privasi
                </a>
                .
              </span>
            </label>
            {key ? (
              <>
                <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" />
                <div
                  className="cf-turnstile"
                  data-sitekey={key}
                  data-size="flexible"
                />
              </>
            ) : (
              <label>
                Verifikasi lokal, 8 + 5 = <input name="answer" required />
              </label>
            )}
          </>
        ) : feedback ? (
          <>
            <label>
              Cabang yang dikunjungi (opsional)
              <input
                name="branch"
                list="cabang"
                maxLength={120}
                placeholder="Nama cabang atau daerah"
              />
              <datalist id="cabang">
                {branches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.address}
                  </option>
                ))}
              </datalist>
            </label>
            <label>
              Nama karyawan
              <input
                required
                name="employee"
                maxLength={100}
                placeholder="Nama petugas yang melayani Anda"
              />
            </label>
            <label>
              Waktu pelayanan (WIB)
              <input name="served" required type="datetime-local" />
            </label>
            <label>
              Nomor WhatsApp (opsional)
              <input
                name="whatsapp"
                type="tel"
                autoComplete="tel"
                maxLength={24}
                placeholder="Contoh 0812 3456 7890"
                aria-describedby="contact-purpose"
              />
              <span id="contact-purpose">
                Hanya untuk konfirmasi dan tindak lanjut keluhan Anda.
              </span>
            </label>
            <label>
              Keluhan
              <textarea
                required
                rows={5}
                maxLength={3000}
                name="complaint"
                placeholder="Jelaskan kendala yang Anda alami. Jangan sertakan PIN, kata sandi, atau kode OTP."
              />
            </label>
          </>
        ) : (
          <>
            <label>
              Nama tampilan
              <input name="name" maxLength={60} required />
            </label>
            <fieldset>
              <legend>Penilaian</legend>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <label key={i} className="rating">
                    <input
                      className="sr-only"
                      required
                      name="rating"
                      type="radio"
                      checked={stars === i}
                      value={i}
                      onChange={() => rate(i)}
                      aria-label={i + " bintang"}
                    />
                    <Star fill={stars >= i ? "currentColor" : "none"} />
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              Ulasan
              <textarea
                name="comment"
                rows={4}
                maxLength={600}
                required
                placeholder="Bagaimana pengalaman Anda di Era Cellular?"
              />
            </label>
            <label>
              <input name="consent" type="checkbox" required /> Saya setuju nama
              tampilan, penilaian dan ulasan dipublikasikan.
            </label>
          </>
        )}
        <button className="btn" disabled={busy}>
          {busy ? (
            <span className="eraSpinner" aria-hidden />
          ) : (
            <Send size={18} />
          )}
          {busy
            ? "Mengirim…"
            : apply
              ? "Kirim Lamaran"
              : feedback
                ? "Kirim Laporan"
                : "Kirim Ulasan"}
        </button>
        {res.error && <b role="alert">{res.error}</b>}
      </form>
    </article>
  );
}
