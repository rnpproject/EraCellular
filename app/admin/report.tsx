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
