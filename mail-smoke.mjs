import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import {
  sendStageUpdate,
  sendApplicationCode,
} from "./lib/application-mail.ts";

// This process uses an in-memory transport only.
Object.assign(process.env, {
  ERA_TEST_DB: "0",
  ERA_DEMO: "0",
  APP_URL: "https://example.test",
  SMTP_HOST: "smtp.gmail.com",
  SMTP_PORT: "587",
  SMTP_USER: "sender@example.test",
  SMTP_PASS: "simulation",
  SMTP_FROM: "",
});
const messages = [],
  ports = [],
  errors = [];
nodemailer.createTransport = ({ port }) => {
  ports.push(port);
  return {
    async sendMail(message) {
      if (errors.length) throw errors.shift();
      messages.push(message);
      return { accepted: [message.to.address] };
    },
  };
};
const recipient = ["applicant@example.test", "Staf <Uji>", "LAM-TEST", "Dina"];
assert.equal(await sendApplicationCode(...recipient), true);
const update = (stage, changed = false) =>
  sendStageUpdate(...recipient, stage, "2030-05-10T09:30", changed);
for (const [stage, content, scheduled] of [
  ["Interview", "wawancara", true],
  ["Training", "pelatihan", true],
  ["Diterima", "Selamat", false],
  ["Ditolak", "tidak melanjutkan", false],
]) {
  assert.equal((await update(stage)).emailSent, true);
  const msg = messages.at(-1);
  for (const body of [msg.text, msg.html]) {
    assert(body.includes(content));
    assert.equal(body.includes("WIB"), scheduled);
  }
}
for (const msg of messages) {
  assert.equal(msg.to.address, recipient[0]);
  assert(msg.html.includes("Staf &lt;Uji&gt;"));
  assert.doesNotMatch(msg.html, /(?:color|background|font-family)\s*:/i);
  for (const body of [msg.html, msg.text]) {
    assert(body.includes("LAM-TEST"));
    assert(body.includes("Yth. Dina,"));
    assert(body.includes("https://example.test/lacak-lamaran"));
  }
}
errors.push({ command: "CONN", code: "ETIMEDOUT" });
assert.equal((await update("Training", true)).emailSent, true);
assert.deepEqual(ports.slice(-2), [587, 465]);
assert.match(messages.at(-1).subject, /Perubahan jadwal/);
for (const error of [
  { code: "EAUTH" },
  { command: "DATA", code: "ETIMEDOUT" },
]) {
  const count = ports.length;
  errors.push(error);
  const result = await update("Interview");
  assert.equal(result.emailSent, false);
  assert(result.emailError);
  assert.equal(ports.length, count + 1);
}
console.log("Email templates, SMTP fallback and simulated failures OK");
