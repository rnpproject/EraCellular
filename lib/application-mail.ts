import nodemailer from "nodemailer";

function trackingLink() {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const base = process.env.APP_URL || (domain && `https://${domain}`);
  if (!base || !URL.canParse(base)) return "";
  const url = new URL(base);
  return url.protocol === "https:" ? url.origin + "/lacak-lamaran" : "";
}

export async function sendApplicationCode(
  email: string,
  position: string,
  code: string,
  name: string,
) {
  const result = await sendMail(
    email,
    name,
    code,
    "Konfirmasi pendaftaran",
    "Kami sudah menerima lamaran Anda untuk posisi " +
      position +
      " di Era Cellular. Simpan kode di bawah ini untuk memantau proses seleksi.",
  );
  return result.emailSent;
}

export async function sendStageUpdate(
  email: string,
  position: string,
  code: string,
  name: string,
  stage: "Interview" | "Training" | "Diterima" | "Ditolak",
  schedule: string,
  rescheduled: boolean,
  emailMessage = "",
) {
  if (stage === "Diterima" || stage === "Ditolak") {
    return sendMail(
      email,
      name,
      code,
      stage === "Diterima" ? "Lamaran Anda diterima" : "Hasil seleksi lamaran",
      stage === "Diterima"
        ? "Selamat! Anda diterima untuk posisi " +
            position +
            " di Era Cellular. Silakan hubungi tim rekrutmen kami untuk membahas langkah selanjutnya."
        : "Terima kasih telah melamar untuk posisi " +
            position +
            " di Era Cellular. Setelah meninjau lamaran Anda, kami memutuskan untuk tidak melanjutkan proses seleksi Anda untuk posisi ini.\n\nKami menghargai waktu yang Anda luangkan dan mendoakan yang terbaik untuk perjalanan karier Anda.",
      undefined,
      emailMessage,
    );
  }
  const event = stage === "Interview" ? "wawancara" : "pelatihan";
  const when =
    schedule &&
    new Date(schedule + "+07:00").toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "full",
      timeStyle: "short",
    });
  return sendMail(
    email,
    name,
    code,
    (rescheduled ? "Perubahan jadwal " : "Undangan ") + event,
    rescheduled
      ? "Jadwal " +
          event +
          " untuk posisi " +
          position +
          " di Era Cellular telah berubah."
      : "Kami mengundang Anda untuk mengikuti " +
          event +
          " untuk posisi " +
          position +
          " di Era Cellular.",
    when
      ? when + " WIB"
      : "Jadwal belum ditentukan. Silakan periksa kembali halaman pelacakan untuk informasi terbaru.",
    emailMessage,
  );
}

function failure(emailError: string) {
  console.error("Notifikasi lamaran:", emailError);
  return { emailSent: false, emailError };
}
function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function sendMail(
  email: string,
  name: string,
  code: string,
  title: string,
  message: string,
  schedule?: string,
  emailMessage = "",
) {
  if (process.env.ERA_TEST_DB === "1" || process.env.ERA_DEMO === "1")
    return {
      emailSent: false,
      emailError: "Pengiriman dinonaktifkan dalam mode uji.",
    };
  const host = process.env.SMTP_HOST?.trim().toLowerCase();
  const gmail = host === "smtp.gmail.com";
  const user = process.env.SMTP_USER?.trim();
  const from = process.env.SMTP_FROM?.trim() || (gmail ? user : undefined);
  const pass = gmail
    ? process.env.SMTP_PASS?.replace(/\s/g, "")
    : process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT?.trim() || 587);
  if (
    !host ||
    !user ||
    !pass ||
    !from ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  )
    return failure("Periksa konfigurasi SMTP di server.");
  if (!email?.trim()) return failure("Alamat email pelamar tidak tersedia.");
  const ports =
    gmail && [465, 587].includes(port)
      ? [port, port === 465 ? 587 : 465]
      : [port];
  for (const current of ports) {
    try {
      const transport = nodemailer.createTransport({
        host,
        port: current,
        secure: current === 465,
        requireTLS: true,
        auth: { user, pass },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
        dnsTimeout: 5000,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      const link = trackingLink();
      const greeting = name?.trim()
        ? "Yth. " + name.trim() + ","
        : "Yth. Pelamar,";
      const tracking = link || "Buka menu Lacak lamaran di situs Era Cellular";
      const html = `<!doctype html><html lang="id"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;line-height:1.6">
<div style="max-width:580px;padding:8px 16px;overflow-wrap:anywhere">
  <p>${escapeHtml(greeting)}</p>
  ${message
    .split("\n\n")
    .map((p) => "<p>" + escapeHtml(p) + "</p>")
    .join("")}
  ${schedule ? `<p><strong>${escapeHtml(schedule)}</strong></p>` : ""}
  ${emailMessage ? `<p>${escapeHtml(emailMessage).replaceAll("\n", "<br>")}</p>` : ""}
  <p style="margin-top:24px">Hormat kami,<br><strong>Tim Rekrutmen Era Cellular</strong><br>PT Era Corp Digital</p>
  <p style="margin-top:24px">
    Kode lamaran <strong>${escapeHtml(code)}</strong><br>
    ${link ? `<a href="${escapeHtml(link)}">Lacak lamaran</a>` : tracking} dengan kode dan email pendaftaran Anda.
  </p>
</div></body></html>`;
      const result = await transport.sendMail({
        from: { name: "Rekrutmen Era Cellular", address: from },
        to: { name: "", address: email.trim() },
        subject: title + " | Era Cellular",
        html,
        text: [
          greeting,
          message,
          ...(schedule ? [schedule] : []),
          ...(emailMessage ? [emailMessage] : []),
          "Hormat kami,\nTim Rekrutmen Era Cellular\nPT Era Corp Digital",
          "Kode lamaran " + code,
          tracking,
        ].join("\n\n"),
      });
      return result.accepted.length === 1
        ? { emailSent: true }
        : failure("Server email menolak penerima.");
    } catch (error) {
      const { code, command, responseCode } = error as {
        code?: string;
        command?: string;
        responseCode?: number;
      };
      // Retry only before the SMTP session starts. Never repeat a possibly accepted message.
      if (
        command === "CONN" &&
        ["ETIMEDOUT", "ECONNECTION", "ESOCKET"].includes(code || "") &&
        current !== ports.at(-1)
      )
        continue;
      if (code === "EAUTH" || responseCode === 535)
        return failure(
          "Autentikasi SMTP gagal. Periksa akun dan sandi aplikasi di server.",
        );
      if (code === "EENVELOPE")
        return failure("Periksa alamat pengirim dan penerima.");
      if (command === "CONN")
        return failure(
          "Koneksi SMTP gagal. Periksa host, port, dan TLS di server.",
        );
      return failure(
        "Server email belum mengonfirmasi pengiriman" +
          (responseCode ? " (SMTP " + responseCode + ")" : "") +
          ".",
      );
    }
  }
  return failure("Koneksi SMTP gagal.");
}
