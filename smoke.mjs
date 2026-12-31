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
  await client.locator(".eraOpening").waitFor({ state: "detached" });
  const heroButton = client.locator(".hero .btn");
  await heroButton.hover();
  const offset = () =>
    heroButton.evaluate((el) => getComputedStyle(el).translate);
  await client.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".hero .btn")).translate ===
      "0px -2px",
  );
  await client.mouse.move(0, 0);
  await client.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".hero .btn")).translate ===
      "none",
  );
  await client.emulateMedia({ reducedMotion: "reduce" });
  await heroButton.hover();
  assert.equal(await offset(), "none");
  assert.equal(
    await heroButton.evaluate((el) => getComputedStyle(el).transitionDuration),
    "0s",
  );
  await client.emulateMedia({ reducedMotion: "no-preference" });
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
  await page
    .getByRole("button", { name: "Edit Era Cellular 2", exact: true })
    .click();
  await page.fill("dialog[open] input[name=name]", branch.name);
  await page.fill("dialog[open] textarea[name=address]", branch.address);
  await page.fill(
    "dialog[open] textarea[name=maps]",
    "https://maps.app.goo.gl/test",
  );
  await page.click('dialog[open] button:text-is("Simpan perubahan")');
  await page
    .getByRole("button", { name: "Edit Cabang Pengujian" })
    .getByText("Tayang")
    .waitFor();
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
  const headerHeight = (await client.locator("#navigation").boundingBox())
    .height;
  assert(bounds.y >= headerHeight - 1 && bounds.y < headerHeight + 75);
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
  await client.fill("[name=branch]", "simulasi");
  await client.getByRole("option", { name: /Cabang Pengujian/ }).click();
  assert.equal(await client.locator("[name=branch]").inputValue(), branch.name);
  await client.fill("[name=employee]", "Nama Demo");
  assert.equal(
    await client
      .locator("[name=employee]")
      .evaluate((el) => getComputedStyle(el).outlineOffset),
    "-2px",
  );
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
  await page
    .locator(".staffStats button")
    .filter({ hasText: "Selesai" })
    .click();
  assert.equal(await page.locator(".staffReport").count(), 1);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page
    .locator("#reportFilters")
    .getByRole("combobox", { name: "Cabang" })
    .click();
  await page.getByRole("option", { name: branch.name }).click();
  await page
    .locator("#reportFilters")
    .getByRole("combobox", { name: "Karyawan" })
    .click();
  await page.getByRole("option", { name: /Nama Demo/i }).click();
  await page
    .locator("#reportFilters input[type=date]")
    .first()
    .fill("2026-01-02");
  await page.getByText("Tidak ada laporan yang sesuai").waitFor();
  await page.getByRole("button", { name: "Atur ulang filter" }).click();
  const report = page
    .locator(".staffReport")
    .filter({ hasText: "Keluhan privat" });
  if (!(await report.locator("form").isVisible()))
    await report.locator("summary").click();
  await report.getByRole("combobox", { name: "Status" }).click();
  await report.getByRole("option", { name: "Ditinjau" }).click();
  await report.locator("textarea").fill("Sedang diperiksa");
  await report.getByRole("button", { name: "Simpan" }).click();
  await report
    .locator(".staffStatus")
    .filter({ hasText: "Ditinjau" })
    .waitFor();
  assert.equal(
    (await api(page, "read")).reports.find((x) => x.id === r.id).note,
    "Sedang diperiksa",
  );
  await page.click('button:text-is("Ulasan")');
  await page.getByRole("button", { name: "Sembunyikan", exact: true }).click();
  await page.getByRole("button", { name: "Terbitkan", exact: true }).waitFor();
  await client.reload();
  assert(!(await client.content()).includes("Review testing"));
  await page.getByRole("button", { name: "Terbitkan", exact: true }).click();
  await page
    .getByRole("button", { name: "Sembunyikan", exact: true })
    .waitFor();
  await page.click('button:text-is("Produk")');
  const editor = page.locator("dialog.staffEditor");
  await page.getByRole("button", { name: "Tambah produk" }).click();
  await editor.getByRole("button", { name: "Simpan" }).click();
  await editor.locator(".staffField [role=alert]").first().waitFor();
  await editor.getByRole("button", { name: "Batal" }).click();
  await page.locator(".directoryRow").first().click();
  await editor.locator("[name=title]").fill("Produk uji");
  await editor.locator("[name=description]").fill("Simulasi");
  await editor.locator("[name=promo]").fill("1500000");
  await editor.getByRole("button", { name: "Simpan perubahan" }).click();
  await page.locator(".directoryRow").getByText("Rp1.500.000").waitFor();
  await page.locator(".directoryTools input").fill("Produk uji");
  assert.equal(await page.locator(".directoryRow").count(), 1);
  await page.click('button:text-is("Lowongan")');
  await page.getByRole("button", { name: "Tambah lowongan" }).click();
  await editor.locator("[name=title]").fill("Batal");
  for (const [name, label, choice] of [
    ["type", "Tipe kerja", "Paruh waktu"],
    ["status", "Status", "Aktif"],
  ]) {
    const picker = editor.getByRole("combobox", { name: label });
    await picker.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await picker.click();
    await editor.getByRole("option", { name: choice, exact: true }).click();
    assert.equal(
      await editor.locator("input[name=" + name + "]").inputValue(),
      choice,
    );
  }
  await editor.getByRole("button", { name: "Batal" }).click();
  assert.equal((await api(page, "read")).jobs.length, 0);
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
    if (name === "education") {
      const select = client.getByRole("combobox", {
        name: "Pendidikan terakhir",
      });
      assert(
        await client
          .locator(".pickerValidation")
          .evaluate((el) => el.validity.valueMissing),
      );
      await select.click();
      await select.press("End");
      await select.press("Enter");
      await client.fill("input[name=education]", "Paket C");
      await select.click();
      await client.getByRole("option", { name: value, exact: true }).click();
      assert.equal(
        await client.locator("[name=education]").inputValue(),
        value,
      );
      continue;
    }
    await client.fill("[name=" + name + "]", value);
  }
  const firstJob = client.getByRole("checkbox", {
    name: "Belum pernah bekerja",
  });
  await firstJob.check();
  assert.equal(await client.locator("#workHistory").isVisible(), false);
  await firstJob.uncheck();
  assert.equal(
    await client.locator("#workHistory").inputValue(),
    candidate.experience,
  );
  const salary = client.locator("[name=salary]");
  await salary.pressSequentially("3500000");
  assert.equal(await salary.inputValue(), "3.500.000");
  await salary.press("Backspace");
  assert.equal(await salary.inputValue(), "350.000");
  await salary.fill("Rp 3.500.000");
  assert.equal(await salary.inputValue(), "3.500.000");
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
      const app = await api(anon, "apply", {
        ...application,
        salary: "3.500.000",
        photo,
      });
      assert(app.application);
    }
  } finally {
    unlinkSync(photoPath);
  }
  const a = (await api(page, "read")).apps[0];
  assert(a.application);
  assert.equal(a.salary, "3500000");
  assert.equal(a.education, "SMK");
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
    emailMessage: "Bawa CV",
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
  assert(!JSON.stringify(tracked).includes("Bawa CV"));
  assert.equal((await api(page, "read")).apps[0].emailMessage, "Bawa CV");
  await api(
    page,
    "application",
    { id: a.id, status: "Interview", emailMessage: "a".repeat(2001) },
    400,
  );
  const training = {
    id: a.id,
    status: "Training",
    training: "2030-01-15T08:00",
  };
  assert.equal((await api(page, "application", training)).emailSent, false);
  assert.equal((await api(page, "read")).apps[0].emailMessage, "");
  assert.equal(
    (
      await api(page, "application", {
        ...training,
        emailMessage: "Lokasi baru",
      })
    ).emailSent,
    false,
  );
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
    assert.equal(
      (await api(page, "application", { id: a.id, status })).emailSent,
      false,
    );
    assert.equal(
      (await api(page, "application", { id: a.id, status })).emailSent,
      undefined,
    );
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
  await api(page, "application", { id: a.id, status: "Screening" });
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
    if (tab === "Lowongan") {
      await page.getByRole("button", { name: "1 pelamar" }).click();
      assert.equal(
        await page
          .getByLabel("Filter posisi")
          .first()
          .getAttribute("data-value"),
        job.id,
      );
    }
    if (tab === "Lamaran") {
      const exporting = page.waitForEvent("download");
      await page.getByRole("button", { name: "Unduh CSV" }).click();
      const file = await exporting;
      const rows = readFileSync(await file.path(), "utf8")
        .trim()
        .split("\r\n");
      assert.equal(rows.length, 2);
      assert.match(rows[0], /^"No","Nama pelamar","Posisi","Status seleksi"/);
      assert.equal(rows[0].split('","').length, 16);
      assert.equal(rows[1].split('","').length, 16);
      assert(!rows[0].includes("Catatan internal"));
      assert(
        !/photo|foto|removeAfter|consent|\.pdf|\.png|\.jpg/i.test(
          rows.join(" "),
        ),
      );
      assert(rows[1].includes("Rp3.500.000"));
      assert(rows[1].includes(a.application));
      assert.equal(await page.locator(".candidatePhoto img").count(), 0);
      await page.locator(".applicantRow summary").first().click();
      await page.getByRole("button", { name: "Perbesar foto Test" }).click();
      const portrait = page.getByRole("dialog", { name: "Foto Test" });
      await portrait.locator("img").evaluate((img) => img.decode());
      await page.keyboard.press("Escape");
      await portrait.waitFor({ state: "hidden" });
      for (const width of [360, 430, 1280]) {
        await page.setViewportSize({ width, height: 850 });
        assert(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
          "Overflow detail lamaran " + width,
        );
      }
      const form = page.locator("form[data-action=application]").first();
      const message = form.locator("[name=emailMessage]");
      assert.equal(await message.count(), 0);
      const picker = form.getByRole("combobox", {
        name: "Tahap yang dilihat pelamar",
      });
      await picker.click();
      assert.equal(await form.getByRole("option").count(), 8);
      await picker.press("End");
      await picker.press("Escape");
      assert.equal(
        await form.locator("[name=status]").inputValue(),
        "Screening",
      );
      await picker.press("ArrowDown");
      await picker.press("ArrowDown");
      await picker.press("Enter");
      assert.equal(
        await form.locator("[name=status]").inputValue(),
        "Interview",
      );
      for (const stage of ["Training", "Interview"]) {
        await page.setViewportSize({
          width: stage === "Training" ? 360 : 1280,
          height: 650,
        });
        await picker.click();
        const bounds = await form.getByRole("listbox").boundingBox();
        assert(bounds.y >= 0 && bounds.y + bounds.height <= 650);
        await form.getByRole("option", { name: stage, exact: true }).click();
        assert.equal(await message.inputValue(), "");
        await message.fill("Pesan " + stage);
        await form
          .locator("input[name=" + stage.toLowerCase() + "]")
          .waitFor({ state: "visible" });
        assert.equal(
          await form.locator('input[type="datetime-local"]:visible').count(),
          1,
        );
      }
      await picker.click();
      await form.getByRole("option", { name: "Ditolak" }).click();
      assert.equal(await message.inputValue(), "");
      await message.fill("Terima kasih.\nSalam.");
      const reject = form.getByRole("button", {
        name: "Tolak lamaran",
        exact: true,
      });
      await reject.click();
      const confirmation = page.getByRole("dialog", { name: "Tolak lamaran?" });
      await confirmation.getByText(/Terima kasih/).waitFor();
      await confirmation.getByRole("button", { name: "Batal" }).click();
      assert.equal((await api(page, "read")).apps[0].status, "Screening");
      await reject.click();
      await confirmation.getByRole("button", { name: "Ya, tolak" }).click();
      const retry = page.getByRole("button", { name: "Kirim ulang email" });
      await retry.waitFor();
      assert.equal(await message.inputValue(), "Terima kasih.\nSalam.");
      assert.equal((await api(page, "read")).apps[0].status, "Ditolak");
      await api(anon, "resendStage", { id: a.id, status: "Ditolak" }, 401);
      await api(page, "resendStage", { id: a.id, status: "Diterima" }, 400);
      await retry.click();
      await page.getByText(/^Email belum terkirim.*mode uji/).waitFor();
      await page.getByRole("button", { name: "Tutup notifikasi" }).click();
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
  for (const mode of ["no-preference", "reduce"]) {
    const page = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: mode,
    });
    page.setDefaultTimeout(5000);
    await page.goto(base + "/");
    await page.locator(".eraOpening").waitFor({ state: "detached" });
    const name = (selector) =>
      page
        .locator(selector)
        .first()
        .evaluate((el) => getComputedStyle(el).animationName);
    assert.equal(
      await name(".hero h1"),
      mode === "reduce" ? "none" : "eraEnter",
    );
    await page.locator(".burger").tap();
    assert.equal(
      await name("nav.open"),
      mode === "reduce" ? "none" : "eraUnfold",
    );
    await page.locator(".serviceMenu button").tap();
    assert.equal(
      await name("#service-menu"),
      mode === "reduce" ? "none" : "eraUnfold",
    );
    await page.locator(".burger").tap();
    // Wait for the menu to close and keep the section in view during layout shifts.
    await page.locator("nav.open").waitFor({ state: "detached" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => {
      const el = document.querySelector(".locations");
      const top = el.getBoundingClientRect().top;
      if (top > 0 && top < innerHeight) return true;
      window.scrollBy({ top: top - innerHeight / 2, behavior: "instant" });
      return false;
    });
    if (mode !== "reduce")
      await page.locator(".locations.eraSectionIn").waitFor();
    assert.equal(
      await name(".locations"),
      mode === "reduce" ? "none" : "eraEnter",
    );
    assert.equal(
      await page
        .locator(".floating")
        .evaluate((el) => getComputedStyle(el).translate),
      "none",
    );
    console.log("Touch menu, reveal and hover OK", mode);
    await page.goto(base + "/laporan");
    await page.locator(".eraOpening").waitFor({ state: "detached" });
    const branchPicker = page.getByRole("combobox", { name: /Cabang/ });
    await branchPicker.tap();
    const first = page.getByRole("option").first();
    const selected = await first.getAttribute("data-value");
    await first.tap();
    assert.equal(await branchPicker.inputValue(), selected);
    assert.equal(await page.locator("select,datalist").count(), 0);
    await page.close();
  }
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
