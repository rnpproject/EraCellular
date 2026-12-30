import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
mkdirSync(".data", { recursive: true });
const db = new DatabaseSync(".data/demo.db");
db.exec(
  "create table if not exists entries(t text,k text,v text,primary key(t,k))",
);
const time = Date.now(),
  by = "Owner Demo";
function add(t, id, v) {
  db.prepare("insert or ignore into entries values(?,?,?)").run(
    t,
    id,
    JSON.stringify({ time, by, id, ...v }),
  );
}
add("employee_reports", "simulasi", {
  employee: "Karyawan Demo",
  served: "2026-01-01T01:30",
  complaint: "Simulasi keluhan waktu tunggu",
  status: "Baru",
});
add("job_openings", "demo", {
  title: "Teknisi HP (simulasi)",
  slug: "teknisi-demo",
  status: "Aktif",
  type: "Penuh waktu",
  location: "Toko demo",
  deadline: "2099-12-31",
  description: "Simulasi alur seleksi teknisi.",
  requirements: "Pengalaman perbaikan HP.",
});
db.close();
const password = randomUUID();
console.log(
  "Demo lokal http://127.0.0.1:3222/admin, demo@era.local, " + password,
);
spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3222"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      ERA_DEMO: "1",
      OWNER_EMAIL: "demo@era.local",
      OWNER_PASSWORD: password,
      SUPABASE_URL: "",
      TURNSTILE_SECRET_KEY: "",
    },
  },
);
