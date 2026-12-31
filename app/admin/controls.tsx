import { useState, type ReactNode } from "react";
import { ChevronDown, Search, Check } from "lucide-react";

export function StaffSelect(props: React.ComponentProps<"select">) {
  return (
    <span className="staffSelect">
      <select {...props} />
      <ChevronDown size={18} aria-hidden />
    </span>
  );
}
export function Status({ value, id }: { value: string; id?: string }) {
  const tone = ["Terbit", "Tayang", "Aktif", "Selesai", "Diterima"].includes(
    value,
  )
    ? "success"
    : ["Menunggu", "Cadangan"].includes(value)
      ? "pending"
      : ["Ditolak", "Batal"].includes(value)
        ? "danger"
        : ["Draf", "Disembunyikan", "Tutup", "Berakhir"].includes(value)
          ? "quiet"
          : "process";
  return (
    <span className="staffStatus" id={id} data-tone={tone}>
      {value}
    </span>
  );
}
export function SearchField({
  value,
  change,
  label,
}: {
  value: string;
  change: (s: string) => void;
  label: string;
}) {
  return (
    <div className="staffSearch">
      <Search size={18} aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  );
}
export function SaveButton({
  busy,
  label = "Simpan",
}: {
  busy: boolean;
  label?: string;
}) {
  return (
    <button
      className={
        label === "Nonaktifkan" || label === "Tolak lamaran"
          ? "btn danger"
          : "btn"
      }
      disabled={busy}
    >
      <span className="eraSpinner" aria-hidden />
      {label.startsWith("Simpan") && <Check size={17} aria-hidden />}
      {label}
    </button>
  );
}
export function StaffField({
  title,
  required,
  children,
  help,
}: {
  title: string;
  required?: boolean;
  children: ReactNode;
  help?: string;
}) {
  const [error, setError] = useState("");
  return (
    <label
      className="staffField"
      onInvalid={(e) => {
        const field = e.target as HTMLInputElement;
        setError(
          field.validity.valueMissing
            ? "Kolom ini wajib diisi."
            : field.validationMessage,
        );
      }}
      onInput={() => setError("")}
    >
      {title}
      {required && (
        <span className="required" aria-hidden>
          {" "}
          *
        </span>
      )}
      {children}
      {help && <small>{help}</small>}
      {error && <small role="alert">{error}</small>}
    </label>
  );
}
export const shortDate = (time: number) =>
  new Date(time).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
export function person(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toLocaleUpperCase("id-ID") + part.slice(1))
    .join(" ");
}
export function price(promo: string) {
  const match = promo
    ?.trim()
    .match(/^(?:rp\.?\s*)?(\d+|\d{1,3}(?:\.\d{3})+)$/i);
  return match
    ? "Rp" + BigInt(match[1].replaceAll(".", "")).toLocaleString("id-ID")
    : promo;
}
