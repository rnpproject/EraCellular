import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  sendApplicationCode,
  sendStageUpdate,
} from "../../lib/application-mail";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import {
  cloud,
  rows,
  get,
  save,
  drop,
  findApplication,
  deleteApplication,
  updateApplication,
} from "../../lib/store";
import {
  Row,
  normalize,
  active,
  pipeline,
  sendsStageEmail,
  catalog,
  reportStages,
  branchDirectory,
  applicationFileLimit,
  applicationFileMB,
} from "../../lib/data";
const env = process.env;
class Invalid extends Error {}
function check(x: any, msg = "Periksa kembali isian Anda.") {
  if (!x) throw new Invalid(msg);
}
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const json = (o: Row = {}) =>
  NextResponse.json(o, { headers: { "Cache-Control": "no-store" } });
async function limit(key: string, max: number, ms = 600000) {
  const id = digest(key + Math.floor(Date.now() / ms));
  if (cloud) {
    const r = await cloud.rpc("era_hit", { bucket: id });
    check(
      !r.error && r.data <= max,
      "Batas percobaan tercapai. Coba lagi nanti.",
    );
  } else {
    const count = ((await get("limits", id))?.count || 0) + 1;
    await save("limits", { id, count });
    check(count <= max, "Batas percobaan tercapai. Coba lagi nanti.");
  }
}
const safe = ({ hash, salt, ...user }: Row) => user;
const newest = (a: Row, b: Row) => b.time - a.time;
export async function POST(req: NextRequest) {
  try {
    check(req.headers.get("x-era") === "1");
    const now = Date.now(),
      ip =
        req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "local";
    const f = await req.formData();
    const v = (k: string) =>
      String(f.get(k) || "")
        .trim()
        .slice(0, 3000);
    function fields(keys: string, required = ""): Row {
      const r = Object.fromEntries(keys.split(" ").map((k) => [k, v(k)]));
      for (const k of required.split(" ").filter(Boolean))
        check(r[k], "Lengkapi kolom " + k);
      return r;
    }
    const action = v("action"),
      id = v("id"),
      email = v("email").toLowerCase(),
      password = v("password"),
      phone = normalize(v("phone"));
    const sid = digest(req.cookies.get("era")?.value || "");
    if (action === "login") {
      await limit("login" + ip, 15);
      let user: Row | undefined;
      if (cloud) {
        const { data } = await createClient(
          env.SUPABASE_URL!,
          env.SUPABASE_SERVICE_ROLE_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } },
        ).auth.signInWithPassword({ email, password });
        if (data.user) user = await get("users", data.user.id);
      } else if (
        email === env.OWNER_EMAIL &&
        password &&
        password === env.OWNER_PASSWORD
      ) {
        user = { id: "owner", role: "Owner", email, name: "Owner" };
        await save("users", user);
      } else {
        const u = (await rows("users")).find((x) => x.email === email);
        if (
          u?.salt &&
          timingSafeEqual(
            scryptSync(password, u.salt, 64),
            Buffer.from(u.hash, "hex"),
          )
        )
          user = u;
      }
      if (!user || user.disabled || !["Owner", "Admin"].includes(user.role))
        throw new Invalid("Email atau kata sandi salah.");
      const token = randomBytes(32).toString("hex");
      await save("sessions", {
        id: digest(token),
        uid: user.id,
        until: now + 28800000,
      });
      const r = json();
      r.cookies.set("era", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        path: "/",
        maxAge: 28800,
      });
      return r;
    }

    if (action === "feedback") {
      await limit("feedback" + ip, 8);
      const data = fields(
        "employee served complaint branch",
        "employee served complaint",
      );
      const served = Date.parse(data.served + ":00+07:00");
      const contact = v("whatsapp");
      if (contact) {
        const digits = contact.replace(/[\s()-]/g, "");
        check(
          contact.length <= 24 && /^(?:0|\+?62)8\d{8,11}$/.test(digits),
          "Gunakan nomor WhatsApp Indonesia yang diawali 08, 628, atau +628.",
        );
        data.whatsapp = normalize(digits);
      }
      check(
        data.employee.length <= 100 &&
          data.branch.length <= 120 &&
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(data.served) &&
          Number.isFinite(served) &&
          served <= now &&
          new Date(served + 25200000).toISOString().slice(0, 16) ===
            data.served,
        "Periksa nama dan waktu pelayanan. Waktu tidak boleh di masa depan.",
      );
      await save("employee_reports", {
        ...data,
        employee: data.employee.replace(/\s+/g, " "),
        status: "Baru",
        time: now,
      });
      return json({ sent: true });
    }
    if (action === "review") {
      await limit("review" + ip, 6);
      const data = fields("name comment rating", "name comment rating");
      check(
        v("consent") === "on" &&
          data.name.length <= 60 &&
          data.comment.length <= 600 &&
          /^[1-5]$/.test(data.rating),
      );
      await save("reviews", { ...data, time: now, status: "Terbit" });
      return json({ sent: true });
    }
    if (action === "track") {
      await limit("track:" + ip, 15);
      const code = v("application").toUpperCase();
      const missing = "Kode lamaran atau email tidak cocok.";
      check(
        /^LAM-(?:[A-F0-9]{8}|[A-F0-9]{16})$/.test(code) &&
          email &&
          email.length <= 320,
        missing,
      );
      const a = await findApplication(code, email);
      if (!a || !pipeline.includes(a.status)) throw new Invalid(missing);
      const history = [
        { status: pipeline[0], time: a.time },
        ...(a.changes || []),
      ]
        .filter((entry: Row) => pipeline.includes(entry.status))
        .filter(
          (entry: Row, i: number, list: Row[]) =>
            !i || list[i - 1].status !== entry.status,
        )
        .map(({ status, time }) => ({ status, time }));
      return json({
        position: a.position,
        status: a.status,
        history,
        interview: a.status === "Interview" ? a.interview || null : null,
        training: a.status === "Training" ? a.training || null : null,
      });
    }
    if (action === "prepareUpload" || action === "apply") {
      const prepare = action === "prepareUpload";
      await limit(action + ip, 20);
      const j = await get("job_openings", v("job"));
      check(j && active(j), "Lowongan sudah ditutup.");
      const required = "name city birth education experience skills job";
      const data = fields(required + " salary", required);
      check(
        !data.salary || /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(data.salary),
        "Periksa nominal gaji dalam rupiah.",
      );
      data.salary = (data.salary || "").replaceAll(".", "");
      check(
        /^62\d{8,14}$/.test(phone) &&
          /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) &&
          email.length <= 320 &&
          v("consent") === "on",
        "Periksa nomor WhatsApp, email, dan persetujuan Anda.",
      );
      const bucket = cloud?.storage.from("applications");
      if (prepare || !bucket) {
        if (env.TURNSTILE_SECRET_KEY) {
          const r = await fetch(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            {
              method: "POST",
              body: new URLSearchParams({
                secret: env.TURNSTILE_SECRET_KEY,
                response: v("cf-turnstile-response"),
              }),
            },
          );
          check((await r.json()).success, "Verifikasi gagal.");
        } else
          check(
            !cloud && v("answer") === "13",
            "Verifikasi gagal. Periksa konfigurasi Turnstile.",
          );
      }
      const identity = digest(JSON.stringify([j.id, phone, email]));
      if (prepare) {
        if (!bucket) throw new Invalid("Penyimpanan belum tersedia.");
        const photoType = v("photoType");
        check(
          ["image/png", "image/jpeg"].includes(photoType),
          "Gunakan foto JPG atau PNG.",
        );
        const key = randomUUID(),
          ticket = randomBytes(32).toString("hex");
        const paths = {
          cv: key + "/cv.pdf",
          photo:
            key + (photoType === "image/png" ? "/photo.png" : "/photo.jpg"),
        };
        const [cv, photo] = await Promise.all([
          bucket.createSignedUploadUrl(paths.cv),
          bucket.createSignedUploadUrl(paths.photo),
        ]);
        check(cv.data && photo.data, "Tidak dapat menyiapkan unggahan.");
        await save(
          "sessions",
          {
            id: "upload:" + digest(ticket),
            key,
            identity,
            paths,
            until: now + 30 * 60000,
          },
          true,
        );
        return json({
          ticket,
          cv: cv.data!.signedUrl,
          photo: photo.data!.signedUrl,
        });
      }
      const pendingId = "upload:" + digest(v("ticket"));
      const pending =
        bucket && v("ticket") ? await get("sessions", pendingId) : undefined;
      if (bucket) {
        check(
          pending && pending.until > now && pending.identity === identity,
          "Sesi unggahan tidak valid atau kedaluwarsa. Silakan kirim ulang.",
        );
      }
      const key = pending?.key || randomUUID();
      const files: Row = {};
      for (const k of ["cv", "photo"]) {
        const file = bucket
          ? (await bucket.download(pending!.paths[k])).data
          : f.get(k);
        if (!(file instanceof Blob) || !file.size)
          throw new Invalid(
            k === "photo" ? "Foto diri wajib diunggah." : "CV wajib diunggah.",
          );
        if (file.size > applicationFileLimit)
          throw new Invalid(
            (k === "cv" ? "CV" : "Foto diri") +
              " maksimal " +
              applicationFileMB +
              " MB.",
          );
        const b = Buffer.from(await file.arrayBuffer());
        const ext =
          k === "cv" && b.subarray(0, 5).toString() === "%PDF-"
            ? "pdf"
            : k === "photo" && b.subarray(0, 3).toString("hex") === "ffd8ff"
              ? "jpg"
              : k === "photo" &&
                  b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
                ? "png"
                : "";
        const path = key + "/" + k + "." + ext;
        check(
          ext && (!pending || pending.paths[k] === path),
          "Format file tidak sesuai.",
        );
        data[k] = path;
        if (!bucket) files[k] = b;
      }
      await limit("phone" + phone, 3, 86400000);
      await limit("mail" + email, 3, 86400000);
      for (const k in files)
        await save("files", {
          id: data[k],
          bytes: files[k].toString("base64"),
        });
      const application = "LAM-" + randomBytes(8).toString("hex").toUpperCase();
      await save(
        "job_applications",
        {
          ...data,
          phone,
          email,
          application,
          id: key,
          time: now,
          position: j.title,
          skills: [data.skills, ...f.getAll("skill").map(String)].join(", "),
          status: pipeline[0],
          consent: true,
        },
        true,
      );
      if (pending)
        await drop("sessions", pendingId).catch(() =>
          console.error("Pembersihan sesi unggahan tertunda"),
        );
      const emailSent = await sendApplicationCode(
        email,
        j.title,
        application,
        data.name,
      );
      return json({ application, emailSent });
    }
    const session = await get("sessions", sid),
      user = session?.until > now && (await get("users", session.uid));
    if (!user || user.disabled)
      return NextResponse.json(
        { error: "Silakan masuk kembali." },
        { status: 401 },
      );
    check(["Owner", "Admin"].includes(user.role), "Akses ditolak.");
    const owner = user.role === "Owner",
      by = user.name,
      time = now;
    if (action === "logout") {
      await drop("sessions", sid);
      const r = json();
      r.cookies.delete("era");
      return r;
    }

    if (action === "read") {
      const [reports, reviews, items, jobs, apps, branches] = await Promise.all(
        [
          "employee_reports",
          "reviews",
          "products",
          "job_openings",
          "job_applications",
          "branches",
        ].map((t) => rows(t)),
      );
      return json({
        me: safe(user),
        users: owner
          ? (await rows("users")).filter((u) => u.role !== "Teknisi").map(safe)
          : [],
        reports: reports.sort(newest),
        reviews: reviews.sort(newest),
        products: catalog(items),
        branches: branchDirectory(branches),
        jobs: jobs.sort(newest),
        apps: apps.sort(newest),
      });
    }
    switch (action) {
      case "branch": {
        check(branchDirectory([]).some((b) => b.id === id));
        const data = fields("name address maps", "name");
        check(data.name.length <= 120 && data.address.length <= 500);
        if (data.maps) {
          const link = URL.canParse(data.maps) ? new URL(data.maps) : null;
          check(
            link?.protocol === "https:" &&
              !link.username &&
              !link.password &&
              (link.hostname === "maps.app.goo.gl" ||
                link.hostname === "maps.google.com" ||
                ([
                  "www.google.com",
                  "google.com",
                  "www.google.co.id",
                  "google.co.id",
                  "goo.gl",
                ].includes(link.hostname) &&
                  /^\/maps(\/|$)/.test(link.pathname))),
            "Gunakan tautan Google Maps yang valid.",
          );
        }
        const hidden = v("hidden") === "on";
        check(
          hidden || data.address || data.maps,
          "Cantumkan alamat atau tautan Google Maps sebelum menerbitkan cabang.",
        );
        await save("branches", { id, ...data, hidden });
        break;
      }
      case "followup":
      case "moderate": {
        const report = action === "followup",
          table = report ? "employee_reports" : "reviews";
        const old = id && (await get(table, id)),
          status = v("status");
        check(
          old &&
            (report
              ? reportStages
              : ["Terbit", "Disembunyikan", "Menunggu"]
            ).includes(status),
        );
        await save(table, {
          ...old,
          status,
          note: report ? v("note") : "",
          by: user.name,
          updated: now,
        });
        break;
      }
      case "product": {
        const data = fields("title description promo", "title description");
        check(
          data.title.length <= 80 &&
            data.description.length <= 500 &&
            data.promo.length <= 100,
        );
        await save("products", { ...data, id, hidden: v("hidden") === "on" });
        break;
      }
      case "user": {
        check(owner);
        if (id) {
          const u = await get("users", id);
          check(u && u.id !== user.id && id !== "owner");
          await save("users", { ...u, disabled: !u.disabled });
          break;
        }
        const data = fields("name role", "name role");
        check(
          ["Owner", "Admin"].includes(data.role) &&
            email &&
            password.length >= 10 &&
            email !== env.OWNER_EMAIL &&
            !(await rows("users")).some((u) => u.email === email),
          "Email sudah terdaftar atau kata sandi kurang dari 10 karakter.",
        );
        if (cloud) {
          const r = await cloud.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
          });
          check(r.data.user, "Gagal membuat akun.");
          data.id = r.data.user!.id;
        } else {
          data.salt = randomUUID();
          data.hash = scryptSync(password, data.salt, 64).toString("hex");
        }
        await save("users", { ...data, email });
        break;
      }
      case "job": {
        const data = fields(
          "title location type status deadline description requirements tasks benefits hours steps",
          "title location type status deadline description requirements",
        );
        const old = id ? await get("job_openings", id) : undefined;
        check(!id || old);
        await save("job_openings", {
          ...data,
          id,
          time,
          slug:
            old?.slug ||
            data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
              "-" +
              randomUUID().slice(0, 6),
        });
        break;
      }
      case "deleteApplication": {
        check(id, "Pilih lamaran yang akan dihapus.");
        const a = await get("job_applications", id);
        check(a && a.id === id, "Lamaran tidak ditemukan.");
        const paths = [a.cv, a.photo].filter(Boolean);
        check(
          paths.every((path) =>
            ["/cv.pdf", "/photo.png", "/photo.jpg"].some(
              (suffix) => path === id + suffix,
            ),
          ),
          "Lokasi dokumen lamaran tidak sesuai. Penghapusan dibatalkan.",
        );
        try {
          await deleteApplication(id, paths);
        } catch {
          throw new Invalid(
            "Penghapusan belum selesai. Periksa penyimpanan dan coba lagi.",
          );
        }
        break;
      }
      case "resendStage":
      case "application": {
        check(id);
        const a = await get("job_applications", id),
          status = v("status");
        check(a && pipeline.includes(status));
        const scheduleKey =
          status === "Interview"
            ? "interview"
            : status === "Training"
              ? "training"
              : null;
        const schedule = scheduleKey
          ? f.has(scheduleKey)
            ? v(scheduleKey)
            : a[scheduleKey] || ""
          : "";
        if (schedule) {
          const timestamp = Date.parse(schedule + "+07:00");
          check(
            /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(schedule) &&
              Number.isFinite(timestamp) &&
              new Date(timestamp + 25200000).toISOString().slice(0, 16) ===
                schedule,
            "Periksa tanggal dan waktu dalam WIB.",
          );
        }
        const stageChanged = status !== a.status;
        const previousMessage = a.emailMessage || "";
        const emailMessage = !sendsStageEmail(status)
          ? ""
          : f.has("emailMessage")
            ? String(f.get("emailMessage") || "")
                .replace(/\r\n?/g, "\n")
                .trim()
            : stageChanged
              ? ""
              : previousMessage;
        check(
          emailMessage.length <= 2000,
          "Pesan untuk pelamar maksimal 2.000 karakter.",
        );
        const messageChanged = emailMessage !== previousMessage;
        const scheduleChanged =
          scheduleKey && schedule !== (a[scheduleKey] || "");
        if (action === "resendStage") {
          if (
            stageChanged ||
            scheduleChanged ||
            messageChanged ||
            !sendsStageEmail(status)
          )
            throw new Invalid(
              "Simpan perubahan tahap, jadwal, atau pesan terlebih dahulu.",
            );
          await limit("resendStage" + id, 3);
          return json(
            await sendStageUpdate(
              a.email,
              a.position,
              a.application,
              a.name,
              status,
              schedule,
              false,
              emailMessage,
            ),
          );
        }
        check(
          await updateApplication({
            ...a,
            status,
            emailMessage,
            ...(scheduleKey ? { [scheduleKey]: schedule } : {}),
            changes: stageChanged
              ? [...(a.changes || []), { by, time, status }]
              : a.changes || [],
            removeAfter:
              status === "Ditolak"
                ? a.removeAfter || now + 180 * 86400000
                : null,
          }),
          "Lamaran tidak ditemukan.",
        );
        if (
          sendsStageEmail(status) &&
          (stageChanged || scheduleChanged || messageChanged)
        ) {
          return json(
            await sendStageUpdate(
              a.email,
              a.position,
              a.application,
              a.name,
              status,
              schedule,
              !stageChanged && !!scheduleChanged,
              emailMessage,
            ),
          );
        }
        return json();
      }
      case "file": {
        const a = await get("job_applications", id),
          path = a?.[v("kind") === "photo" ? "photo" : "cv"];
        check(path);
        if (cloud) {
          const r = await cloud.storage
            .from("applications")
            .createSignedUrl(path, 60, { download: true });
          check(r.data);
          return json({ url: r.data!.signedUrl });
        }
        return json({
          bytes: (await get("files", path)).bytes,
          name: path.split("/")[1],
        });
      }
      default:
        throw new Invalid("Aksi tidak dikenal.");
    }
    return json();
  } catch (e) {
    if (!(e instanceof Invalid)) console.error((e as Error).message);
    return NextResponse.json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "Gagal menyimpan atau membaca data.",
      },
      { status: 400 },
    );
  }
}
