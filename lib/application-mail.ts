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
) {
  return sendMail(email, "Kode lamaran Anda di Era Cellular", [
    "Terima kasih telah melamar untuk posisi " +
      position +
      " di PT Era Corp Digital.",
    "Lamaran Anda sudah kami terima. Simpan kode berikut untuk memantau proses seleksi.",
    code,
    "Konfirmasi ini merupakan bukti pendaftaran. Hasil seleksi tersedia di halaman pelacakan.",
  ]);
}

export async function sendStageUpdate(
  email: string,
  position: string,
  code: string,
  stage: "Interview" | "Training",
  schedule: string,
  rescheduled: boolean,
) {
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
    (rescheduled ? "Perubahan jadwal " : "Undangan ") + event + " Era Cellular",
    [
      rescheduled
        ? "Jadwal " + event + " untuk posisi " + position + " telah diperbarui."
        : "Anda diundang mengikuti tahap " +
          event +
          " untuk posisi " +
          position +
          " di PT Era Corp Digital.",
      when
        ? "Jadwal " + event + " Anda pada " + when + " WIB."
        : "Jadwal belum ditentukan. Silakan periksa kembali halaman pelacakan untuk informasi terbaru.",
      "Kode lamaran Anda " + code,
    ],
  );
}

async function sendMail(email: string, subject: string, lines: string[]) {
  const {
    SMTP_HOST: host,
    SMTP_USER: user,
    SMTP_PASS: pass,
    SMTP_FROM: from,
  } = process.env;
  if (
    !host ||
    !user ||
    !pass ||
    !from ||
    process.env.ERA_TEST_DB === "1" ||
    process.env.ERA_DEMO === "1"
  )
    return false;
  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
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
    const result = await transport.sendMail({
      from: { name: "Rekrutmen Era Cellular", address: from },
      to: { name: "", address: email },
      subject,
      text: [
        ...lines,
        "Buka menu Lacak lamaran di situs Era Cellular dan masukkan kode tersebut bersama alamat email pendaftaran Anda.",
        ...(link ? [link] : []),
        "Jaga kerahasiaan kode lamaran Anda.",
        "Tim Rekrutmen Era Cellular",
      ].join("\n\n"),
    });
    return result.accepted.length === 1;
  } catch {
    console.error("SMTP gagal mengirim konfirmasi lamaran.");
    return false;
  }
}
