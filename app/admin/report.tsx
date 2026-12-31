import { Row } from "../../lib/data";
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function csv(name: string, list: Row[]) {
  const keys = Array.from(new Set(list.flatMap((x) => Object.keys(x))));
  const value = (x: any) =>
    '"' +
    String(x ?? "")
      .replace(/^[\s]*[=+@-]/, (m) => "'" + m)
      .replaceAll('"', '""') +
    '"';
  download(
    new Blob(
      [
        "\ufeff" +
          [keys, ...list.map((r) => keys.map((k) => r[k]))]
            .map((r) => r.map(value).join(";"))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
    name + ".csv",
  );
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
function date(value: string | number, withTime = false) {
  if (!value) return "";
  const dt =
    typeof value === "number"
      ? new Date(value)
      : new Date(value + (value.includes("T") ? "+07:00" : "T12:00:00+07:00"));
  if (!Number.isFinite(dt.getTime())) return "";
  const time = new Date(dt.getTime() + 7 * 3600000).toISOString().slice(11, 16);
  return dateFormat.format(dt) + (withTime ? " " + time : "");
}
const clean = (value: unknown) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
export function applicationRows(apps: Row[]) {
  return apps.map((a, i) => ({
    No: i + 1,
    "Nama pelamar": clean(a.name),
    Posisi: clean(a.position),
    "Status seleksi": clean(a.status),
    "Tanggal masuk (WIB)": date(a.time, true),
    WhatsApp: clean(a.phone).replace(/^62(?=\d)/, "62 "),
    Email: clean(a.email),
    Domisili: clean(a.city),
    "Pendidikan terakhir": clean(a.education),
    "Tanggal lahir": date(a.birth),
    "Gaji yang diharapkan": /^\d+$/.test(a.salary)
      ? "Rp" + BigInt(a.salary).toLocaleString("id-ID")
      : clean(a.salary),
    "Jadwal interview (WIB)": date(a.interview, true),
    "Jadwal training (WIB)": date(a.training, true),
    "Kode lamaran": clean(a.application),
    Keahlian: clean(a.skills),
    "Pengalaman kerja": clean(a.experience),
    "Catatan internal": clean(a.note),
  }));
}
