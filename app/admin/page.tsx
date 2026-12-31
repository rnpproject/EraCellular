"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Trash2,
  Mail,
} from "lucide-react";
import {
  day,
  pipeline,
  Row,
  reportStages,
  displayDate,
  sendsStageEmail,
} from "../../lib/data";
import { post, Logo } from "../ui";
import { applicationRows, csv, download } from "./report";
import "./admin.css";
import { ApplicantPhoto } from "./applicant-photo";
import { StaffPicker } from "./staff-picker";
import {
  StaffSelect,
  Status,
  SearchField,
  StaffField,
  SaveButton,
  person,
} from "./controls";
import { Directory } from "./directory";
import Loading from "../loading";
import { Progress } from "../loader";
import {
  ChartNoAxesColumn,
  Package,
  MapPin,
  Star,
  BriefcaseBusiness,
  Files,
  Users,
  LogOut,
  Menu,
  X,
  Download,
  Inbox,
  SlidersHorizontal,
  Clock3,
  Plus,
  ArrowUpRight,
  UserRound,
} from "lucide-react";

const sections = {
  Kinerja: ChartNoAxesColumn,
  Produk: Package,
  Cabang: MapPin,
  Ulasan: Star,
  Lowongan: BriefcaseBusiness,
  Lamaran: Files,
  Pengguna: Users,
} as const;

const date = (n: number) =>
  new Date(n).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  });
const labels: Row = {
  name: "Nama",
  phone: "WhatsApp",
  email: "Email",
  city: "Domisili",
  birth: "Tanggal lahir",
  education: "Pendidikan",
  experience: "Pengalaman",
  skills: "Keahlian",
  salary: "Gaji yang diharapkan",
};
function SelectionStage({
  candidate,
  busy,
}: {
  candidate: Row;
  busy: boolean;
}) {
  const [stage, setStage] = useState(candidate.status);
  const [messages, setMessages] = useState<Record<string, string>>({
    [candidate.status]: candidate.emailMessage || "",
  });
  const [schedules, setSchedules] = useState<Record<string, string>>({
    interview: candidate.interview || "",
    training: candidate.training || "",
  });
  const message = messages[stage] || "";
  const scheduleKey = stage.toLowerCase();
  const canResend =
    sendsStageEmail(stage) &&
    stage === candidate.status &&
    message.trim() === (candidate.emailMessage || "") &&
    (!(scheduleKey in schedules) ||
      schedules[scheduleKey] === (candidate[scheduleKey] || ""));
  return (
    <>
      <StaffPicker
        label="Tahap yang dilihat pelamar"
        options={pipeline}
        name="status"
        value={stage}
        onChange={setStage}
        disabled={busy}
      />
      {(["Interview", "Training"] as const).map((item) => {
        const name = item.toLowerCase();
        return (
          <label key={item} hidden={stage !== item}>
            {item === "Interview" ? "Jadwal wawancara" : "Jadwal pelatihan"}{" "}
            (WIB)
            <input
              name={name}
              type="datetime-local"
              value={schedules[name]}
              onChange={(e) =>
                setSchedules({ ...schedules, [name]: e.target.value })
              }
              disabled={stage !== item}
            />
          </label>
        );
      })}
      {sendsStageEmail(stage) && (
        <StaffField
          title="Pesan untuk pelamar (opsional)"
          help="Pesan ini ditambahkan ke email sebelum tanda tangan tim rekrutmen. Kosongkan untuk memakai isi standar."
        >
          <textarea
            name="emailMessage"
            rows={4}
            maxLength={2000}
            placeholder={
              stage === "Interview" || stage === "Training"
                ? "Contoh: Silakan bawa CV dan temui staf di lantai dua."
                : "Tulis informasi tambahan untuk pelamar"
            }
            value={message}
            disabled={busy}
            onChange={(e) =>
              setMessages({ ...messages, [stage]: e.target.value })
            }
          />
        </StaffField>
      )}
      {!canResend && (
        <SaveButton
          busy={busy}
          label={
            stage === "Ditolak" && candidate.status !== "Ditolak"
              ? "Tolak lamaran"
              : sendsStageEmail(stage)
                ? "Simpan dan kirim email"
                : "Simpan"
          }
        />
      )}
      {canResend && (
        <button
          type="submit"
          name="resendStage"
          className="btn outline"
          disabled={busy}
        >
          Kirim ulang email
        </button>
      )}
      <dialog
        className="deleteApplication rejectApplication"
        aria-label="Tolak lamaran?"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h3>Tolak lamaran?</h3>
        <p>
          <strong>{candidate.name}</strong>
          <br />
          {candidate.position}
          <br />
          {candidate.application}
        </p>
        {message.trim() && (
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            <strong>Pesan untuk pelamar</strong>
            <br />
            {message.trim()}
          </p>
        )}
        <p>
          Pelamar akan menerima email hasil seleksi dan melihat status{" "}
          <strong>Ditolak</strong> di halaman pelacakan. Lamaran akan ditandai
          untuk dihapus setelah 180 hari.
        </p>
        <div className="rejectActions">
          <button
            type="button"
            className="btn outline"
            disabled={busy}
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          >
            Batal
          </button>
          <button
            type="submit"
            name="confirmReject"
            className="btn danger"
            disabled={busy}
          >
            {busy ? "Memproses…" : "Ya, tolak"}
          </button>
        </div>
      </dialog>
    </>
  );
}

