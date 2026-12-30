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
  pipeline,
  Row,
  reportStages,
  displayDate,
  workType,
} from "../../lib/data";
import { post, Logo } from "../ui";
import { csv, download } from "./report";
import "./admin.css";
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
  ChevronDown,
  Clock3,
  CircleCheck,
  ClipboardList,
  Plus,
  ArrowUpRight,
  Check,
  Search,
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

function StaffSelect(props: React.ComponentProps<"select">) {
  return (
    <span className="staffSelect">
      <select {...props} />
      <ChevronDown size={17} strokeWidth={2.1} aria-hidden />
    </span>
  );
}
const date = (n: number) =>
  new Date(n).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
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
function SelectionStage({ candidate }: { candidate: Row }) {
  const [stage, setStage] = useState(candidate.status);
  return (
    <>
      <label>
        Tahap yang dilihat pelamar
        <StaffSelect
          name="status"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
        >
          {pipeline.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </StaffSelect>
      </label>
      {(["Interview", "Training"] as const).map((item) => {
        const name = item.toLowerCase();
        return (
          <label key={item} hidden={stage !== item}>
            {item === "Interview" ? "Jadwal wawancara" : "Jadwal pelatihan"}{" "}
            (WIB)
            <input
              name={name}
              type="datetime-local"
              defaultValue={candidate[name] || ""}
              disabled={stage !== item}
            />
          </label>
        );
      })}
      {(stage === "Interview" || stage === "Training") && (
        <p style={{ gridColumn: "1 / -1" }}>
          Perubahan tahap atau jadwal akan dikirim ke email pelamar saat
          disimpan. Catatan internal tetap privat.
        </p>
      )}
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
      msg !== "Perubahan tersimpan. Email terkirim."
    )
      return;
    const timer = window.setTimeout(() => notify(""), 3200);
    return () => window.clearTimeout(timer);
  }, [msg]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget,
      action = form.dataset.action!,
      f = new FormData(form);
    form.setAttribute("aria-busy", "true");
    if (action === "deleteApplication") deleteDialog.current?.close();
    wait(true);
    notify("");
    try {
      const result = await post(action, f);
      if (action === "logout") {
        location.reload();
        return;
      }
      await read();
      if (action === "deleteApplication") {
        notify("Lamaran berhasil dihapus");
        return;
      }
      if (action !== "login") {
        notify(
          result.emailSent === false
            ? "Perubahan tersimpan. Email belum terkirim. Periksa konfigurasi SMTP."
            : result.emailSent
              ? "Perubahan tersimpan. Email terkirim."
              : "Perubahan tersimpan",
        );
        if (!f.get("id")) form.reset();
        refresh((x) => x + 1);
      }
    } catch (err: any) {
      notify(err.message);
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
      <label key={name}>
        {label}
        {required ? " *" : ""}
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
      </label>
    );
  }
  const hidden = (id: string) => <input type="hidden" name="id" value={id} />;
  const button = (x = "Simpan") => (
    <button
      className={x === "Nonaktifkan" ? "btn outline" : "btn"}
      disabled={busy}
    >
      <span className="eraSpinner" aria-hidden />
      {x.startsWith("Simpan") && <Check size={17} aria-hidden />}
      {x}
    </button>
  );
  const info = msg && (
    <div className="flash" role="status">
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
        <section aria-labelledby="login-title">
          <Logo />
          <h1 id="login-title">Portal Staf</h1>
          <p>Masuk dengan akun Era Cellular Anda.</p>
          <form data-action="login" onSubmit={submit}>
            <div>
              <label htmlFor="staff-email">Alamat email</label>
              <div className="loginField">
                <Mail size={19} aria-hidden />
                <input
                  id="staff-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Masukkan email"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="staff-password">Kata sandi</label>
              <div className="loginField">
                <LockKeyhole size={19} aria-hidden />
                <input
                  id="staff-password"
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
      <div className="staffSearch">
        <Search size={18} aria-hidden />
        <input
          type="search"
          aria-label="Cari lamaran berdasarkan nama, nomor, atau kode"
          placeholder="Cari…"
          title="Cari berdasarkan nama, nomor WhatsApp, atau kode lamaran"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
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
  function vacancy(j: Row) {
    return (
      <form className="gridform" data-action="job" onSubmit={submit}>
        {hidden(j.id || "")}
        {field("title", "Posisi", j, "text", true)}
        {field("location", "Penempatan", j, "text", true)}
        {field("type", "Tipe", { ...j, type: workType(j.type) }, [
          "Penuh waktu",
          "Paruh waktu",
          "Magang",
        ])}
        {field("status", "Publikasi", j, ["Tutup", "Aktif"])}
        {field("deadline", "Batas akhir", j, "date", true)}
        {field("hours", "Jam kerja", j)}
        {field("description", "Deskripsi", j, "area", true)}
        {field("requirements", "Kualifikasi", j, "area", true)}
        {field("tasks", "Tanggung jawab", j, "area")}
        {field("benefits", "Keuntungan", j, "area")}
        {field("steps", "Tahap seleksi", j, "area")}
        {button()}
      </form>
    );
  }

  function product(p: Row) {
    return (
      <form data-action="product" onSubmit={submit}>
        {hidden(p.id || "")}
        {field("title", "Nama produk", p, "text", true)}
        {field("description", "Deskripsi", p, "area", true)}
        {field("promo", "Harga atau promo (opsional)", p)}
        <label>
          <input type="checkbox" name="hidden" defaultChecked={p.hidden} />{" "}
          Sembunyikan dari beranda
        </label>
        {button()}
      </form>
    );
  }
  const knownBranches: Row[] = d.branches.filter((b: Row) => b.name);
  const nextBranch = d.branches.find((b: Row) => !b.name);
  function branchForm(b: Row) {
    return (
      <form data-action="branch" onSubmit={submit}>
        {hidden(b.id)}
        <label>
          Nama cabang
          <input required name="name" maxLength={120} defaultValue={b.name} />
        </label>
        <label>
          Alamat lengkap
          <textarea
            name="address"
            rows={2}
            maxLength={500}
            defaultValue={b.address}
          />
        </label>
        <label>
          Tautan Google Maps
          <input
            type="url"
            name="maps"
            defaultValue={b.maps}
            placeholder="https://maps.app.goo.gl/…"
          />
        </label>
        <label>
          <input
            name="hidden"
            type="checkbox"
            defaultChecked={!!b.name && b.hidden}
          />{" "}
          Simpan sebagai draf dan sembunyikan dari situs
        </label>
        {button(b.name ? "Simpan perubahan" : "Simpan cabang")}
      </form>
    );
  }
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
          <h2>{tab}</h2>
          <a href="/" target="_blank" rel="noopener">
            Lihat situs <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
        {tab === "Kinerja" && (
          <>
            <div
              className="staffStats"
              role="group"
              aria-label="Filter status laporan"
            >
              <button
                className="staffTotal"
                aria-pressed={!stage}
                onClick={() => filter("")}
              >
                <span>
                  <ChartNoAxesColumn size={18} aria-hidden />
                  Semua
                </span>
                <strong>{scopedReports.length}</strong>
              </button>
              {reportStages.map((status, i) => {
                const Icon = [ClipboardList, Clock3, CircleCheck][i];
                return (
                  <button
                    key={status}
                    aria-pressed={stage === status}
                    onClick={() => filter(stage === status ? "" : status)}
                  >
                    <span>
                      <Icon size={18} aria-hidden />
                      {status}
                    </span>
                    <strong>
                      {scopedReports.filter((r) => r.status === status).length}
                    </strong>
                  </button>
                );
              })}
            </div>
            <div className="reportTools">
              <h3>
                Laporan <span>({visible.length})</span>
              </h3>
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
              {filtered && (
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
                        {name} ({count})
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
              <article key={r.id}>
                <div className="staffRow">
                  <h3>{r.employee}</h3>
                  <strong data-status={r.status}>{r.status}</strong>
                </div>
                <p>
                  {r.branch && r.branch + ", "}
                  {displayDate(r.served.slice(0, 10))} pukul{" "}
                  {r.served.slice(11, 16)} WIB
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
        {tab === "Cabang" && (
          <>
            <p>
              {knownBranches.filter((b) => !b.hidden).length} dari{" "}
              {d.branches.length} cabang ditampilkan di situs.
            </p>
            {nextBranch && (
              <details key={"add" + nextBranch.id}>
                <summary>Tambah Cabang</summary>
                {branchForm(nextBranch)}
              </details>
            )}
            {knownBranches.map((b) => (
              <details key={b.id}>
                <summary>
                  <span>
                    {b.name}{" "}
                    <span className="staffState">
                      {b.hidden ? "(Draf)" : "(Terbit)"}
                    </span>
                  </span>
                </summary>
                {branchForm(b)}
              </details>
            ))}
          </>
        )}
        {tab === "Produk" && (
          <>
            <details>
              <summary>
                <Plus size={18} />
                Tambah produk
              </summary>
              {product({})}
            </details>
            {d.products.map((p: Row) => (
              <details key={p.id}>
                <summary>
                  {p.title}
                  {p.hidden ? " (disembunyikan)" : ""}
                </summary>
                {product(p)}
              </details>
            ))}
          </>
        )}
        {tab === "Ulasan" && (
          <>
            {!d.reviews.length && (
              <article className="staffEmpty">
                <Star size={30} />
                <h3>Belum ada ulasan</h3>
              </article>
            )}
            {d.reviews.map((r: Row) => (
              <article key={r.id}>
                <div className="staffRow">
                  <h3>{r.name}</h3>
                  <span
                    className="staffRating"
                    aria-label={r.rating + " dari 5 bintang"}
                    role="img"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={16}
                        fill={n <= r.rating ? "currentColor" : "none"}
                        aria-hidden
                      />
                    ))}
                  </span>
                </div>
                <p>{r.comment}</p>
                <form data-action="moderate" onSubmit={submit}>
                  {hidden(r.id)}
                  <span>{r.status}</span>
                  <input
                    type="hidden"
                    name="status"
                    value={r.status === "Terbit" ? "Disembunyikan" : "Terbit"}
                  />
                  <button className="btn outline" disabled={busy}>
                    <span className="eraSpinner" aria-hidden />
                    {r.status === "Terbit" ? (
                      <>
                        <EyeOff /> Sembunyikan
                      </>
                    ) : (
                      <>
                        <Eye /> Terbitkan
                      </>
                    )}
                  </button>
                </form>
              </article>
            ))}
          </>
        )}
        {tab === "Lowongan" && (
          <>
            <details>
              <summary>
                <Plus size={18} />
                Tambah lowongan
              </summary>
              {vacancy({})}
            </details>
            {d.jobs.map((j: Row) => (
              <details key={j.id}>
                <summary>
                  <span>
                    {j.title}
                    <span className="staffMeta">
                      {j.status}, batas lamaran {displayDate(j.deadline)}
                    </span>
                  </span>
                </summary>
                {vacancy(j)}
              </details>
            ))}
          </>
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
              <button
                className="btn outline"
                disabled={!applicants.length}
                title="Unduh hasil pencarian sebagai CSV"
                onClick={() =>
                  csv(
                    "lamaran",
                    applicants.map(({ changes, cv, photo, ...a }: Row) => a),
                  )
                }
              >
                <Download size={16} /> Unduh CSV
              </button>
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
            </div>
            {!applicants.length && (
              <article className="staffEmpty">
                <Files size={30} />
                <h3>
                  {d.apps.length
                    ? "Tidak ada lamaran yang sesuai"
                    : "Belum ada lamaran"}
                </h3>
              </article>
            )}
            <dialog
              ref={deleteDialog}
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
                      onClick={() => deleteDialog.current?.close()}
                    >
                      Batal
                    </button>
                    <button className="btn" disabled={busy} type="submit">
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
                    <strong>{a.name}</strong>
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
                  <span className="applicantStage" data-status={a.status}>
                    {a.status}
                    {a.removeAfter && a.removeAfter < Date.now() ? (
                      <span>Perlu dihapus</span>
                    ) : null}
                  </span>
                </summary>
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
                        <dd>{a[k]}</dd>
                      </div>
                    ))}
                </dl>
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
                  <SelectionStage candidate={a} />
                  {field("note", "Catatan internal", a, "area")}
                  {button()}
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
