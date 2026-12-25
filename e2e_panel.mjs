/**
 * End-to-end test that drives EVERY admin-panel API through the real UI in
 * Chrome (Playwright). Asserts login validation + show-password, the request
 * queue, accept → room → score, reject, and vacancy create/edit/delete, by
 * watching the actual network responses.
 *
 *   PANEL_URL  panel origin (default http://localhost:5173)
 * Backend must be running on :8000.  Run:  node e2e_panel.mjs
 */
import { chromium } from "playwright";

const PANEL = process.env.PANEL_URL || "http://localhost:5173";
let ok = 0, fail = 0;
const chk = (name, cond, extra = "") => {
  cond = !!cond;
  console.log((cond ? "PASS" : "FAIL"), name, extra);
  cond ? ok++ : fail++;
};
const rows = (page) => page.locator("tbody tr").count();

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 850 } })).newPage();

const apiLog = [];
page.on("response", (r) => {
  if (r.url().includes("/api/")) apiLog.push(`${r.status()} ${r.request().method()} ${r.url().split("/api/v1")[1] ?? r.url()}`);
});
const consoleErrs = [];
page.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("Failed to load resource")) consoleErrs.push(m.text());
});

await page.goto(PANEL, { waitUntil: "domcontentloaded" });
const submit = page.getByRole("button", { name: "Kirish" });
await submit.waitFor({ timeout: 10000 });

// ---- #3: login validation ----
await page.locator("#phone").fill("123");      // too short (national digits only)
await page.locator("#phone").blur();
chk("invalid phone → submit disabled", await submit.isDisabled());
chk("invalid phone → error message", (await page.getByText("9 ta raqam").count()) > 0);
await page.locator("#phone").fill("911234567");
chk("auto-format groups digits (91 123 45 67)", (await page.locator("#phone").inputValue()) === "91 123 45 67",
  `(${await page.locator("#phone").inputValue()})`);

// ---- #3: show / hide password ----
await page.locator("#password").fill("secret123");
chk("password masked by default", (await page.locator("#password").getAttribute("type")) === "password");
await page.getByRole("button", { name: "Parolni ko'rsatish" }).click();
chk("show-password reveals text", (await page.locator("#password").getAttribute("type")) === "text");
await page.getByRole("button", { name: "Parolni yashirish" }).click();
chk("hide-password masks again", (await page.locator("#password").getAttribute("type")) === "password");

// ---- valid login ----
await page.locator("#phone").fill("900000000");
await page.locator("#password").fill("Interview2026!");
chk("valid input → submit enabled", await submit.isEnabled());
const loginP = page.waitForResponse((r) => r.url().includes("/interviewer/login"));
await submit.click();
chk("login API 200", (await loginP).status() === 200);
await page.getByRole("heading", { name: "Sinov intervyusi so'rovlari" }).waitFor({ timeout: 10000 });
await page.waitForTimeout(700);
chk("dashboard queue = 4", (await rows(page)) === 4, `(${await rows(page)})`);

// ---- accept → room ----
const acceptP = page.waitForResponse((r) => r.url().includes("/accept"));
const sessP = page.waitForResponse((r) => r.url().includes("/sessions/"));
await page.getByRole("button", { name: "Qabul qilish" }).first().click();
chk("accept API 200", (await acceptP).status() === 200);
chk("session API 200 (room context + token)", (await sessP).status() === 200);
await page.getByRole("heading", { name: "Baholash xonasi" }).waitFor({ timeout: 10000 });

// ---- submit score ----
const scoreP = page.waitForResponse((r) => r.url().includes("/score"));
await page.getByRole("button", { name: "Bahoni yuborish" }).click();
chk("score API 200", (await scoreP).status() === 200);
await page.getByRole("heading", { name: "Sinov intervyusi so'rovlari" }).waitFor({ timeout: 10000 });
await page.waitForTimeout(700);
chk("queue = 3 (completed dropped)", (await rows(page)) === 3, `(${await rows(page)})`);

// ---- reject ----
const rejP = page.waitForResponse((r) => r.url().includes("/reject"));
await page.getByRole("button", { name: "Rad etish" }).first().click();
chk("reject API 200", (await rejP).status() === 200);
await page.waitForTimeout(700);
chk("queue = 2 (rejected dropped)", (await rows(page)) === 2, `(${await rows(page)})`);

// ---- vacancies CRUD ----
const vacListP = page.waitForResponse((r) => r.url().includes("/interviewer/vacancies") && r.request().method() === "GET");
await page.getByRole("button", { name: "Vakansiyalar" }).click();
chk("vacancies list 200", (await vacListP).status() === 200);
await page.getByRole("heading", { name: "Vakansiyalar" }).waitFor({ timeout: 10000 });
await page.waitForTimeout(400);
chk("6 seed vacancies", (await rows(page)) === 6, `(${await rows(page)})`);

// create
await page.getByRole("button", { name: "Yangi vakansiya" }).click();
await page.getByLabel("Lavozim").fill("E2E Test Lavozim");
await page.getByLabel("Kompaniya").fill("E2E Co");
await page.getByLabel("Talablar").fill("E2E");
await page.getByLabel("Maosh").fill("-5");
const badP = page.waitForResponse((r) => r.url().includes("/interviewer/vacancies") && r.request().method() === "POST");
await page.getByRole("button", { name: "Saqlash" }).click();
chk("negative salary 422", (await badP).status() === 422);
await page.getByLabel("Maosh").fill("5000000");
const createP = page.waitForResponse((r) => r.url().includes("/interviewer/vacancies") && r.request().method() === "POST");
await page.getByRole("button", { name: "Saqlash" }).click();
chk("create vacancy 201", (await createP).status() === 201);
await page.waitForTimeout(400);
chk("7 vacancies after create", (await rows(page)) === 7, `(${await rows(page)})`);

// edit
await page.getByRole("button", { name: "Tahrirlash" }).first().click();
await page.getByLabel("Maosh").fill("9990000");
const editP = page.waitForResponse((r) => r.url().includes("/interviewer/vacancies/") && r.request().method() === "PUT");
await page.getByRole("button", { name: "Saqlash" }).click();
chk("edit vacancy 200 (PUT)", (await editP).status() === 200);
await page.waitForTimeout(400);

// delete the E2E row
await page.locator("tbody tr", { hasText: "E2E Test Lavozim" }).getByRole("button", { name: "O'chirish" }).click();
const delP = page.waitForResponse((r) => r.url().includes("/interviewer/vacancies/") && r.request().method() === "DELETE");
await page.getByRole("button", { name: "O'chirish" }).last().click(); // dialog confirm
chk("delete vacancy 200", (await delP).status() === 200);
await page.waitForTimeout(400);
chk("6 vacancies after delete", (await rows(page)) === 6, `(${await rows(page)})`);

// ---- logout ----
await page.getByRole("button", { name: "Chiqish" }).click();
await page.getByRole("button", { name: "Kirish" }).waitFor({ timeout: 5000 });
chk("logout → back to login", (await page.getByRole("button", { name: "Kirish" }).count()) > 0);

chk("no console errors", consoleErrs.length === 0, consoleErrs.join(" | "));
console.log("\nAPI calls observed:\n  " + apiLog.join("\n  "));
console.log(`\n=== ${ok} passed, ${fail} failed ===`);
await browser.close();
process.exit(fail ? 1 : 0);
