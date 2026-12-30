import { JobDetail } from "../job-detail";
import { ApplicationTracker } from "../application-tracker";
import { CustomerReviews } from "../customer-reviews";
import { Branches } from "../branches";
import { Catalog } from "../catalog";
import { cache } from "react";
import { notFound } from "next/navigation";
import { publicData } from "../../lib/store";
import {
  phone,
  Row,
  displayDate,
  workType,
  totalBranches,
  hours,
} from "../../lib/data";
import { Header, Logo, Floating, PublicForm } from "../ui";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Phone,
  MessagesSquare,
  Clock3,
  Star,
  PenLine,
  LockKeyhole,
} from "lucide-react";
export const dynamic = "force-dynamic";
const companyName = "PT Era Corp Digital";
const read = cache(publicData);
const titles: Row = {
  "": "Layanan Digital dan Servis Ponsel",
  karier: "Karier",
  "lacak-lamaran": "Lacak lamaran",
  laporan: "Pengaduan Pelayanan",
  ulasan: "Tulis Ulasan",
  "kebijakan-privasi": "Kebijakan Privasi",
};
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ bintang?: string }>;
};
async function load(params: Props["params"]) {
  const { jobs, items, reviews, branches } = await read(),
    [path = "", slug, extra] = (await params).path || [];
  const job = path === "karier" ? jobs.find((x) => x.slug === slug) : undefined;
  const title = slug
    ? job?.title
    : Object.hasOwn(titles, path)
      ? titles[path]
      : null;
  if (!title || extra) notFound();
  return { path, jobs, items, reviews, job, title, branches };
}
export async function generateMetadata({ params }: Props) {
  const { title, job } = await load(params);
  return {
    ...(title === titles["lacak-lamaran"]
      ? { robots: { index: false, follow: false } }
      : {}),
    title: title + " | Era Cellular & Era Flasher",
    description: job
      ? "Lowongan " +
        job.title +
        " di " +
        job.location +
        ". Pelajari kualifikasi dan ajukan lamaran melalui situs Era Cellular."
      : (
          {
            laporan:
              "Sampaikan keluhan terkait pelayanan di cabang Era Cellular langsung kepada pengelola.",
            ulasan:
              "Bagikan pengalaman Anda menggunakan produk dan layanan Era Cellular.",
            karier:
              "Temukan peluang kerja dan informasi rekrutmen di jaringan Era Cellular.",
            "kebijakan-privasi":
              "Informasi pengelolaan data pelanggan dan pelamar kerja Era Cellular.",
          } as Row
        )[(await params).path?.[0] || ""] ||
        "Era Cellular memiliki " +
          totalBranches +
          " cabang untuk kebutuhan pulsa, kuota, aksesori ponsel, isi saldo dan transfer antarbank. Servis Android dan iPhone tersedia melalui Era Flasher.",
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { path, jobs, items, reviews, job, title, branches } =
    await load(params);
  const initialRating =
    path === "ulasan" ? Number((await searchParams).bintang) : 0;
  return (
    <>
      <Header
        path={path}
        services={items.map(({ id, title }) => ({ id, title }))}
      />
      {!path ? (
        <main>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",

                "@type": "Organization",
                name: "Era Cellular",
                legalName: companyName,
                telephone: "+" + phone,
                department: branches.map((b) => ({
                  "@type": "LocalBusiness",
                  name: b.name,
                  address: b.address || undefined,
                  hasMap: b.maps || undefined,
                  openingHours: "Mo-Su 06:00-02:00",
                  ...(b.geo
                    ? {
                        geo: {
                          "@type": "GeoCoordinates",
                          ...b.geo,
                        },
                      }
                    : {}),
                })),
              }).replaceAll("<", "\\u003c"),
            }}
          />

          <div className="hero">
            <img
              className="heroPhoto"
              src="/etalase-aksesori.webp"
              alt="Etalase aksesori di dalam Era Cellular"
              fetchPriority="high"
            />
            <div className="wrap">
              <div className="intro">
                <div className="hours">
                  <Clock3 size={19} strokeWidth={2.2} />
                  <span>
                    Buka setiap hari, <strong>{hours}</strong>
                  </span>
                </div>

                <h1>
                  Layanan digital
                  <br />
                  <em>&amp; servis ponsel</em>
                </h1>
                <p>
                  Era Cellular menyediakan pulsa, paket data, aksesori ponsel,
                  dan layanan transaksi digital di {totalBranches} cabang.
                  Teknisi Era Flasher menangani perbaikan ponsel Android dan
                  iPhone.
                </p>
                <div className="actions">
                  {!!items.length && (
                    <a className="btn" href="#produk">
                      Lihat Layanan <ArrowDown />
                    </a>
                  )}
                  <a className="plain" href="#ulasan">
                    <MessagesSquare />
                    Ulasan Pelanggan
                  </a>
                </div>
              </div>
            </div>
          </div>
          <div className="wrap">
            <Catalog items={items} />
          </div>
          <Branches branches={branches} />
          <section
            id="ulasan"
            className="reviews"
            aria-labelledby="reviews-title"
          >
            <div className="wrap">
              <h2 id="reviews-title">Ulasan pelanggan</h2>
              {reviews.length > 0 && <CustomerReviews reviews={reviews} />}
              <div className="rateStore">
                <p id="rating-question">
                  Bagaimana pengalaman Anda di Era Cellular?
                </p>
                <div
                  className="pickStars"
                  role="group"
                  aria-labelledby="rating-question"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <a
                      key={n}
                      aria-label={"Beri " + n + " bintang"}
                      href={"/ulasan?bintang=" + n}
                    >
                      <Star size={34} strokeWidth={1.65} aria-hidden="true" />
                    </a>
                  ))}
                </div>
                <div className="reviewActions">
                  <a className="btn" href="/ulasan">
                    <PenLine />
                    Tulis Ulasan
                  </a>
                  <a className="plain" href="/laporan">
                    Sampaikan Keluhan <ArrowUpRight />
                  </a>
                </div>
              </div>
            </div>
          </section>
          <div className="wrap">
            <section className="feature careers" id="tim">
              <div>
                <small>Karier di Era Cellular</small>
                <h2>Jadilah bagian dari tim kami</h2>
                <p>
                  Bantu pelanggan memilih paket data, menangani transaksi, atau
                  memperbaiki ponsel. Temukan posisi dan lokasi penempatan yang
                  sesuai dengan pengalaman Anda.
                </p>
                <a className="plain" href="/karier">
                  {jobs.length ? "Lihat Lowongan" : "Informasi Rekrutmen"}
                  <ArrowRight />
                </a>
              </div>
              <img
                src="/tim-era-cellular.webp"
                alt="Kebersamaan tim Era Cellular"
                loading="lazy"
              />
            </section>
          </div>
        </main>
      ) : (
        <main
          className={
            "wrap inside " +
            (path === "karier"
              ? job
                ? "jobPage"
                : ""
              : path === "laporan" || path === "ulasan"
                ? "formpage"
                : "narrow")
          }
        >
          <a className="back" href={job ? "/karier" : "/"}>
            <ArrowLeft size={17} />
            {job ? "Semua lowongan" : "Beranda"}
          </a>
          {!job && path !== "laporan" && path !== "ulasan" && <h1>{title}</h1>}
          {path === "lacak-lamaran" && <ApplicationTracker />}
          {path === "karier" &&
            (job ? (
              <JobDetail job={job} company={companyName} />
            ) : (
              <>
                <div className="feature careers">
                  <div>
                    <h2>Bergabung dengan {companyName}</h2>
                    <p>
                      Tim kami melayani pelanggan di {totalBranches} cabang Era
                      Cellular. Setiap lowongan mencantumkan lokasi penempatan
                      dan persyaratan pelamar.
                    </p>
                    <a href="/lacak-lamaran" className="plain">
                      Lacak lamaran <ArrowRight size={18} />
                    </a>
                    {!jobs.length && (
                      <p>
                        Saat ini belum ada lowongan terbuka. Silakan kunjungi
                        kembali halaman ini.
                      </p>
                    )}
                  </div>
                  <img src="/tim-era-cellular.webp" alt="Tim Era" />
                </div>
                {jobs.map((j) => (
                  <article key={j.id}>
                    <h3>{j.title}</h3>
                    <p>
                      {j.location}, {workType(j.type)}. Hingga{" "}
                      {displayDate(j.deadline)}
                    </p>
                    <a className="btn" href={"/karier/" + j.slug}>
                      Detail dan Lamaran
                    </a>
                  </article>
                ))}
              </>
            ))}

          {(path === "laporan" || path === "ulasan") && (
            <div className="formlayout">
              <div>
                <h1>{title}</h1>
                {path === "laporan" ? (
                  <>
                    <p>
                      Jelaskan kendala yang Anda alami agar pengelola dapat
                      meninjau pelayanan di cabang terkait.
                    </p>
                    <p className="private">
                      <LockKeyhole size={19} />
                      Hanya pengelola Era Cellular yang dapat membaca laporan
                      Anda.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      Bagikan pengalaman Anda saat bertransaksi atau menggunakan
                      layanan servis. Ulasan langsung terbit setelah dikirim.
                      Hindari mencantumkan nomor telepon atau data pribadi.
                    </p>
                    <a className="plain" href="/laporan">
                      Sampaikan pengaduan secara pribadi <ArrowRight />
                    </a>
                  </>
                )}
              </div>
              <PublicForm
                branches={branches}
                initialRating={
                  [1, 2, 3, 4, 5].includes(initialRating) ? initialRating : 0
                }
                kind={path === "laporan" ? "feedback" : "review"}
              />
            </div>
          )}
          {path === "kebijakan-privasi" && (
            <>
              <p>
                {companyName} mengelola situs Era Cellular. Kebijakan ini
                menjelaskan penggunaan data pelanggan dan pelamar kerja.
              </p>
              <h3>Laporan pelayanan</h3>
              <p>
                Nama cabang jika dicantumkan, nama karyawan, waktu pelayanan,
                dan keluhan disimpan secara privat untuk evaluasi kinerja oleh
                pemilik dan admin. Nomor WhatsApp bersifat opsional dan hanya
                digunakan untuk konfirmasi serta tindak lanjut keluhan. Data
                disimpan selama diperlukan untuk tindak lanjut.
              </p>
              <h3>Ulasan</h3>
              <p>
                Nama tampilan, penilaian, dan isi ulasan langsung dipublikasikan
                setelah Anda mengirim ulasan. Jangan sertakan data pribadi.
                Pengelola dapat menyembunyikan spam atau ulasan yang memuat data
                pribadi.
              </p>
              <h3>Pelamar</h3>
              <p>
                Kontak, tanggal lahir, pendidikan, pengalaman, CV dan foto
                digunakan untuk seleksi oleh admin dan pemilik. Pelamar dapat
                memeriksa tahap seleksi menggunakan kode lamaran dan email
                pendaftaran. Lamaran yang ditolak ditandai untuk dihapus setelah
                180 hari. Data lainnya disimpan selama proses rekrutmen atau
                hubungan kerja memerlukannya.
              </p>
              <p>
                Google Maps, WhatsApp dan verifikasi Cloudflare dapat memproses
                data sesuai kebijakan penyedianya. Hubungi toko untuk permintaan
                koreksi atau penghapusan data.
              </p>
            </>
          )}
        </main>
      )}

      <footer>
        <div className="wrap">
          <div className="foot">
            <div className="brandInfo">
              <Logo />
              <p>
                Era Cellular dan Era Flasher menghadirkan layanan digital dan
                perbaikan ponsel melalui jaringan {totalBranches} cabang.
              </p>
            </div>
            <div>
              <h3>Era Cellular</h3>
              <a href="/#produk">Produk dan layanan</a>
              <a href="/#lokasi">Lokasi cabang</a>
              <a href="/karier">Karier</a>
              <a href="/lacak-lamaran">Lacak lamaran</a>
            </div>
            <div>
              <h3>Pelanggan</h3>
              <a href="/#ulasan">Ulasan pelanggan</a>
              <a href="/ulasan">Tulis ulasan</a>
              <a href="/laporan">Pengaduan pelayanan</a>
            </div>
            <div className="contacts">
              <h3>Informasi gerai</h3>
              <span>
                <Clock3 size={18} />
                Setiap hari
                <br />
                {hours}
              </span>
              <a href={"tel:+" + phone}>
                <Phone size={17} />
                0821 1160 6070
              </a>
            </div>
          </div>
          <div className="legal">
            <span>
              © {new Date().getFullYear()} {companyName}
            </span>
            <a href="/kebijakan-privasi">Kebijakan Privasi</a>
            <a href="#" className="toTop">
              Kembali ke atas <ArrowUp size={16} />
            </a>
          </div>
        </div>
      </footer>
      <Floating />
    </>
  );
}
