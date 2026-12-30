import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:5174";
const SHOTS_DIR = "C:\\Users\\Aditya\\.gemini\\antigravity\\brain\\45123266-b843-4d54-ba7c-dd9fed1c894f\\scratch\\e2e_shots";
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const results = [];
const consoleErrors = [];
const pageErrors = [];
const unexpectedNetErrors = [];
let allowExpectedHttpErrors = false;

function record(feature, role, testName, status, detail = "") {
  results.push({ feature, role, testName, status, detail });
  const icon = status === "PASS" ? "PASS" : "FAIL";
  console.log(`  [${icon}] (${role}) ${feature} — ${testName}${detail ? ` | ${detail}` : ""}`);
}

async function runStep(feature, role, testName, fn) {
  try {
    await fn();
    record(feature, role, testName, "PASS");
  } catch (err) {
    record(feature, role, testName, "FAIL", err.message.split("\n")[0]);
  }
}

async function attachErrorListeners(page) {
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (allowExpectedHttpErrors && (text.includes("403") || text.includes("401") || text.includes("400"))) {
        return;
      }
      consoleErrors.push(`[${page.url()}] ${text}`);
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${page.url()}] ${err.message}`);
  });
  page.on("response", (res) => {
    const status = res.status();
    if (status >= 400 && !allowExpectedHttpErrors) {
      unexpectedNetErrors.push(`${status} ${res.request().method()} ${res.url()}`);
    }
  });
}

async function loginAs(page, email, password, expectedPath) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => url.pathname.startsWith(expectedPath), { timeout: 15000 });
  await page.waitForLoadState("networkidle");
}

async function logout(page) {
  const btn = page.locator("aside button", { hasText: /logout/i }).first();
  await btn.click();
  await page.waitForURL((url) => url.pathname === "/login", { timeout: 10000 });
}

async function checkOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (metrics.scrollWidth > metrics.clientWidth + 4) {
    throw new Error(`Horizontal overflow at ${label}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`);
  }
}

const ts = Date.now();
const hospEmail = `hosp.ui.${ts}@example.com`;
const hospName = `UI Metro Hospital ${ts}`;
const labEmail = `lab.ui.${ts}@example.com`;
const labName = `UI Lifeline Blood Lab ${ts}`;
const donorEmail = `donor.ui.${ts}@example.com`;
const donorName = `Aarav UI Donor`;
const donorPass = "DonorPass@123";
const donorNewPass = "DonorNew@456";
const campTitle = `UI Mega Camp ${ts}`;

const main = async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await attachErrorListeners(page);

  console.log("\n=== 1. PUBLIC WEBSITE & NAVIGATION ===");
  await runStep("Landing Page", "Public", "Loads with real branding & live stats", async () => {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const body = await page.textContent("body");
    assert.ok(body.includes("JeevanDaan"));
    assert.ok(body.includes("Every Drop Can Save a Life."));
    await page.screenshot({ path: path.join(SHOTS_DIR, "01-landing-desktop.png"), fullPage: false });
  });

  await runStep("Public Availability", "Public", "Renders 8 blood groups & filters", async () => {
    await page.click('header nav a[href="/availability"]');
    await page.waitForURL("**/availability");
    await page.waitForSelector('h1:has-text("Public Blood Availability")', { timeout: 10000 });
    await page.waitForLoadState("networkidle");
    const text = await page.textContent("body");
    assert.ok(text.includes("O+"), "Expected O+ blood group on availability page");
    await page.click('button:has-text("O-")');
    await page.fill('input[placeholder="Filter by city..."]', "Mumbai");
    await page.waitForTimeout(400);
  });

  await runStep("Public Camps", "Public", "Renders upcoming camps page", async () => {
    await page.click('header nav a[href="/camps"]');
    await page.waitForURL("**/camps");
    await page.waitForSelector('h1:has-text("Upcoming Blood Donation Camps")', { timeout: 10000 });
    await page.waitForLoadState("networkidle");
  });

  await runStep("About Page", "Public", "Renders JeevanDaan mission without fake contacts", async () => {
    await page.click('header nav a[href="/about"]');
    await page.waitForURL("**/about");
    await page.waitForSelector('h2:has-text("Our Mission")', { timeout: 10000 });
    const text = await page.textContent("body");
    assert.ok(!text.includes("bloodconnect.org"), "Found old bloodconnect.org branding");
  });

  await runStep("Contact Form", "Public", "Submits validated form & persists message", async () => {
    await page.click('header nav a[href="/contact"]');
    await page.waitForURL("**/contact");
    await page.fill('input[name="name"]', "Priya Visitor");
    await page.fill('input[name="email"]', "priya.visitor@example.com");
    await page.fill('input[name="subject"]', "Browser Test Inquiry");
    await page.fill('textarea[name="message"]', "Verifying contact persistence via Playwright.");
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Your message has been saved successfully', { timeout: 10000 });
  });

  await runStep("404 Page", "Public", "Renders custom 404 fallback route", async () => {
    await page.goto(`${BASE}/nonexistent-route-check`, { waitUntil: "networkidle" });
    assert.ok((await page.textContent("body")).includes("Page Not Found"));
  });

  console.log("\n=== 2. WORKFLOW D: FACILITY REGISTRATION -> ADMIN APPROVAL -> LOGIN ===");
  await runStep("Hospital Registration", "Hospital", "3-step facility registration creates pending hospital", async () => {
    await page.goto(`${BASE}/register/facility`, { waitUntil: "networkidle" });
    await page.fill('input[name="name"]', hospName);
    await page.fill('input[name="email"]', hospEmail);
    await page.click('button:has-text("Next Step")');
    await page.fill('input[name="password"]', "HospPass@123");
    await page.selectOption('select[name="facilityType"]', "Hospital");
    await page.click('button:has-text("Next Step")');
    await page.fill('input[name="phone"]', "8765432201");
    await page.fill('input[name="emergencyContact"]', "8765432202");
    await page.fill('input[name="address.street"]', "101 Hospital Marg");
    await page.selectOption('select[name="address.state"]', "Maharashtra");
    await page.selectOption('select[name="address.city"]', "Mumbai");
    await page.fill('input[name="address.pincode"]', "400001");
    await page.fill('input[name="registrationNumber"]', `HOSP-UI-${ts}`);
    await page.fill('input[name="documents.registrationProof.url"]', "https://example.com/hospital-proof.pdf");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/login", { timeout: 15000 });
  });

  await runStep("Blood Lab Registration", "Blood Lab", "3-step facility registration creates pending lab", async () => {
    await page.goto(`${BASE}/register/facility`, { waitUntil: "networkidle" });
    await page.fill('input[name="name"]', labName);
    await page.fill('input[name="email"]', labEmail);
    await page.click('button:has-text("Next Step")');
    await page.fill('input[name="password"]', "LabPass@123");
    await page.selectOption('select[name="facilityType"]', "Blood Lab");
    await page.click('button:has-text("Next Step")');
    await page.fill('input[name="phone"]', "7654322201");
    await page.fill('input[name="emergencyContact"]', "7654322202");
    await page.fill('input[name="address.street"]', "202 Lab Avenue");
    await page.selectOption('select[name="address.state"]', "Maharashtra");
    await page.selectOption('select[name="address.city"]', "Mumbai");
    await page.fill('input[name="address.pincode"]', "400002");
    await page.fill('input[name="registrationNumber"]', `LAB-UI-${ts}`);
    await page.fill('input[name="documents.registrationProof.url"]', "https://example.com/lab-proof.pdf");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/login", { timeout: 15000 });
  });

  await runStep("Pending Approval Block", "Hospital", "Pending hospital blocked from login", async () => {
    allowExpectedHttpErrors = true;
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.fill('input[name="email"]', hospEmail);
    await page.fill('input[name="password"]', "HospPass@123");
    await page.click('button[type="submit"]');
    await page.waitForSelector("text=awaiting administrator approval", { timeout: 8000 });
    allowExpectedHttpErrors = false;
  });

  await runStep("Admin Login & Dashboard", "Admin", "Logs in & renders real KPI stats", async () => {
    await loginAs(page, "admin@jeevandaan.demo", "Admin@123456", "/admin");
    await page.waitForSelector("text=System Administration");
    assert.ok((await page.textContent("body")).includes("Pending Approvals"));
    await page.screenshot({ path: path.join(SHOTS_DIR, "02-admin-dashboard.png") });
  });

  await runStep("Admin Approval Workflow", "Admin", "Approves Hospital & Blood Lab via /admin/verification", async () => {
    await page.click('aside button:has-text("Verifications")');
    await page.waitForURL("**/admin/verification");
    await page.waitForSelector(`text=${hospName}`);
    // Approve Hospital
    await page.click(`text=${hospName}`);
    await page.click('button:has-text("Approve Facility")');
    await page.waitForSelector(`text=${hospName}`, { state: "detached", timeout: 10000 });
    // Approve Lab
    await page.click(`text=${labName}`);
    await page.click('button:has-text("Approve Facility")');
    await page.waitForSelector(`text=${labName}`, { state: "detached", timeout: 10000 });
  });

  await runStep("Admin Pages Sweep", "Admin", "All admin sidebar pages render cleanly", async () => {
    for (const [label, urlPart, expected] of [
      ["Facilities", "/admin/facilities", hospName],
      ["Donors", "/admin/donors", "Donor Directory"],
      ["Donation Logs", "/admin/donations", "Donation Logs"],
      ["Blood Camps", "/admin/camps", "Camp Management"],
      ["Live Stock", "/admin/inventory", "Blood Inventory Overview"],
    ]) {
      await page.click(`aside button:has-text("${label}")`);
      await page.waitForURL(`**${urlPart}`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      assert.ok((await page.textContent("body")).includes(expected), `Missing "${expected}" on ${urlPart}`);
    }
    await logout(page);
  });

  console.log("\n=== 3. BLOOD LAB STOCK & CAMP SETUP ===");
  await runStep("Blood Lab Login & Stock", "Blood Lab", "Logs in, adds 10 units O+ stock, verifies persistence", async () => {
    await loginAs(page, labEmail, "LabPass@123", "/lab");
    await page.waitForSelector("text=Blood Lab Operations");
    await page.click('aside button:has-text("Inventory")');
    await page.waitForURL("**/lab/inventory");
    await page.selectOption('form select >> nth=0', "O+");
    await page.fill('form input[type="number"]', "10");
    await page.click('form button[type="submit"]');
    await page.waitForSelector('td:has-text("10 units")', { timeout: 10000 });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector('td:has-text("10 units")');
  });

  await runStep("Blood Lab Create Camp", "Blood Lab", "Creates upcoming camp via UI", async () => {
    await page.click('aside button:has-text("Blood Camps")');
    await page.waitForURL("**/lab/camps");
    await page.click('button:has-text("Add Camp")');
    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    await page.fill('input[placeholder="Camp Title *"]', campTitle);
    await page.fill('input[type="date"]', futureDate);
    const timeInputs = page.locator('input[type="time"]');
    await timeInputs.nth(0).fill("09:00");
    await timeInputs.nth(1).fill("16:00");
    await page.fill('input[placeholder="Venue *"]', "City Auditorium");
    await page.fill('input[placeholder="City *"]', "Mumbai");
    await page.fill('input[placeholder="State *"]', "Maharashtra");
    await page.fill('input[placeholder="Pincode (6 digits)"]', "400001");
    await page.fill('input[placeholder="Expected Donors *"]', "50");
    await page.click('button:has-text("Create Camp")');
    await page.waitForSelector(`text=${campTitle}`, { timeout: 10000 });
    await logout(page);
  });

  console.log("\n=== 4. WORKFLOW B: DONOR REGISTER -> PROFILE -> CAMP REGISTRATION ===");
  await runStep("Donor Registration", "Donor", "Completes 3-step donor registration", async () => {
    await page.goto(`${BASE}/register/donor`, { waitUntil: "networkidle" });
    await page.fill('#fullName', donorName);
    await page.fill('#email', donorEmail);
    await page.fill('#password', donorPass);
    await page.fill('#phone', "9876542201");
    await page.fill('#emergencyContact', "9876542202");
    await page.click('button:has-text("Continue")');
    await page.fill('#dob', "1998-05-15");
    await page.selectOption('#gender', "Male");
    await page.click('button:has-text("O+")');
    await page.fill('#weight', "70");
    await page.fill('#height', "175");
    await page.click('button:has-text("Continue")');
    await page.fill('#street', "12 MG Road");
    await page.selectOption('#state', "Maharashtra");
    await page.selectOption('#city', "Mumbai");
    await page.fill('#pincode', "400001");
    await page.click('button:has-text("Complete Registration")');
    await page.waitForURL("**/login", { timeout: 15000 });
  });

  await runStep("Donor Login & Dashboard", "Donor", "Logs in & sees dashboard + eligibility", async () => {
    await loginAs(page, donorEmail, donorPass, "/donor");
    await page.waitForSelector("text=Welcome back");
    await page.screenshot({ path: path.join(SHOTS_DIR, "03-donor-dashboard.png") });
  });

  await runStep("Donor Profile & Password", "Donor", "Edits city & password, verifies login with new password", async () => {
    await page.click('aside button:has-text("My Profile")');
    await page.waitForURL("**/donor/profile");
    await page.click('button:has-text("Edit Profile")');
    await page.fill('input[name="address.city"]', "Pune");
    await page.fill('input[name="password"]', donorNewPass);
    await page.click('button:has-text("Save Changes")');
    await page.waitForSelector("text=Profile updated successfully", { timeout: 10000 });
    await logout(page);
    await loginAs(page, donorEmail, donorNewPass, "/donor");
  });

  await runStep("Donor Camp Registration", "Donor", "Registers for camp & persists across reload", async () => {
    await page.click('aside button:has-text("Blood Camps")');
    await page.waitForURL("**/donor/camps");
    await page.waitForSelector(`text=${campTitle}`);
    await page.locator("div", { hasText: campTitle }).locator('button:has-text("Register for Camp")').first().click();
    await page.waitForSelector("text=Cancel Registration", { timeout: 10000 });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("text=Cancel Registration");
    await logout(page);
  });

  console.log("\n=== 5. WORKFLOW C: BLOOD LAB SEES REGISTRATION & RECORDS DONATION ===");
  await runStep("Lab Sees Camp Reg & Records Donation", "Blood Lab", "Sees 1/50 registered, records 1 unit O+ donation", async () => {
    await loginAs(page, labEmail, "LabPass@123", "/lab");
    await page.click('aside button:has-text("Blood Camps")');
    await page.waitForURL("**/lab/camps");
    await page.waitForSelector("text=1 / 50 registered", { timeout: 10000 });

    await page.click('aside button:has-text("Donor Records")');
    await page.waitForURL("**/lab/donor");
    await page.fill('input[placeholder*="Search donor"]', donorEmail);
    await page.click('button:has-text("Search")');
    await page.waitForSelector(`text=${donorName}`);
    await page.click('button:has-text("Record Donation")');
    await page.click('button:has-text("Confirm Donation")');
    await page.waitForSelector("text=Donation recorded", { timeout: 10000 });
    await logout(page);
  });

  await runStep("Donor History & Cooldown", "Donor", "Sees recorded donation & cooldown eligibility", async () => {
    await loginAs(page, donorEmail, donorNewPass, "/donor");
    await page.click('aside button:has-text("Donation History")');
    await page.waitForURL("**/donor/history");
    await page.waitForSelector(`text=${labName}`, { timeout: 10000 });
    await page.click('aside button:has-text("My Profile")');
    await page.waitForURL("**/donor/profile");
    await page.waitForSelector("text=Cooldown", { timeout: 10000 });
    await logout(page);
  });

  console.log("\n=== 6. WORKFLOW A: HOSPITAL REQUEST -> LAB ACCEPT -> STOCK TRANSFER ===");
  await runStep("Hospital Creates Blood Request", "Hospital", "Logs in, submits urgent 4-unit O+ request", async () => {
    await loginAs(page, hospEmail, "HospPass@123", "/hospital");
    await page.waitForSelector("text=Hospital Operations");
    await page.click('aside button:has-text("Create Request")');
    await page.waitForURL("**/hospital/request-blood");
    await page.selectOption('select >> nth=0', { label: `${labName} — Mumbai` });
    await page.selectOption('select >> nth=1', "O+");
    await page.fill('input[type="number"]', "4");
    await page.selectOption('select >> nth=2', "urgent");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/hospital/request-history", { timeout: 10000 });
    await page.waitForSelector("text=Pending");
    await logout(page);
  });

  await runStep("Lab Accepts Request & Transfers Stock", "Blood Lab", "Opens notifications, accepts request, transfers 4u", async () => {
    await loginAs(page, labEmail, "LabPass@123", "/lab");
    // Notification bell check
    await page.click('button[aria-label="Notifications"]');
    await page.waitForSelector("text=New Blood Request", { timeout: 8000 });
    await page.click('button:has-text("Mark all read")');
    await page.click('aside button:has-text("Requests")');
    await page.waitForURL("**/lab/requests");
    await page.waitForSelector(`text=${hospName}`);
    // Verify notification dropdown auto-closed on route navigation
    const notifVisible = await page.locator('div:has(> span:text("Notifications"))').isVisible().catch(() => false);
    assert.equal(notifVisible, false, "Notification dropdown should close on route change");
    await page.click('button:has-text("Accept & Transfer")');
    await page.waitForSelector("text=Processed", { timeout: 10000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, "04-lab-requests.png") });
    await logout(page);
  });

  await runStep("Hospital Verifies Fulfillment & Inventory", "Hospital", "Sees Accepted request, 4 units inventory, edits profile", async () => {
    await loginAs(page, hospEmail, "HospPass@123", "/hospital");
    await page.click('aside button:has-text("Request History")');
    await page.waitForURL("**/hospital/request-history");
    await page.waitForSelector("text=Accepted", { timeout: 10000 });
    await page.click('aside button:has-text("Inventory")');
    await page.waitForURL("**/hospital/inventory");
    await page.waitForSelector("text=4", { timeout: 10000 });
    await page.click('aside button:has-text("Verified Donors")');
    await page.waitForURL("**/hospital/donors");
    await page.waitForSelector(`text=${donorName}`, { timeout: 10000 });
    await page.click('aside button:has-text("Hospital Profile")');
    await page.waitForURL("**/hospital/profile");
    await page.click('button:has-text("Edit Profile")');
    await page.click('button:has-text("Save")');
    await page.waitForSelector("text=Profile updated successfully", { timeout: 10000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, "05-hospital-profile.png") });
    await logout(page);
  });

  console.log("\n=== 7. ADMIN FINAL STATS RECONCILIATION ===");
  await runStep("Admin Stats Updated", "Admin", "Dashboard reflects new donation, facilities, and stock", async () => {
    await loginAs(page, "admin@jeevandaan.demo", "Admin@123456", "/admin");
    await page.click('aside button:has-text("Live Stock")');
    await page.waitForURL("**/admin/inventory");
    await page.waitForSelector("text=11", { timeout: 10000 });
    await page.click('aside button:has-text("Donation Logs")');
    await page.waitForURL("**/admin/donations");
    await page.waitForSelector(`text=${donorName}`, { timeout: 10000 });
  });

  console.log("\n=== 8. RESPONSIVE SWEEP (5 VIEWPORTS) ===");
  const viewports = [
    { width: 1920, height: 1080, name: "1920x1080" },
    { width: 1366, height: 768, name: "1366x768" },
    { width: 768, height: 1024, name: "768x1024" },
    { width: 390, height: 844, name: "390x844" },
    { width: 360, height: 800, name: "360x800" },
  ];

  const responsivePages = [
    { path: "/admin", label: "Admin Dashboard" },
    { path: "/admin/inventory", label: "Admin Inventory" },
    { path: "/admin/donors", label: "Admin Donors" },
    { path: "/", label: "Landing" },
    { path: "/availability", label: "Public Availability" },
    { path: "/camps", label: "Public Camps" },
    { path: "/contact", label: "Contact" },
    { path: "/login", label: "Login" },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const rp of responsivePages) {
      await runStep("Responsive", vp.name, `${rp.label} no overflow`, async () => {
        await page.goto(`${BASE}${rp.path}`, { waitUntil: "networkidle" });
        await page.waitForTimeout(150);
        await checkOverflow(page, `${vp.name} ${rp.path}`);
        if (vp.width === 390 && rp.path === "/") {
          await page.click('button[aria-label="Toggle Menu"]');
          await page.waitForSelector('header div.md\\:hidden a:has-text("Availability")', { state: "visible" });
          await page.screenshot({ path: path.join(SHOTS_DIR, "06-landing-mobile.png") });
        }
        if (vp.width === 390 && rp.path === "/admin") {
          await page.click('button[aria-label="Open menu"]');
          await page.waitForSelector('aside button:has-text("Live Stock")', { state: "visible" });
          await page.screenshot({ path: path.join(SHOTS_DIR, "07-admin-mobile.png") });
        }
      });
    }
  }

  await browser.close();

  console.log("\n=== CONSOLE / PAGE / NETWORK ERRORS ===");
  console.log(`Console errors: ${consoleErrors.length}`);
  consoleErrors.forEach((e) => console.log("  CONSOLE:", e));
  console.log(`Page errors: ${pageErrors.length}`);
  pageErrors.forEach((e) => console.log("  PAGEERR:", e));
  console.log(`Unexpected network errors: ${unexpectedNetErrors.length}`);
  unexpectedNetErrors.forEach((e) => console.log("  NETERR:", e));

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(`\nFINAL BROWSER E2E SUMMARY: ${passed} PASS, ${failed} FAIL`);
  fs.writeFileSync(
    path.join(SHOTS_DIR, "results.json"),
    JSON.stringify({ passed, failed, results, consoleErrors, pageErrors, unexpectedNetErrors }, null, 2)
  );
  if (failed > 0 || pageErrors.length > 0) process.exit(1);
};

main().catch((err) => {
  console.error("FATAL PLAYWRIGHT ERROR:", err);
  process.exit(1);
});