export default function Admin() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (event: Event) => {
      if (!(event.target as Element).closest(".staffRail")) setMenuOpen(false);
    };
    const screen = window.matchMedia("(max-width: 900px)");
    const close = () => setMenuOpen(false);
    screen.addEventListener("change", close);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      screen.removeEventListener("change", close);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [menuOpen]);
  function dismissMenu() {
    setMenuOpen(false);
    menuToggle.current?.focus({ preventScroll: true });
  }
  const [downloading, setDownloading] = useState(false);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const [selectedApplication, setSelectedApplication] = useState<Row | null>(
    null,
  );
  useEffect(() => {
    if (selectedApplication) deleteDialog.current?.showModal();
  }, [selectedApplication]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [employee, selectEmployee] = useState(""),
    [branch, selectBranch] = useState(""),
    [from, setFrom] = useState(""),
    [until, setUntil] = useState("");
  const [d, set] = useState<Row | null>(null),
    [tab, select] = useState("Kinerja"),
    [msg, notify] = useState(""),
    [busy, wait] = useState(false),
    [query, search] = useState(""),
    [stage, filter] = useState(""),
    [job, position] = useState(""),
    [rev, refresh] = useState(0);
  function go(x: string) {
    if (menuOpen) dismissMenu();
    select(x);
    setFilterOpen(false);
    notify("");
    search("");
    filter("");
    position("");
    window.scrollTo(0, 0);
  }
  async function read() {
    const data = await post("read");
    set(data);
  }
  useEffect(() => {
    read().catch(() => set({}));
  }, []);
  useEffect(() => {
    if (
      msg !== "Perubahan tersimpan" &&
      msg !== "Lamaran berhasil dihapus" &&
      !msg.endsWith("Email diterima server SMTP.")
    )
      return;
    const timer = window.setTimeout(() => notify(""), 3200);
    return () => window.clearTimeout(timer);
  }, [msg]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const submitter = (e.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const form = e.currentTarget,
      action =
        submitter?.name === "resendStage"
          ? "resendStage"
          : form.dataset.action!,
      f = new FormData(form);
    if (action === "application" && f.get("status") === "Ditolak") {
      const a = d?.apps.find((item: Row) => item.id === f.get("id"));
      if (a?.status !== "Ditolak" && submitter?.name !== "confirmReject") {
        form
          .querySelector<HTMLDialogElement>(".rejectApplication")
          ?.showModal();
        return;
      }
    }
    if (action === "user" && f.get("id")) {
      const account = d?.users.find((item: Row) => item.id === f.get("id"));
      if (
        account &&
        !account.disabled &&
        !window.confirm(
          "Nonaktifkan akun " +
            account.name +
            "? Pengguna ini akan kehilangan akses ke portal staf.",
        )
      )
        return;
    }
    const errorBox = form.querySelector<HTMLElement>(".editorError");
    if (errorBox) errorBox.textContent = "";
    form.setAttribute("aria-busy", "true");
    wait(true);
    notify("");
    try {
      const result = await post(action, f);
      const mailMessage =
        result.emailSent === false
          ? "Email belum terkirim. " + result.emailError
          : result.emailSent
            ? "Email diterima server SMTP."
            : "";
      if (action === "resendStage") {
        notify(mailMessage);
        return;
      }
      if (action === "logout") {
        location.reload();
        return;
      }
      await read();
      form.closest("dialog")?.close();
      if (action === "deleteApplication") {
        notify("Lamaran berhasil dihapus");
        return;
      }
      if (action !== "login") {
        notify(
          mailMessage
            ? "Perubahan tersimpan. " + mailMessage
            : "Perubahan tersimpan",
        );
        if (!f.get("id")) form.reset();
        refresh((x) => x + 1);
      }
    } catch (err: any) {
      form
        .querySelector<HTMLDialogElement>(".rejectApplication[open]")
        ?.close();
      if (action === "deleteApplication") deleteDialog.current?.close();
      const maps = form.querySelector<HTMLTextAreaElement>(
        "textarea[name=maps]",
      );
      if (maps && err.message.includes("Google Maps")) {
        maps.setCustomValidity(err.message);
        maps.reportValidity();
        maps.setCustomValidity("");
      } else if (errorBox) {
        errorBox.textContent = err.message;
        errorBox.scrollIntoView({ block: "nearest" });
      } else notify(err.message);
    } finally {
      form.removeAttribute("aria-busy");
      wait(false);
    }
  }
  async function file(id: string, kind: string) {
    if (downloading) return;
    setDownloading(true);
    try {
      const f = new FormData();
      f.set("id", id);
      f.set("kind", kind);
      const r = await post("file", f);
      if (r.url) location.href = r.url;
      else
        download(
          new Blob([Uint8Array.from(atob(r.bytes), (c) => c.charCodeAt(0))]),
          r.name,
        );
    } catch (e: any) {
      notify(e.message);
    } finally {
      setDownloading(false);
    }
  }
  function field(
    name: string,
    label: string,
    data: Row = {},
    type: string | string[] = "text",
    required = false,
  ) {
    const props = { name, required, defaultValue: data[name] ?? "" };
    return (
      <StaffField key={name} title={label} required={required}>
        {Array.isArray(type) ? (
          <StaffSelect {...props}>
            {type.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </StaffSelect>
        ) : type === "area" ? (
          <textarea {...props} />
        ) : (
          <input
            {...props}
            type={type}
            min={type === "number" && name !== "profit" ? 0 : undefined}
            maxLength={3000}
          />
        )}
      </StaffField>
    );
  }
  const hidden = (id: string) => <input type="hidden" name="id" value={id} />;
  const button = (label = "Simpan") => <SaveButton busy={busy} label={label} />;
  const info = msg && (
    <div
      className={tab === "Lamaran" ? "flash applicationFlash" : "flash"}
      role="status"
    >
      {msg}
      <button aria-label="Tutup notifikasi" onClick={() => notify("")}>
        <X size={18} />
      </button>
    </div>
  );
  if (!d) return <Loading />;
  if (!d.me)
    return (
      <main className="login">
        {busy && <Progress label="Memeriksa akun" />}
        <div className="loginPanel">
          <section aria-labelledby="login-title">
            <Logo />
            <h1 id="login-title">Portal Staf</h1>
            <p>Masuk dengan akun Era Cellular Anda.</p>
            <form data-action="login" onSubmit={submit}>
              <div>
                <label htmlFor="staff-email">
                  Alamat email <span className="required">*</span>
                </label>
                <div className="loginField">
                  <Mail size={19} aria-hidden />
                  <input
                    id="staff-email"
                    aria-describedby="loginEmailError"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="nama@perusahaan.com"
                    required
                  />
                </div>
                <small id="loginEmailError" role="alert">
                  Masukkan alamat email yang lengkap.
                </small>
              </div>
              <div>
                <label htmlFor="staff-password">
                  Kata sandi <span className="required">*</span>
                </label>
                <div className="loginField">
                  <LockKeyhole size={19} aria-hidden />
                  <input
                    id="staff-password"
                    aria-describedby="loginPasswordError"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <small id="loginPasswordError" role="alert">
                  Masukkan kata sandi Anda.
                </small>
              </div>
              {msg && <div role="alert">{msg}</div>}
              <button type="submit" className="btn" disabled={busy}>
                {busy ? (
                  <>
                    <span className="eraSpinner" aria-hidden />
                    Memeriksa akun…
                  </>
                ) : (
                  <>
                    Masuk <ArrowRight aria-hidden />
                  </>
                )}
              </button>
            </form>
            <a className="loginBack" href="/">
              <ArrowLeft size={16} aria-hidden />
              Kembali ke beranda
            </a>
          </section>
        </div>
      </main>
    );

  const owner = d.me.role === "Owner";
  const menus = (Object.keys(sections) as (keyof typeof sections)[]).filter(
    (name) => owner || name !== "Pengguna",
  );
  const reports: Row[] = d.reports.filter(
    (r: Row) =>
      (!branch || branch === r.branch) &&
      (!from || r.served.slice(0, 10) >= from) &&
      (!until || r.served.slice(0, 10) <= until),
  );
  const counts = new Map<string, number>();
  for (const r of reports) {
    const name = r.employee.toLocaleLowerCase("id-ID");
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const scopedReports = reports.filter(
    (r) => !employee || employee === r.employee.toLocaleLowerCase("id-ID"),
  );
  const visible = scopedReports.filter((r) => !stage || r.status === stage);
  const match = (r: Row) =>
    [r.name, r.phone, r.id, r.device, r.application]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase());
  const applicants = d.apps?.filter(
    (a: Row) =>
      match(a) && (!job || a.job === job) && (!stage || a.status === stage),
  );
  const filters = (list: string[]) => (
    <div className="actions">
      <SearchField
        value={query}
        change={search}
        label="Cari nama, nomor, atau kode"
      />
      <StaffSelect
        aria-label="Filter status"
        value={stage}
        onChange={(e) => filter(e.target.value)}
      >
        <option value="">Semua status</option>
        {list.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </StaffSelect>
    </div>
  );
  const filtered = !!(branch || from || until || employee || stage);
  function resetFilters() {
    selectBranch("");
    setFrom("");
    setUntil("");
    selectEmployee("");
    filter("");
  }
  return (
    <div className="admin">
      {(busy || downloading) && (
        <Progress
          label={downloading ? "Menyiapkan berkas" : "Memproses permintaan"}
        />
      )}
      <aside
        className="staffRail"
        onKeyDown={(e) => {
          if (menuOpen && e.key === "Escape") dismissMenu();
        }}
      >
        <div className="staffBrand">
          <Logo />
          <button
            type="button"
            className="staffToggle"
            ref={menuToggle}
            aria-expanded={menuOpen}
            aria-controls="staffMenu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
            {menuOpen ? "Tutup" : "Menu"}
          </button>
        </div>
        <div id="staffMenu" className={menuOpen ? "expanded" : ""}>
          <div role="navigation" aria-label="Portal staf">
            {menus.map((x) => {
              const Icon = sections[x];
              return (
                <div key={x}>
                  {x === "Kinerja" && <p>Operasional</p>}
                  {x === "Lowongan" && <p>Rekrutmen</p>}
                  {x === "Pengguna" && <p>Pengaturan</p>}
                  <button
                    aria-current={x === tab ? "page" : undefined}
                    onClick={() => go(x)}
                  >
                    <Icon size={19} aria-hidden />
                    {x}
                  </button>
                </div>
              );
            })}
          </div>
          <form data-action="logout" onSubmit={submit}>
            <UserRound size={19} aria-hidden />
            <div>
              <strong>{d.me.name}</strong>
              <small>{d.me.role}</small>
            </div>
            <button aria-label="Keluar" title="Keluar" disabled={busy}>
              <LogOut size={19} />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </aside>
      <main className="staffContent" key={tab}>
        {info}
        <div className="staffTop">
          <div>
            <h2>{tab}</h2>
            <p>
              {
                (
                  {
                    Kinerja:
                      "Pantau laporan pelanggan dan tindak lanjut pelayanan.",
                    Produk: "Kelola produk dan layanan yang tampil di beranda.",
                    Cabang:
                      "Periksa alamat dan petunjuk arah untuk setiap cabang.",
                    Ulasan:
                      "Tinjau penilaian pelanggan dan kelola ulasan yang tampil di situs.",
                    Lowongan:
                      "Kelola posisi, batas lamaran, dan publikasi lowongan.",
                    Lamaran:
                      "Pantau berkas pelamar, jadwal, dan hasil seleksi.",
                    Pengguna: "Kelola akun dan akses portal staf.",
                  } as Row
                )[tab]
              }
            </p>
          </div>
          <a href="/" target="_blank" rel="noopener">
            Lihat situs <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
        {tab === "Kinerja" && (
          <>
            <section className="reportPanel" aria-label="Ringkasan laporan">
              <div className="reportTools">
                <div
                  className="staffStats"
                  role="group"
                  aria-label="Filter status laporan"
                >
                  {["", ...reportStages].map((status) => (
                    <button
                      type="button"
                      key={status}
                      aria-pressed={stage === status}
                      onClick={() => filter(stage === status ? "" : status)}
                    >
                      {status || "Semua"}{" "}
                      <strong>
                        {status
                          ? scopedReports.filter((r) => r.status === status)
                              .length
                          : scopedReports.length}
                      </strong>
                    </button>
                  ))}
                </div>
                <div className="staffFilterBar">
                  <button
                    aria-expanded={filterOpen}
                    aria-controls="reportFilters"
                    onClick={() => setFilterOpen(!filterOpen)}
                  >
                    <SlidersHorizontal size={16} /> Filter
                  </button>
                  {!!visible.length && (
                    <button
                      className="btn outline"
                      onClick={() =>
                        csv(
                          "kinerja",
                          visible.map((r) => ({
                            Cabang: r.branch || "",
                            "Nama karyawan": r.employee,
                            "Waktu pelayanan WIB": r.served.replace("T", " "),
                            Keluhan: r.complaint,
                            Status: r.status,
                            Catatan: r.note,
                            Diterima: date(r.time),
                          })),
                        )
                      }
                    >
                      <Download size={16} /> <span>Unduh</span> CSV
                    </button>
                  )}
                </div>
              </div>
              <div className="reportReset">
                {(branch || from || until || employee) && (
                  <button onClick={resetFilters}>Atur ulang filter</button>
                )}
              </div>
              <div id="reportFilters" hidden={!filterOpen}>
                <p>Waktu pelayanan dalam WIB</p>
                <div className="gridform">
                  <label>
                    Cabang
                    <StaffSelect
                      value={branch}
                      onChange={(e) => {
                        selectBranch(e.target.value);
                        selectEmployee("");
                      }}
                    >
                      <option value="">Semua cabang</option>
                      {Array.from(
                        new Set<string>(
                          d.reports.map((r: Row) => r.branch).filter(Boolean),
                        ),
                      )
                        .sort()
                        .map((name) => (
                          <option key={name}>{name}</option>
                        ))}
                    </StaffSelect>
                  </label>
                  <label>
                    Dari tanggal
                    <input
                      type="date"
                      value={from}
                      max={until}
                      onChange={(e) => setFrom(e.target.value)}
                    />
                  </label>
                  <label>
                    Sampai tanggal
                    <input
                      type="date"
                      value={until}
                      min={from}
                      onChange={(e) => setUntil(e.target.value)}
                    />
                  </label>
                  <label>
                    Karyawan
                    <StaffSelect
                      value={employee}
                      onChange={(e) => selectEmployee(e.target.value)}
                    >
                      <option value="">Semua karyawan</option>
                      {employee && !counts.has(employee) && (
                        <option>{employee}</option>
                      )}
                      {Array.from(counts).map(([name, count]) => (
                        <option key={name} value={name}>
                          {person(name)} ({count})
                        </option>
                      ))}
                    </StaffSelect>
                  </label>
                  <label>
                    Status
                    <StaffSelect
                      value={stage}
                      onChange={(e) => filter(e.target.value)}
                    >
                      <option value="">Semua status</option>
                      {reportStages.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </StaffSelect>
                  </label>
                </div>
              </div>
            </section>
            {!visible.length && (
              <article className="staffEmpty">
                <Inbox size={32} />
                <h3>
                  {filtered
                    ? "Tidak ada laporan yang sesuai"
                    : "Belum ada laporan"}
                </h3>
                <p>
                  {filtered
                    ? "Coba ubah filter atau rentang tanggal."
                    : "Keluhan pelanggan akan muncul di sini."}
                </p>
              </article>
            )}
            {visible.map((r) => (
              <article className="staffReport" key={r.id}>
                <div className="staffRow">
                  <h3>{person(r.employee)}</h3>
                  <Status value={r.status} />
                </div>
                <p className="reportMeta">
                  {r.branch && (
                    <span>
                      <MapPin size={15} aria-hidden />
                      {r.branch}
                    </span>
                  )}
                  <span>
                    <Clock3 size={15} aria-hidden />
                    {displayDate(r.served.slice(0, 10))} pukul{" "}
                    {r.served.slice(11, 16)} WIB
                  </span>
                </p>
                <div className="whitespace-pre-line">{r.complaint}</div>
                <details>
                  <summary>Tindak lanjut</summary>
                  {r.whatsapp && (
                    <p className="reportContact">
                      WhatsApp pelanggan <b>+{r.whatsapp}</b>
                    </p>
                  )}
                  <form data-action="followup" onSubmit={submit}>
                    {hidden(r.id)}
                    {field("status", "Status", r, reportStages)}
                    {field("note", "Catatan tindak lanjut", r, "area")}
                    {button()}
                  </form>
                </details>
              </article>
            ))}
          </>
        )}
        {["Produk", "Cabang", "Lowongan", "Ulasan"].includes(tab) && (
          <Directory
            tab={tab}
            data={d}
            busy={busy}
            submit={submit}
            openApplicants={(id) => {
              go("Lamaran");
              position(id);
            }}
          />
        )}
        {tab === "Lamaran" && (
          <>
            <div className="staffApplicants">
              {filters(pipeline)}
              <StaffSelect
                aria-label="Filter posisi"
                value={job}
                onChange={(e) => position(e.target.value)}
              >
                <option value="">Semua posisi</option>
                {d.jobs.map((j: Row) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </StaffSelect>
            </div>
            <div className="applicantCount">
              <span role="status">
                {applicants.length === d.apps.length
                  ? applicants.length
                  : applicants.length + " dari " + d.apps.length}{" "}
                lamaran
              </span>
              {(query || stage || job) && (
                <button
                  onClick={() => {
                    search("");
                    filter("");
                    position("");
                  }}
                >
                  Atur ulang filter
                </button>
              )}
              <button
                className="btn outline applicantExport"
                disabled={!applicants.length}
                title="Ekspor hasil pencarian dan filter"
                onClick={() =>
                  csv(
                    "Lamaran Era Cellular " + day(),
                    applicationRows(applicants),
                  )
                }
              >
                <Download size={16} />
                Unduh CSV
              </button>
            </div>
            {!applicants.length && (
              <article className="staffEmpty">
                <Files size={32} aria-hidden />
                <h3>
                  {d.apps.length
                    ? "Tidak ada lamaran yang sesuai"
                    : "Belum ada lamaran"}
                </h3>
                <p>
                  {d.apps.length
                    ? "Coba cari nama lain atau atur ulang filter."
                    : "Lamaran yang dikirim melalui halaman Karier akan muncul di sini. Periksa lowongan yang sedang dibuka."}
                </p>
                {!d.apps.length && (
                  <button
                    className="btn outline"
                    onClick={() => go("Lowongan")}
                  >
                    Lihat lowongan <ArrowRight size={16} />
                  </button>
                )}
              </article>
            )}
            <dialog
              ref={deleteDialog}
              onCancel={(e) => {
                if (busy) e.preventDefault();
              }}
              className="deleteApplication"
              aria-labelledby="deleteTitle"
              aria-describedby="deleteDescription"
              onClose={() => setSelectedApplication(null)}
            >
              <h3 id="deleteTitle">Hapus lamaran?</h3>
              {selectedApplication && (
                <>
                  <p className="deleteIdentity">
                    <strong>{selectedApplication.name}</strong>
                    <br />
                    {selectedApplication.position}
                    <br />
                    {selectedApplication.application}
                  </p>
                  <p id="deleteDescription">
                    Data pelamar, CV, foto, dan riwayat seleksi akan dihapus
                    permanen. Kode lamaran tidak bisa digunakan lagi.
                  </p>
                  <form data-action="deleteApplication" onSubmit={submit}>
                    {hidden(selectedApplication.id)}
                    <button
                      className="btn outline"
                      type="button"
                      disabled={busy}
                      onClick={() => deleteDialog.current?.close()}
                    >
                      Batal
                    </button>
                    <button
                      className="btn danger"
                      disabled={busy}
                      type="submit"
                    >
                      <span className="eraSpinner" aria-hidden />
                      Ya, hapus
                    </button>
                  </form>
                </>
              )}
            </dialog>
            {applicants.map((a: Row) => (
              <details className="applicantRow" key={a.id}>
                <summary>
                  <span className="applicantIdentity">
                    <strong>{person(a.name)}</strong>
                    <span>{a.position}</span>
                  </span>
                  <time dateTime={new Date(a.time).toISOString()}>
                    {new Date(a.time).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Jakarta",
                    })}
                  </time>
                  <span className="applicantStage">
                    <Status value={a.status} />
                    {a.removeAfter && a.removeAfter < Date.now() ? (
                      <span>Perlu dihapus</span>
                    ) : null}
                  </span>
                </summary>
                <div className="applicantBody">
                  {a.photo && <ApplicantPhoto candidate={a} />}
                  <dl className="applicantInfo">
                    <div>
                      <dt>Kode lamaran</dt>
                      <dd>{a.application}</dd>
                    </div>
                    <div>
                      <dt>Waktu pendaftaran</dt>
                      <dd>{date(a.time)} WIB</dd>
                    </div>
                    {Object.keys(labels)
                      .filter((k) => k !== "name" && a[k])
                      .map((k) => (
                        <div key={k}>
                          <dt>{labels[k]}</dt>
                          <dd>
                            {k === "birth" && /^\d{4}-\d\d-\d\d$/.test(a[k])
                              ? displayDate(a[k])
                              : k === "salary" && /^\d+$/.test(a[k])
                                ? "Rp " + BigInt(a[k]).toLocaleString("id-ID")
                                : a[k]}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </div>
                <div className="actions">
                  {["cv", "photo"].map(
                    (k) =>
                      a[k] && (
                        <button
                          key={k}
                          disabled={downloading}
                          className="btn outline"
                          onClick={() => file(a.id, k)}
                        >
                          Unduh {k === "cv" ? "CV" : "foto"}
                        </button>
                      ),
                  )}
                </div>
                <form key={rev} data-action="application" onSubmit={submit}>
                  {hidden(a.id)}
                  <SelectionStage candidate={a} busy={busy} />
                </form>
                {a.changes?.map((x: Row) => (
                  <p key={x.time}>
                    {date(x.time)}, {x.by}, {x.status}
                  </p>
                ))}
                <button
                  className="removeApplicant"
                  type="button"
                  disabled={busy || downloading}
                  onClick={() => {
                    setSelectedApplication(a);
                  }}
                >
                  <Trash2 size={16} aria-hidden /> Hapus lamaran
                </button>
              </details>
            ))}
          </>
        )}
        {tab === "Pengguna" && (
          <>
            <details>
              <summary>
                <Plus size={18} />
                Tambah pengguna
              </summary>
              <form data-action="user" onSubmit={submit}>
                {field("name", "Nama", {}, "text", true)}
                {field("email", "Email", {}, "email", true)}
                {field(
                  "password",
                  "Kata sandi minimal 10 karakter",
                  {},
                  "password",
                  true,
                )}
                {field("role", "Peran", {}, ["Admin", "Owner"])}
                {button("Tambah pengguna")}
              </form>
            </details>
            {d.users.map((x: Row) => (
              <form
                className="line"
                key={x.id}
                data-action="user"
                onSubmit={submit}
              >
                {hidden(x.id)}
                <div>
                  <strong>{x.name}</strong>
                  <p>{x.email}</p>
                </div>
                <span>
                  {x.role}
                  {x.disabled && " (nonaktif)"}
                </span>
                {x.id !== d.me.id &&
                  x.id !== "owner" &&
                  button(x.disabled ? "Aktifkan" : "Nonaktifkan")}
              </form>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
