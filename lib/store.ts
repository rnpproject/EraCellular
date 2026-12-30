import { createClient } from "@supabase/supabase-js";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { active, Row, catalog, branchDirectory } from "./data";
const env = process.env;
export const cloud = env.SUPABASE_URL
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;
let db: DatabaseSync;
function local() {
  if (!db) {
    if (env.VERCEL) throw Error("Supabase belum dikonfigurasi");
    mkdirSync(".data", { recursive: true });
    db = new DatabaseSync(
      env.ERA_TEST_DB === "1"
        ? ".data/test.db"
        : env.ERA_DEMO === "1"
          ? ".data/demo.db"
          : ".data/era.db",
    );
    db.exec(
      "pragma busy_timeout=5000; create table if not exists entries(t text,k text,v text,primary key(t,k))",
    );
  }
  if (!env.ERA_TEST_DB && !env.ERA_DEMO) {
    const file = ".data/backup-" + Math.floor(Date.now() / 604800000) + ".db";
    if (!existsSync(file)) db.prepare("vacuum into ?").run(file);
  }
  return db;
}
function result(r: any) {
  if (r.error) throw r.error;
  return r.data;
}
export async function rows(t: string, k?: string): Promise<Row[]> {
  if (!cloud)
    return local()
      .prepare("select v from entries where t=?" + (k ? " and k=?" : ""))
      .all(t, ...(k ? [k] : []))
      .map((r) => JSON.parse(String(r.v)));
  let out: Row[] = [];
  for (;;) {
    let q = cloud
      .from(t)
      .select("v")
      .order("k")
      .range(out.length, out.length + 499);
    let batch = result(await (k ? q.eq("k", k) : q));
    out.push(...batch.map((r: any) => r.v));
    if (batch.length < 500) return out;
  }
}
export const get = async (t: string, k: string) => (await rows(t, k))[0];
export async function findApplication(
  code: string,
  email: string,
): Promise<Row | undefined> {
  const matches: Row[] = cloud
    ? result(
        await cloud
          .from("job_applications")
          .select("v")
          .eq("v->>application", code)
          .eq("v->>email", email)
          .limit(2),
      ).map((r: { v: Row }) => r.v)
    : local()
        .prepare(
          "select v from entries where t='job_applications' and json_extract(v,'$.application')=? and json_extract(v,'$.email')=? limit 2",
        )
        .all(code, email)
        .map((r) => JSON.parse(String(r.v)));
  return matches.length === 1 ? matches[0] : undefined;
}
export async function save(t: string, v: Row, newOnly = false) {
  const k = v.id || randomUUID();
  v = { ...v, id: k };
  if (cloud) {
    const q = cloud.from(t);
    result(await (newOnly ? q.insert({ k, v }) : q.upsert({ k, v })));
  } else
    local()
      .prepare(
        (newOnly ? "insert" : "insert or replace") +
          " into entries values(?,?,?)",
      )
      .run(t, k, JSON.stringify(v));
  return v;
}
export async function drop(t: string, k: string) {
  if (cloud) result(await cloud.from(t).delete().eq("k", k));
  else local().prepare("delete from entries where t=? and k=?").run(t, k);
}

export async function updateApplication(v: Row) {
  if (cloud)
    return !!result(
      await cloud
        .from("job_applications")
        .update({ v })
        .eq("k", v.id)
        .select("k")
        .maybeSingle(),
    );
  return (
    local()
      .prepare("update entries set v=? where t='job_applications' and k=?")
      .run(JSON.stringify(v), v.id).changes === 1
  );
}

export async function deleteApplication(id: string, paths: string[]) {
  if (cloud) {
    if (paths.length)
      result(await cloud.storage.from("applications").remove(paths));
    await drop("job_applications", id);
    return;
  }
  const db = local();
  db.exec("begin immediate");
  try {
    const remove = db.prepare("delete from entries where t=? and k=?");
    for (const path of paths) remove.run("files", path);
    remove.run("job_applications", id);
    db.exec("commit");
  } catch (error) {
    db.exec("rollback");
    throw error;
  }
}

export async function publicData() {
  const [jobs, items, reviews, branches] = await Promise.all(
    ["job_openings", "products", "reviews", "branches"].map((t) => rows(t)),
  );
  return {
    jobs: jobs.filter(active),
    branches: branchDirectory(branches).filter((b) => !b.hidden && b.name),
    items: catalog(items).filter((p) => !p.hidden),
    reviews: reviews
      .filter((x) => x.status === "Terbit")
      .sort((a, b) => b.time - a.time)
      .map(({ name, rating, comment, time }) => ({
        name,
        rating,
        comment,
        time,
      })),
  };
}
