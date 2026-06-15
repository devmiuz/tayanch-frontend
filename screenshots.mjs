/**
 * Automated screenshot capture for the diploma's web-portal figures.
 * Drives the real Google Chrome (Playwright `channel: 'chrome'`) through the
 * interviewer panel and saves one PNG per diploma placeholder number.
 *
 *   PANEL_URL  frontend origin (default http://localhost:5173)
 *   OUT_DIR    where PNGs are written (default: diploma screenshots folder)
 *
 * Run:  node screenshots.mjs
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PANEL_URL = process.env.PANEL_URL || "http://localhost:5173";
const OUT_DIR =
  process.env.OUT_DIR ||
  "/Users/mukhtordv/AndroidStudioProjects/tayanch-claude/screenshots";

async function save(buf, name) {
  const p = path.join(OUT_DIR, name);
  await writeFile(p, buf);
  console.log(`  ✓ ${name}  (${(buf.length / 1024).toFixed(0)} KB)`);
}

// React-controlled range input: set value via the native setter, then fire input.
async function setRange(page, value) {
  const el = await page.locator('input[type="range"]').elementHandle();
  await page.evaluate(
    ({ el, value }) => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      ).set;
      setter.call(el, value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    { el, value: String(value) },
  );
}

(async () => {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();

  // Wait for the dev server to come up.
  for (let i = 0; i < 60; i++) {
    try {
      await page.goto(PANEL_URL, { waitUntil: "domcontentloaded", timeout: 5000 });
      break;
    } catch {
      await page.waitForTimeout(1000);
    }
  }

  // 1) Login screen — 2.19-rasm
  await page.getByRole("button", { name: "Kirish" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(400);
  await save(await page.screenshot({ fullPage: true }), "2.19-rasm.png");

  // Authenticate as the interviewer.
  await page.locator("#phone").fill("900000000");
  await page.locator('input[type="password"]').fill("Interview2026!");
  await page.getByRole("button", { name: "Kirish" }).click();

  // 2) Dashboard / candidate-request queue — 2.20, 2.8, 2.21, 3.3 (same screen)
  await page.getByRole("heading", { name: "Mock suhbat so'rovlari" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(900); // let the queue load
  const dash = await page.screenshot({ fullPage: true });
  for (const n of ["2.20-rasm.png", "2.8-rasm.png", "2.21-rasm.png", "3.3-rasm.png"]) {
    await save(dash, n);
  }

  // 3) Evaluation room (Agora video + candidate context) — 2.22-rasm
  await page.getByRole("button", { name: "Qabul qilish" }).first().click();
  await page.getByRole("heading", { name: "Baholash xonasi" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(900);
  await save(await page.screenshot({ fullPage: true }), "2.22-rasm.png");

  // 3.13-rasm — active evaluation (score set, notes typed)
  await setRange(page, 85);
  await page
    .locator("textarea")
    .fill(
      "Nomzod kuchli texnik tayyorgarlik va aniq kommunikatsiyani namoyish etdi. " +
        "Algoritmik savollar puxta yechildi; xavfsizlik tamoyillari bo'yicha javoblari ishonchli.",
    );
  await page.waitForTimeout(400);
  await save(await page.screenshot({ fullPage: true }), "3.13-rasm.png");

  // 4) Vacancy admin (Vakansiyalar) — figures 3.7 / 3.8 / 3.9
  await page.goto(PANEL_URL + "/vacancies", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Vakansiyalar" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(700);

  // 3.7-rasm — add-vacancy form (filled in)
  await page.getByRole("button", { name: "Yangi vakansiya" }).click();
  await page.getByRole("heading", { name: "Yangi vakansiya" }).waitFor({ timeout: 5000 });
  await page.getByLabel("Lavozim").fill("DevSecOps muhandisi");
  await page.getByLabel("Kompaniya").fill("Tayanch Tech");
  await page.getByLabel("Maosh").fill("20 000 000 UZS");
  await page.getByLabel("Kategoriya").selectOption("Kiberxavfsizlik");
  await page.getByLabel("Daraja").selectOption("Middle");
  await page.getByLabel("Teglar (vergul bilan)").fill("CI/CD, SAST, DAST");
  await page
    .getByLabel("Tavsif")
    .fill("Xavfsiz dasturlash hayotiy siklini (SSDLC) joriy etish va avtomatlashtirilgan xavfsizlik testlari.");
  await page.getByLabel("Talablar (vergul bilan)").fill("OWASP Top 10, Docker, GitHub Actions");
  await page.waitForTimeout(400);
  await save(await page.screenshot(), "3.7-rasm.png");
  await page.getByRole("button", { name: "Bekor qilish" }).click();

  // 3.8-rasm — edit-vacancy form (populated from an existing row)
  await page.getByRole("button", { name: "Tahrirlash" }).first().click();
  await page.getByRole("heading", { name: "Vakansiyani tahrirlash" }).waitFor({ timeout: 5000 });
  await page.waitForTimeout(400);
  await save(await page.screenshot(), "3.8-rasm.png");
  await page.getByRole("button", { name: "Bekor qilish" }).click();

  // 3.9-rasm — delete confirmation dialog
  await page.getByRole("button", { name: "O'chirish" }).first().click();
  await page.getByRole("heading", { name: "Vakansiyani o'chirish" }).waitFor({ timeout: 5000 });
  await page.waitForTimeout(400);
  await save(await page.screenshot(), "3.9-rasm.png");

  await browser.close();
  console.log("DONE");
})().catch((e) => {
  console.error("FAILED", e);
  process.exit(1);
});
