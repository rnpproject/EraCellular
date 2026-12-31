import { useState, useRef, useEffect, type FormEvent } from "react";
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  Package,
  Plus,
  CalendarDays,
  Users,
  BriefcaseBusiness,
  TriangleAlert,
  Smartphone,
  Wallet,
  Headphones,
  Ticket,
  Landmark,
  Wrench,
  X,
  Star,
  Eye,
  EyeOff,
} from "lucide-react";
import { active, Row, workType } from "../../lib/data";
import {
  SearchField,
  StaffField,
  StaffSelect,
  Status,
  SaveButton,
  shortDate,
  price,
  person,
} from "./controls";

const productIcons = {
  data: Smartphone,
  wallet: Wallet,
  accessories: Headphones,
  voucher: Ticket,
  bank: Landmark,
  repair: Wrench,
};
type Props = {
  tab: string;
  data: Row;
  busy: boolean;
  submit: (e: FormEvent<HTMLFormElement>) => void;
  openApplicants: (job: string) => void;
};
const jobStatus = (j: Row) =>
  active(j) ? "Aktif" : j.status === "Aktif" ? "Berakhir" : "Tutup";
const finishDate = (j: Row) =>
  shortDate(Date.parse(j.deadline + "T12:00:00+07:00"));
function Editor({
  tab,
  row,
  busy,
  submit,
  close,
}: Pick<Props, "tab" | "busy" | "submit"> & { row: Row; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [promo, setPromo] = useState(row.promo || "");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const product = tab === "Produk",
    branch = tab === "Cabang";
  const action = product ? "product" : branch ? "branch" : "job";
  const adding = !row.id || (branch && !row.name);
  function input(
    name: string,
    title: string,
    required = false,
    rows = 0,
    maxLength = 3000,
    help?: string,
  ) {
    const props = { name, required, maxLength, defaultValue: row[name] ?? "" };
    return (
      <StaffField
        title={title}
        required={required}
        help={name === "promo" && price(promo) !== promo ? price(promo) : help}
      >
        {rows ? (
          <textarea
            {...props}
            rows={rows}
            placeholder={
              name === "maps" ? "https://maps.app.goo.gl/…" : undefined
            }
            spellCheck={name === "maps" ? false : undefined}
            inputMode={name === "maps" ? "url" : undefined}
            onInput={
              name === "maps"
                ? (e) => {
                    const value = e.currentTarget.value.trim();
                    e.currentTarget.setCustomValidity(
                      !value ||
                        (URL.canParse(value) &&
                          new URL(value).protocol === "https:")
                        ? ""
                        : "Gunakan tautan Google Maps lengkap yang diawali https://",
                    );
                  }
                : undefined
            }
          />
        ) : (
          <input
            {...props}
            type={name === "deadline" ? "date" : "text"}
            onChange={
              name === "promo"
                ? (e) => setPromo(e.currentTarget.value)
                : undefined
            }
          />
        )}
      </StaffField>
    );
  }
  return (
    <dialog
      className="staffEditor"
      aria-labelledby="editorTitle"
      ref={dialog}
      onClose={close}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
    >
      <div className="editorHeader">
        <h3 id="editorTitle">
          {adding ? "Tambah" : "Edit"} {tab.toLowerCase()}
        </h3>
        <button
          aria-label="Tutup"
          onClick={() => dialog.current?.close()}
          disabled={busy}
        >
          <X size={20} />
        </button>
      </div>
      <form data-action={action} onSubmit={submit}>
        <input type="hidden" name="id" value={row.id || ""} />
        {product ? (
          <>
            <fieldset>
              <legend>Informasi katalog</legend>
              {input(
                "title",
                "Nama produk atau layanan",
                true,
                0,
                80,
                "Nama ini menjadi judul di daftar produk dan layanan.",
              )}
              {input("description", "Deskripsi", true, 3, 500)}
            </fieldset>
            <fieldset>
              <legend>Harga dan publikasi</legend>
              {input(
                "promo",
                "Harga atau promo",
                false,
                0,
                100,
                "Isi nominal rupiah atau teks promo. Kosongkan jika tidak ada.",
              )}
              <label className="staffCheck">
                <input
                  type="checkbox"
                  name="hidden"
                  defaultChecked={row.hidden}
                />
                Sembunyikan dari beranda
              </label>
            </fieldset>
          </>
        ) : branch ? (
          <>
            {input("name", "Nama cabang", true, 0, 120)}
            {input("address", "Alamat lengkap", false, 3, 500)}
            {input(
              "maps",
              "Tautan Google Maps",
              false,
              2,
              3000,
              "Isi alamat atau tautan Google Maps sebelum menerbitkan cabang.",
            )}
            <label className="staffCheck">
              <input
                type="checkbox"
                name="hidden"
                defaultChecked={!!row.name && row.hidden}
              />
              Simpan sebagai draf dan sembunyikan dari situs
            </label>
          </>
        ) : (
          <>
            <fieldset>
              <legend>Informasi posisi</legend>
              <div className="editorGrid">
                {input("title", "Posisi", true)}
                {input("location", "Penempatan", true)}
                <StaffField title="Tipe kerja" required>
                  <StaffSelect
                    name="type"
                    required
                    defaultValue={workType(row.type) || "Penuh waktu"}
                  >
                    {["Penuh waktu", "Paruh waktu", "Magang"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </StaffSelect>
                </StaffField>
                {input("hours", "Jam kerja")}
              </div>
            </fieldset>
            <fieldset>
              <legend>Rincian pekerjaan</legend>
              {input("description", "Deskripsi", true, 3)}
              {input("requirements", "Kualifikasi", true, 3)}
              {input("tasks", "Tanggung jawab", false, 3)}
              {input("benefits", "Keuntungan", false, 2)}
              {input("steps", "Tahap seleksi", false, 2)}
            </fieldset>
            <fieldset>
              <legend>Publikasi</legend>
              <div className="editorGrid">
                <StaffField title="Status" required>
                  <StaffSelect
                    name="status"
                    required
                    defaultValue={row.status || "Tutup"}
                  >
                    <option>Tutup</option>
                    <option>Aktif</option>
                  </StaffSelect>
                </StaffField>
                {input("deadline", "Batas akhir lamaran", true)}
              </div>
            </fieldset>
          </>
        )}
        <div className="editorFooter">
          <div role="alert" className="editorError" />
          <button
            type="button"
            className="btn outline"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Batal
          </button>
          <SaveButton
            busy={busy}
            label={adding ? "Simpan" : "Simpan perubahan"}
          />
        </div>
      </form>
    </dialog>
  );
}

export function Directory({ tab, data, busy, submit, openApplicants }: Props) {
  const [query, search] = useState(""),
    [stage, filter] = useState(""),
    [editing, edit] = useState<Row | null>(null);
  const products = tab === "Produk",
    branches = tab === "Cabang",
    jobs = tab === "Lowongan",
    reviews = tab === "Ulasan";
  const list: Row[] = products
    ? data.products
    : branches
      ? data.branches.filter((b: Row) => b.name)
      : jobs
        ? data.jobs
        : data.reviews;
  const newItem = branches
    ? data.branches.find((b: Row) => !b.name)
    : reviews
      ? null
      : {};
  const statuses = jobs
    ? ["Aktif", "Berakhir", "Tutup"]
    : reviews
      ? ["Terbit", "Menunggu", "Disembunyikan"]
      : ["Tayang", "Draf"];
  const status = (item: Row) =>
    jobs
      ? jobStatus(item)
      : reviews
        ? item.status
        : item.hidden
          ? "Draf"
          : "Tayang";
  const visible = list.filter(
    (item) =>
      (!stage || status(item) === stage) &&
      [
        item.name,
        item.title,
        item.address,
        item.description,
        item.location,
        item.comment,
        item.promo,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const published = list.filter((item) => status(item) === statuses[0]);
  const pending = reviews
    ? list.filter((item) => item.status === "Menunggu").length
    : 0;
  const applicants = new Map<string, number>();
  if (jobs)
    for (const a of data.apps)
      applicants.set(a.job, (applicants.get(a.job) || 0) + 1);
  const label = tab.toLowerCase();
  const stats = reviews
    ? [
        [
          published.length
            ? (
                published.reduce((sum, r) => sum + Number(r.rating), 0) /
                published.length
              ).toLocaleString("id-ID", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })
            : "Belum ada",
          "Nilai ulasan terbit",
        ],
        [published.length, "Terbit"],
        [pending, "Menunggu"],
        [
          list.filter((r) => r.status === "Disembunyikan").length,
          "Disembunyikan",
        ],
      ]
    : jobs
      ? [
          [list.length, "Total lowongan"],
          [published.length, "Aktif"],
          [data.apps.length, "Lamaran masuk"],
        ]
      : [
          [list.length, branches ? "Total cabang" : "Produk dan layanan"],
          [published.length, "Tayang"],
          [list.length - published.length, "Draf"],
        ];
  return (
    <>
      <div className="staffMetrics">
        {stats.map(([n, title], i) => (
          <div key={title}>
            <span>{title}</span>
            <strong>
              {reviews && i === 0 && (
                <Star size={18} fill="currentColor" aria-hidden />
              )}
              {n}
            </strong>
          </div>
        ))}
      </div>
      <div className="directoryTools">
        <SearchField
          label={
            branches
              ? "Cari nama atau alamat"
              : reviews
                ? "Cari nama atau ulasan"
                : jobs
                  ? "Cari posisi atau penempatan"
                  : "Cari produk atau layanan"
          }
          value={query}
          change={search}
        />
        <StaffSelect
          value={stage}
          onChange={(e) => filter(e.target.value)}
          aria-label="Filter status"
        >
          <option value="">Semua status</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s} ({list.filter((r) => status(r) === s).length})
            </option>
          ))}
        </StaffSelect>
        {newItem && (
          <button className="btn" onClick={() => edit(newItem)}>
            <Plus size={18} />
            Tambah {label}
          </button>
        )}
      </div>
      {(query || stage) && (
        <div className="applicantCount">
          <span role="status">
            {visible.length} dari {list.length} {label}
          </span>
          <button
            onClick={() => {
              search("");
              filter("");
            }}
          >
            Atur ulang filter
          </button>
        </div>
      )}
      {!visible.length ? (
        <article className="staffEmpty">
          <h3>
            {list.length
              ? "Tidak ada " + label + " yang sesuai"
              : "Belum ada " + label}
          </h3>
          <p>
            {list.length
              ? "Ubah pencarian atau atur ulang filter."
              : reviews
                ? "Ulasan pelanggan akan tampil di sini setelah dikirim."
                : "Gunakan tombol tambah untuk membuat " + label + " pertama."}
          </p>
        </article>
      ) : reviews ? (
        <div className="reviewList">
          {visible.map((r) => (
            <article key={r.id} className="staffReview">
              <div className="staffRow">
                <h3>{person(r.name)}</h3>
                <Status value={r.status} />
              </div>
              <div className="reviewMeta">
                <span
                  className="staffRating"
                  role="img"
                  aria-label={r.rating + " dari 5 bintang"}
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
                {r.time && <time>{shortDate(r.time)}</time>}
              </div>
              <p>{r.comment}</p>
              <form data-action="moderate" onSubmit={submit}>
                <input type="hidden" name="id" value={r.id} />
                <input
                  type="hidden"
                  name="status"
                  value={r.status === "Terbit" ? "Disembunyikan" : "Terbit"}
                />
                <button
                  className={r.status === "Menunggu" ? "btn" : "btn outline"}
                  disabled={busy}
                >
                  <span className="eraSpinner" aria-hidden />
                  {r.status === "Terbit" ? (
                    <>
                      <EyeOff />
                      Sembunyikan
                    </>
                  ) : (
                    <>
                      <Eye />
                      Terbitkan
                    </>
                  )}
                </button>
              </form>
            </article>
          ))}
        </div>
      ) : (
        <div
          className={
            products && !list.some((item) => item.promo)
              ? "directoryList noPrices"
              : "directoryList"
          }
        >
          <div className="directoryHead" aria-hidden>
            <span>
              {branches
                ? "Cabang dan alamat"
                : jobs
                  ? "Posisi dan penempatan"
                  : "Produk dan layanan"}
            </span>
            <span>
              {branches
                ? "Lokasi"
                : jobs
                  ? "Batas lamaran"
                  : "Harga atau promo"}
            </span>
            <span>Status</span>
            <span />
          </div>
          {visible.map((r) => {
            const Icon = branches
              ? MapPin
              : jobs
                ? BriefcaseBusiness
                : productIcons[r.id] || Package;
            return (
              <div className="directoryItem" key={r.id}>
                <button
                  className="directoryRow"
                  aria-label={"Edit " + (r.name || r.title)}
                  aria-describedby={"info-" + r.id}
                  onClick={() => edit(r)}
                >
                  <span className="directoryName">
                    <Icon size={20} aria-hidden />
                    <span>
                      <strong>{r.name || r.title}</strong>
                      {branches ? (
                        r.address ? (
                          <small>{r.address}</small>
                        ) : (
                          <small className="incomplete">
                            <TriangleAlert size={14} />
                            Alamat belum diisi
                          </small>
                        )
                      ) : jobs ? (
                        <small>
                          {r.location}, {workType(r.type)}
                        </small>
                      ) : null}
                    </span>
                  </span>
                  <span className="directoryInfo">
                    {branches ? (
                      r.maps ? (
                        "Google Maps tersedia"
                      ) : (
                        "Tanpa tautan peta"
                      )
                    ) : jobs ? (
                      <>
                        <CalendarDays size={16} />
                        {finishDate(r)}
                      </>
                    ) : (
                      price(r.promo) || "Belum diisi"
                    )}
                  </span>
                  <Status id={"info-" + r.id} value={status(r)} />
                  <ChevronRight size={18} aria-hidden />
                </button>
                {jobs && (
                  <button
                    className="jobApplicants"
                    onClick={() => openApplicants(r.id)}
                  >
                    <Users size={16} />
                    {applicants.get(r.id) || 0} pelamar <ArrowRight size={16} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {editing && (
        <Editor
          tab={tab}
          row={editing}
          close={() => edit(null)}
          busy={busy}
          submit={submit}
        />
      )}
    </>
  );
}
