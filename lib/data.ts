export type Row = Record<string, any>;
export const phone = "6282111606070";
export const applicationFileMB = 5;
export const applicationFileLimit = applicationFileMB * 1024 * 1024;
export const normalize = (v: string) =>
  v.replace(/\D/g, "").replace(/^0/, "62");
export const wa = (msg: string, n = phone) =>
  "https://wa.me/" + normalize(n || phone) + "?text=" + encodeURIComponent(msg);
export const day = (time = Date.now()) =>
  new Date(time + 25200000).toISOString().slice(0, 10);
export const active = (j: Row) => j.status === "Aktif" && j.deadline >= day();
export function sendsStageEmail(
  status: string,
): status is "Interview" | "Training" | "Diterima" | "Ditolak" {
  return ["Interview", "Training", "Diterima", "Ditolak"].includes(status);
}
export const pipeline = [
  "Baru",
  "Screening",
  "Interview",
  "Tes praktik",
  "Training",
  "Diterima",
  "Ditolak",
  "Cadangan",
];
const locations: [string, number?, number?][] = [
  ["4Byg8bfjKZoy83cC9", -6.3685916, 107.3776339],
  ["CNWPKjc4CegFzpdWA", -6.400517, 107.4607038],
  ["b351189RayVyJyFA8", -6.2643807, 107.2728931],
  ["GNRXL8Hc2VFvVB3x6", -6.213354, 107.2764543],
  ["WcSoXsdk5bFbd6cr6", -6.2713885, 107.2739224],
  ["8A8NjsfYtdEBJjKX8"], // Keep the supplied Street View link as the destination.
  ["WiZuv3gJgrNtMBxE6", -6.2858681, 107.4565951],
  ["cyH5wGmpyuqZgyJaA", -6.2500708, 107.5843239],
  ["Y8nwbtXRfrTnQ47s9", -6.2492117, 107.6030046],
  ["Y8nwbtXRfrTnQ47s9", -6.2492117, 107.6030046],
];
export const totalBranches = locations.length;
export const hours = "06:00 sampai 02:00 WIB";
export const branchDirectory = (listed: Row[]): Row[] =>
  locations.map(([key, latitude, longitude], index) => {
    const id = String(index + 1);
    const maps = "https://maps.app.goo.gl/" + key;
    const branch = listed.find((b) => b.id === id) ?? {
      id,
      name: "Era Cellular " + id,
      address: "",
      maps,
      hidden: false,
    };
    const geo =
      branch.maps === maps && latitude != null && longitude != null
        ? { latitude, longitude }
        : undefined;
    return { ...branch, geo };
  });
export const products: Row[] = [
  [
    "data",
    "Pulsa & Kuota",
    "Isi pulsa atau pilih paket data 3 GB, 6 GB, 10 GB, dan 15 GB. Pilihan kuota dan masa aktif mengikuti ketentuan operator.",
  ],
  [
    "accessories",
    "Aksesori HP",
    "Sebutkan merek dan tipe ponsel Anda. Tim kami akan membantu memeriksa kecocokan aksesori dengan perangkat Anda.",
  ],
  [
    "voucher",
    "Voucher",
    "Pilih voucher internet berdasarkan operator, kuota, dan wilayah penggunaan. Periksa masa berlaku serta cara aktivasi sebelum bertransaksi.",
  ],
  [
    "wallet",
    "Dompet Digital",
    "Isi saldo GoPay, DANA, OVO, LinkAja, atau ShopeePay. Sampaikan nomor yang terdaftar dan nominal pengisian kepada petugas.",
  ],
  [
    "bank",
    "Transfer Bank",
    "Kirim dana melalui BRILink ke BRI, BNI, BCA, Mandiri, dan bank lainnya. Pastikan nama penerima dan nomor rekening sudah sesuai sebelum konfirmasi.",
  ],
  [
    "repair",
    "Servis HP",
    "Teknisi Era Flasher menangani penggantian layar dan baterai serta perbaikan sistem pada ponsel Android dan iPhone.",
  ],
].map(([id, title, description]) => ({ id, title, description }));
export const catalog = (items: Row[]) => [
  ...products.map((p) => items.find((x) => x.id === p.id) || p),
  ...items.filter(
    (x) =>
      !["phones", "laptop"].includes(x.id) &&
      !products.some((p) => p.id === x.id),
  ),
];
export const reportStages = ["Baru", "Ditinjau", "Selesai"];

export const displayDate = (date: string) =>
  new Date(date + "T12:00:00+07:00").toLocaleDateString("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  });
export const workType = (type: string) =>
  type === "Full-time"
    ? "Penuh waktu"
    : type === "Part-time"
      ? "Paruh waktu"
      : type;
