import { spawn } from "node:child_process";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { unlinkSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
const db = ".data/test.db";
assert(!existsSync(db), "Test database exists");
const base = "http://127.0.0.1:3221";
const password = randomUUID();
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3221"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      ERA_TEST_DB: "1",
      OWNER_EMAIL: "test@era.local",
      OWNER_PASSWORD: password,
      SUPABASE_URL: "",
      TURNSTILE_SECRET_KEY: "",
    },
  },
);
let b;
try {
  b = await chromium.launch({ channel: "chrome" });
  const page = await b.newPage();
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(base + "/admin")).ok) break;
    } catch {}
    await page.waitForTimeout(200);
  }
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const api = async (ctx, action, data = {}, status = 200) => {
    const r = await ctx.request.post(base + "/api", {
      headers: { "x-era": "1" },
      multipart: { action, ...data },
    });
    const out = await r.json();
    assert.equal(r.status(), status, action + " " + out.error);
    return out;
  };
  const anon = await b.newContext();
  await page.goto(base + "/admin", { waitUntil: "domcontentloaded" });
  await page.locator(".eraOpening .eraLoader").waitFor({ state: "visible" });
  await page.locator(".eraOpening").waitFor({ state: "detached" });
  await page.fill("[name=email]", "test@era.local");
  await page.fill("[name=password]", password);
  await page.click('button:text-is("Masuk")');
  await page.waitForSelector('h2:text-is("Kinerja")');

  const client = await anon.newPage();
  client.setDefaultTimeout(10000);
  await client.route("https://maps.google.com/maps**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<main>Map</main>" }),
  );
  const branch = {
    id: "2",
    name: "Cabang Pengujian",
    address: "Lokasi simulasi",
  };
  await api(anon, "branch", branch, 401);
  await api(page, "branch", { ...branch, maps: "https://example.org/" }, 400);
  await page.click('button:text-is("Cabang")');
  const initial = (await api(page, "read")).branches;
  assert.equal(initial.length, 10);
  assert.equal(initial[8].maps, initial[9].maps);
  await client.goto(base + "/");
  assert.equal(await client.locator(".branchName").count(), 10);
  for (const [index, b] of initial.entries()) {
    if (index)
      await client.getByRole("button", { name: "Cabang berikutnya" }).click();
    assert.equal(b.name, "Era Cellular " + (index + 1));
    assert.equal(
      await client
        .locator(".branchSlide:not([inert]) .branchLinks a")
        .last()
        .getAttribute("href"),
      b.maps,
    );
  }
  await page.click('summary:has-text("Era Cellular 2 (Terbit)")');
  await page.fill("details[open] input[name=name]", branch.name);
  await page.fill("details[open] textarea[name=address]", branch.address);
  await page.fill(
    "details[open] input[name=maps]",
    "https://maps.app.goo.gl/test",
  );
  await page.click('details[open] button:text-is("Simpan perubahan")');
  await page.waitForSelector('summary:has-text("Cabang Pengujian (Terbit)")');
  await client.goto(base + "/");
  await client.getByRole("button", { name: "Cabang berikutnya" }).click();
  assert.equal(
    await client
      .locator(".branchSlide:not([inert]) .branchLinks a")
      .last()
      .getAttribute("href"),
    "https://maps.app.goo.gl/test",
  );
  await client.getByRole("button", { name: "Cabang sebelumnya" }).click();
  assert.match(
    await client.locator("h1").innerText(),
    /Layanan digital\s*& servis ponsel/,
  );
  assert.match(await client.locator(".intro p").innerText(), /10 cabang/);
  await client.reload();
  const route = new URL(
    await client
      .locator(".branchSlide:not([inert]) .branchLinks a")
      .first()
      .getAttribute("href"),
  );
  assert.equal(route.searchParams.get("destination"), "-6.3685916,107.3776339");
  await client.setViewportSize({ width: 390, height: 840 });
  await client
    .getByRole("link", { name: "Lokasi Cabang", exact: true })
    .first()
    .click();
  await client.waitForURL("**/#lokasi");
  const firstBranch = client.locator("#branchDetail");
  const mapToggle = firstBranch.getByRole("button", { name: "Lihat peta" });
  await mapToggle.focus();
  await client.keyboard.press("Enter");
  await firstBranch.locator("iframe").waitFor({ state: "visible" });
  assert.equal(
    await firstBranch.locator(".mapToggle").getAttribute("aria-expanded"),
    "true",
  );
  await firstBranch.getByRole("button", { name: "Tutup peta" }).click();
  assert.equal(await firstBranch.locator("iframe").count(), 0);
  await client.fill(".branchSearch input", "simulasi");
  assert.equal(await client.locator(".branchName").count(), 1);
  assert.equal(await client.locator(".branchName").innerText(), branch.name);
  await client.click(".burger");
  await client.click(".serviceMenu button");
  await client.click('#service-menu a:text-is("Voucher")');
  await client.waitForSelector('.productDetails h3:text-is("Voucher")');
  assert.equal(await client.locator(".options button").count(), 6);
  assert(
    !/HP Baru|jual beli|laptop/i.test(await client.locator("main").innerText()),
  );
  await client.getByRole("button", { name: "Servis HP" }).click();
  await client.waitForSelector(".productDetails");
  assert.match(
    await client.locator(".productDetails").innerText(),
    /Android dan (Apple )?iPhone/,
  );
  await client.getByRole("button", { name: "Lihat semua" }).click();
  assert.equal(await client.locator(".productDetails h3").count(), 6);
  assert(await client.locator(".options").isHidden());
  await client
    .locator(".productEntry")
    .last()
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  const collapse = client.getByRole("button", { name: "Ringkas" });
  const bounds = await collapse.boundingBox();
  assert(bounds.y >= 70 && bounds.y < 145);
  await collapse.click();
  await client.locator(".options").waitFor({ state: "visible" });
  assert(await client.locator(".productDetails").isHidden());
  await client.getByRole("link", { name: "Beri 4 bintang" }).click();
  await client.waitForURL("**/ulasan?bintang=4");
  await client.locator(".eraOpening").waitFor({ state: "detached" });
  assert.equal(
    await client.locator("input[name=rating]:checked").inputValue(),
    "4",
  );
  await client.goto(base + "/laporan");
  await client.locator(".eraOpening").waitFor({ state: "detached" });
  await client.fill("[name=branch]", branch.name);
  await client.fill("[name=employee]", "Nama Demo");
  await client.fill("[name=served]", "2026-01-01T01:30");
  await client.fill("[name=complaint]", "Keluhan privat");
  await client.fill("[name=whatsapp]", "0812 3456 7890");
  await client.click('button:text-is("Kirim Laporan")');
  await client.waitForSelector("text=Laporan diterima", { timeout: 6000 });
  const r = (await api(page, "read")).reports[0];
  assert.equal(r.employee, "Nama Demo");
  assert.equal(r.whatsapp, "6281234567890");
  assert.equal(r.branch, branch.name);
  await api(page, "branch", { ...branch, hidden: "on" });
  await client.goto(base + "/");
  assert(!(await client.content()).includes(branch.name));
  assert(!(await client.content()).includes(r.whatsapp));
  assert.equal((await api(page, "read")).reports[0].branch, branch.name);
  assert.equal(r.served, "2026-01-01T01:30");
  assert.equal(r.complaint, "Keluhan privat");
  await api(anon, "read", {}, 401);
  await api(
    anon,
    "feedback",
    { employee: "Test", served: "2099-02-03T01:30", complaint: "test" },
    400,
  );
  await api(page, "followup", { id: r.id, status: "Selesai", note: "OK" });
  assert.equal((await api(page, "read")).reports[0].status, "Selesai");
  const feedback = {
    employee: "Test",
    served: r.served,
    complaint: "Tes tanpa nomor",
  };
  await api(anon, "feedback", { ...feedback, whatsapp: "abc" }, 400);
  await api(anon, "feedback", feedback);
  assert.equal((await api(page, "read")).reports[0].whatsapp, undefined);
  await client.goto(base + "/ulasan");
  await client.locator(".eraOpening").waitFor({ state: "detached" });
  await client.fill("[name=name]", "Pelanggan");
  await client.click(".rating >> nth=4");
  await client.fill("[name=comment]", "Review testing");
  await client.check("[name=consent]");
  await client.click('button:text-is("Kirim Ulasan")');
  await client.waitForSelector("text=Terima kasih atas ulasan Anda!", {
    timeout: 6000,
  });
  const review = (await api(page, "read")).reviews[0];
  assert.equal(review.rating, "5");
  assert.equal(review.status, "Terbit");
  await client.goto(base + "/");
  await client.locator("#ulasan").getByText("Review testing").waitFor();
  assert.equal(await client.locator(".reviewPager").count(), 0);
  await api(anon, "moderate", { id: review.id, status: "Disembunyikan" }, 401);
  await page.reload();
  await page.locator(".reportContact").locator("..").locator("summary").click();
  await page.getByText("+" + r.whatsapp, { exact: true }).waitFor();
  await page.click('button:text-is("Ulasan")');
  await page.getByRole("button", { name: "Sembunyikan", exact: true }).click();
  await page.getByRole("button", { name: "Terbitkan", exact: true }).waitFor();
  await client.reload();
  assert(!(await client.content()).includes("Review testing"));
  await page.getByRole("button", { name: "Terbitkan", exact: true }).click();
  await page
    .getByRole("button", { name: "Sembunyikan", exact: true })
    .waitFor();
  await api(page, "product", {
    id: "data",
    title: "Produk uji",
    description: "Simulasi",
  });
  await client.reload();
  assert((await client.content()).includes("Review testing"));
  assert((await client.content()).includes("Produk uji"));
  assert(!(await client.content()).includes("Keluhan privat"));
  await api(page, "tx", {}, 400);
  await api(page, "job", {
    title: "Teknisi",
    status: "Aktif",
    type: "Full-time",
    location: "Test",
    deadline: "2099-12-31",
    description: "Uji",
    requirements: "Test",
  });
  const job = (await api(page, "read")).jobs[0];
  const cvPage = await anon.newPage();
  await cvPage.setContent("<h1>CV simulasi</h1>");
  const cv = await cvPage.pdf();
  await cvPage.close();
  const candidate = {
    phone: "081234560001",
    email: "test@era.local",
    birth: "2001-01-01",
    name: "Test",
    city: "Test",
    education: "SMK",
    skills: "LCD",
    experience: "Test",
  };
  const attachment = {
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: cv,
  };
  const photo = {
    name: "foto.png",
    mimeType: "image/png",
    buffer: readFileSync("app/icon.png"),
  };
  const application = {
    ...candidate,
    job: job.id,
    answer: "13",
    consent: "on",
    cv: attachment,
  };
  const missing = await api(anon, "apply", application, 400);
  assert.equal(missing.error, "Foto diri wajib diunggah.");
  const limit = 5 * 1024 * 1024;
  for (const field of ["cv", "photo"]) {
    const oversized = {
      ...(field === "cv" ? attachment : photo),
      buffer: Buffer.alloc(limit + 1),
    };
    const result = await api(
      anon,
      "apply",
      { ...application, photo, [field]: oversized },
      400,
    );
    assert.match(result.error, /maksimal 5 MB/);
  }
  photo.buffer = Buffer.concat([photo.buffer], limit);
  await client.goto(base + "/karier/" + job.slug);
  await client.locator(".eraOpening").waitFor({ state: "detached" });
  await client.click(".jobAction a");
  assert.equal(await client.locator("input[name=skill]").count(), 3);
  for (const [name, value] of Object.entries(candidate)) {
    await client.fill("[name=" + name + "]", value);
  }
  await client.setInputFiles("input[name=cv]", attachment);
  await client.getByText("cv.pdf", { exact: true }).waitFor();
  const photoInput = client.locator("input[name=photo]");
  assert(await photoInput.evaluate((input) => input.validity.valueMissing));
  const testPhoto = randomUUID() + ".png";
  const photoPath = ".data/" + testPhoto;
  writeFileSync(photoPath, photo.buffer, { flag: "wx" });
  try {
    await photoInput.setInputFiles(photoPath);
    await client.getByText(testPhoto, { exact: true }).waitFor();
    await client.check("input[name=consent]");
    if (await client.locator("input[name=answer]").count()) {
      await client.fill("input[name=answer]", "13");
      await client.click("#form button[type=submit], #form button.btn");
      await client.locator(".applicationSuccess strong").waitFor();
    } else {
      const app = await api(anon, "apply", { ...application, photo });
      assert(app.application);
    }
  } finally {
    unlinkSync(photoPath);
  }
  const a = (await api(page, "read")).apps[0];
  assert(a.application);
  assert(a.photo);

  await api(anon, "file", { id: a.id }, 401);
  assert(
    Buffer.from((await api(page, "file", { id: a.id })).bytes, "base64").equals(
      cv,
    ),
  );
  const tracking = {
    application: a.application.toLowerCase(),
    email: candidate.email.toUpperCase(),
  };
  assert.equal((await api(anon, "track", tracking)).status, "Baru");
  await api(anon, "track", { ...tracking, email: "other@era.local" }, 400);
  await api(anon, "track", { ...tracking, application: "LAM-00000000" }, 400);
  const interviewResult = await api(page, "application", {
    id: a.id,
    status: "Interview",
    note: "Catatan rahasia",
    interview: "2030-01-10T09:30",
  });
  assert.equal(interviewResult.emailSent, false);
  assert.equal((await api(page, "read")).apps[0].status, "Interview");
  const tracked = await api(anon, "track", tracking);
  assert.deepEqual(Object.keys(tracked).sort(), [
    "history",
    "interview",
    "position",
    "status",
    "training",
  ]);
  assert.equal(tracked.interview, "2030-01-10T09:30");
  assert.deepEqual(
    tracked.history.map((item) => item.status),
    ["Baru", "Interview"],
  );
  assert(!JSON.stringify(tracked).includes("Catatan rahasia"));
  const training = {
    id: a.id,
    status: "Training",
    training: "2030-01-15T08:00",
  };
  assert.equal((await api(page, "application", training)).emailSent, false);
  const trainingView = await api(anon, "track", tracking);
  assert.equal(trainingView.interview, null);
  assert.equal(trainingView.training, training.training);
  assert.equal(trainingView.status, "Training");
  assert.equal(
    (await api(page, "application", { ...training, note: "Catatan staf" }))
      .emailSent,
    undefined,
  );
  assert.equal(
    (
      await api(page, "application", {
        ...training,
        training: "2030-01-15T10:00",
      })
    ).emailSent,
    false,
  );
  await api(
    page,
    "application",
    { ...training, training: "2030-02-31T10:00" },
    400,
  );
  const afterChange = await api(anon, "track", tracking);
  assert.equal(afterChange.training, "2030-01-15T10:00");
  assert.equal(afterChange.history.length, 3);
  await client.goto(base + "/lacak-lamaran");
  await client.locator(".eraOpening").waitFor({ state: "detached" });
  for (const status of ["Diterima", "Ditolak"]) {
    await api(page, "application", { id: a.id, status });
    await client.fill("[name=application]", tracking.application);
    await client.fill("[name=email]", tracking.email);
    await client.getByRole("button", { name: "Cek status lamaran" }).click();
    await client.getByRole("heading", { name: status, exact: true }).waitFor();
    await client.getByRole("button", { name: "Cek lamaran lain" }).click();
  }
  await client.setViewportSize({ width: 1280, height: 820 });
  const testStore = new DatabaseSync(db);
  try {
    const insert = testStore.prepare(
      "insert into entries values('reviews',?,?)",
    );
    for (let n = 2; n <= 100; n++) {
      const id = "sample" + n;
      insert.run(
        id,
        JSON.stringify({
          id,
          name: "Pelanggan " + n,
          time: review.time + n,
          status: "Terbit",
          rating: 4,
          comment:
            n === 100
              ? "Pelayanan ramah. ".repeat(32)
              : "Terima kasih atas bantuannya.",
        }),
      );
      if (![2, 3, 100].includes(n)) continue;
      await client.goto(base + "/?test=" + n + "#ulasan");
      await client.locator(".eraOpening").waitFor({ state: "detached" });
      assert.equal(
        await client.locator(".customerCards figure").count(),
        Math.min(n, 3),
      );
      assert.equal(
        await client.locator(".reviewPager").count(),
        n === 100 ? 1 : 0,
      );
      if (n === 2) {
        await client.setViewportSize({ width: 390, height: 820 });
        await client.getByText("Halaman 1 dari 2", { exact: true }).waitFor();
        assert.equal(await client.locator(".reviewPager select").count(), 0);
        await client.getByRole("button", { name: "Ulasan berikutnya" }).click();
        await client.getByText("Halaman 2 dari 2", { exact: true }).waitFor();
        await client.setViewportSize({ width: 1280, height: 820 });
      }
    }
    await client.getByRole("button", { name: "Baca selengkapnya" }).click();
    await client.locator(".moreReview[aria-expanded=true]").waitFor();
    assert.equal(await client.locator(".reviewPager select").count(), 0);
    await client.getByRole("button", { name: "Ulasan berikutnya" }).click();
    await client.getByText("Halaman 2 dari 34", { exact: true }).waitFor();
    await client.setViewportSize({ width: 390, height: 820 });
    await client.getByText("Halaman 4 dari 100", { exact: true }).waitFor();
    await client.getByRole("button", { name: "Ulasan sebelumnya" }).click();
    await client
      .locator("#ulasan")
      .getByText("Pelanggan 98", { exact: true })
      .waitFor();
  } finally {
    testStore.close();
  }
  await page.reload();
  for (const tab of [
    "Kinerja",
    "Produk",
    "Ulasan",
    "Lowongan",
    "Lamaran",
    "Pengguna",
  ]) {
    await page.click('button:text-is("' + tab + '")');
    await page.waitForSelector('h2:text-is("' + tab + '")');
    if (tab === "Lamaran") {
      await page.locator(".applicantRow summary").first().click();
      const form = page.locator("form[data-action=application]").first();
      for (const stage of ["Training", "Interview"]) {
        await form.locator("select[name=status]").selectOption(stage);
        await form
          .locator("input[name=" + stage.toLowerCase() + "]")
          .waitFor({ state: "visible" });
        assert.equal(
          await form.locator('input[type="datetime-local"]:visible').count(),
          1,
        );
      }
      await api(anon, "deleteApplication", { id: a.id }, 401);
      await api(page, "deleteApplication", {}, 400);
      const remove = page.getByRole("button", { name: "Hapus lamaran" });
      await remove.click();
      const dialog = page.getByRole("dialog", { name: "Hapus lamaran?" });
      await dialog.getByText(a.application, { exact: false }).first().waitFor();
      await dialog.getByRole("button", { name: "Batal" }).click();
      assert.equal((await api(page, "read")).apps.length, 1);
      await remove.click();
      await dialog.getByRole("button", { name: "Ya, hapus" }).click();
      await page.getByText("Belum ada lamaran").waitFor();
      await api(anon, "track", tracking, 400);
      await api(page, "file", { id: a.id }, 400);
      await api(page, "deleteApplication", { id: a.id }, 400);
      const store = new DatabaseSync(db);
      try {
        assert.equal(
          store
            .prepare(
              "select count(*) as total from entries where t='files' and k in (?,?)",
            )
            .get(a.cv, a.photo).total,
          0,
        );
      } finally {
        store.close();
      }
    }
  }
  await anon.close();
  const storageState = await page.context().storageState();
  await page.context().close();
  for (const width of [320, 390, 768, 1366]) {
    const page = await b.newPage({
      storageState,
      viewport: { width, height: 900 },
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(10000);
    for (const path of [
      "",
      "ulasan",
      "laporan",
      "karier",
      "lacak-lamaran",
      "karier/" + job.slug,

      "kebijakan-privasi",
      "admin",
    ]) {
      const r = await page.goto(base + "/" + path);
      assert.equal(r.status(), 200, path);
      await page.locator(".eraOpening").waitFor({ state: "detached" });
      await page.locator("main:not(.eraLoadingPage)").waitFor();
      if (path === "admin") {
        const menu = page.getByRole("navigation", { name: "Portal staf" });
        if (width <= 900) {
          const toggle = page.locator(".staffToggle");
          await toggle.waitFor();
          assert.equal(await menu.count(), 0);
          await toggle.click();
          await page.keyboard.press("Escape");
          await page.locator("#staffMenu").waitFor({ state: "hidden" });
          await toggle.click();
        }
        await menu.getByRole("button", { name: "Cabang" }).click();
        if (width <= 900)
          await page.locator("#staffMenu").waitFor({ state: "hidden" });
        await page
          .locator('#staffMenu button[aria-current="page"]:text-is("Cabang")')
          .waitFor({ state: "attached" });
        await page
          .getByRole("heading", { name: "Cabang", exact: true })
          .waitFor();
      }
      if (path !== "admin")
        assert.equal(await page.locator('a[href*="wa.me"]').count(), 1);
      await page.evaluate(() => document.fonts.ready);
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        path + " overflow " + width,
      );
    }
    await page.context().close();
    console.log("Layout OK", width);
  }
  assert.deepEqual(errors, []);
  console.log("Smoke test OK");
} finally {
  await b?.close();
  server.kill();
  await new Promise((r) => setTimeout(r, 500));
  if (existsSync(db)) unlinkSync(db);
}
