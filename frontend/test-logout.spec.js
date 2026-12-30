import { test, expect } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:5174";

const ROLES = [
  {
    name: "Admin",
    email: "admin@jeevandaan.demo",
    password: "Admin@123456",
    roleValue: "admin",
    dashboardPath: "/admin",
    profilePath: "/admin/profile",
    expectedHeading: "System Administration",
    expectedProfileHeading: "Admin User (Demo)",
  },
  {
    name: "Donor",
    email: "donor@jeevandaan.demo",
    password: "Donor@123456",
    roleValue: "donor",
    dashboardPath: "/donor",
    profilePath: "/donor/profile",
    expectedHeading: "Welcome back",
    expectedProfileHeading: "John Doe",
  },
  {
    name: "Hospital",
    email: "hospital@jeevandaan.demo",
    password: "Hospital@123456",
    roleValue: "hospital",
    dashboardPath: "/hospital",
    profilePath: "/hospital/profile",
    expectedHeading: "Hospital Operations",
    expectedProfileHeading: "City General Hospital",
  },
  {
    name: "Blood Lab",
    email: "bloodlab@jeevandaan.demo",
    password: "BloodLab@123456",
    roleValue: "blood-lab",
    dashboardPath: "/lab",
    profilePath: "/lab/profile",
    expectedHeading: "Blood Lab Operations",
    expectedProfileHeading: "Premium Blood Center",
  },
];

async function loginAs(page, account) {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', account.email);
  await page.fill('input[name="password"]', account.password);
  await page.click('button[type="submit"]');
  await page.waitForURL(`**${account.dashboardPath}`, { timeout: 15000 });
  await expect(page.locator(`text=${account.expectedHeading}`).first()).toBeVisible({
    timeout: 15000,
  });
}

async function seedSensitiveCache(page) {
  await page.evaluate(() => {
    localStorage.setItem("user", JSON.stringify({ stale: true }));
    localStorage.setItem("userData", JSON.stringify({ stale: true }));
    localStorage.setItem("jeevandaan_cached_profile", JSON.stringify({ stale: true }));
    sessionStorage.setItem("sensitive_session", "secret-session-value");
  });
}

async function assertSessionCleared(page) {
  await page.waitForURL("**/login", { timeout: 10000 });
  const storage = await page.evaluate(() => ({
    token: localStorage.getItem("token"),
    role: localStorage.getItem("role"),
    user: localStorage.getItem("user"),
    userData: localStorage.getItem("userData"),
    prefixed: localStorage.getItem("jeevandaan_cached_profile"),
    sessionLength: sessionStorage.length,
  }));

  expect(storage.token).toBeNull();
  expect(storage.role).toBeNull();
  expect(storage.user).toBeNull();
  expect(storage.userData).toBeNull();
  expect(storage.prefixed).toBeNull();
  expect(storage.sessionLength).toBe(0);
}

test.describe("Logout & Session Security Across All Roles", () => {
  for (const account of ROLES) {
    test(`${account.name}: profile logout, cancel, confirm, back nav & direct URL block`, async ({
      page,
    }) => {
      await loginAs(page, account);
      await seedSensitiveCache(page);

      // Navigate to role profile page
      await page.goto(`${BASE_URL}${account.profilePath}`);
      await page.waitForURL(`**${account.profilePath}`, { timeout: 10000 });
      await expect(page.locator(`text=${account.expectedProfileHeading}`).first()).toBeVisible({
        timeout: 15000,
      });

      // Verify Profile Logout button exists with Lucide SVG icon and red styling
      const profileLogoutBtn = page.getByRole("button", { name: "Profile Logout" });
      await expect(profileLogoutBtn).toBeVisible();
      await expect(profileLogoutBtn.locator("svg")).toBeVisible();
      const classAttr = await profileLogoutBtn.getAttribute("class");
      expect(classAttr).toMatch(/red|C8102E/);

      // Click Profile Logout -> confirmation dialog appears -> Cancel keeps session
      await profileLogoutBtn.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.locator("text=Confirm Logout")).toBeVisible();

      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).not.toBeVisible();
      expect(page.url()).toContain(account.profilePath);
      const tokenAfterCancel = await page.evaluate(() => localStorage.getItem("token"));
      expect(tokenAfterCancel).toBeTruthy();

      // Click Profile Logout again -> Confirm logs out
      await profileLogoutBtn.click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Logout", exact: true }).click();

      await assertSessionCleared(page);

      // Browser back button must not restore access to protected profile or dashboard
      await page.goBack();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/\/login/);

      // Direct protected URL access must redirect to /login
      await page.goto(`${BASE_URL}${account.dashboardPath}`);
      await expect(page).toHaveURL(/\/login/);

      await page.goto(`${BASE_URL}${account.profilePath}`);
      await expect(page).toHaveURL(/\/login/);
    });

    test(`${account.name}: sidebar logout & header user dropdown logout`, async ({ page }) => {
      // 1. Sidebar logout
      await loginAs(page, account);
      const sidebarLogoutBtn = page.getByRole("button", { name: "Sidebar Logout" });
      await expect(sidebarLogoutBtn).toBeVisible();
      await expect(sidebarLogoutBtn.locator("svg")).toBeVisible();

      await sidebarLogoutBtn.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Logout", exact: true }).click();
      await assertSessionCleared(page);

      // 2. Header user account dropdown logout
      await loginAs(page, account);
      const userMenuBtn = page.getByRole("button", { name: "User account menu" });
      await expect(userMenuBtn).toBeVisible();
      await userMenuBtn.click();

      const dropdownLogoutBtn = page.getByRole("button", { name: "Account menu logout" });
      await expect(dropdownLogoutBtn).toBeVisible();
      await dropdownLogoutBtn.click();

      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Logout", exact: true }).click();
      await assertSessionCleared(page);
    });
  }

  test("Switch accounts across all 4 roles without stale role or profile data", async ({ page }) => {
    const switchOrder = [ROLES[0], ROLES[1], ROLES[2], ROLES[3], ROLES[0]];

    for (let i = 0; i < switchOrder.length; i++) {
      const current = switchOrder[i];
      await loginAs(page, current);

      const storedRole = await page.evaluate(() => localStorage.getItem("role"));
      expect(storedRole).toBe(current.roleValue);

      // Visit profile and verify exact user identity (no stale name/email from previous session)
      await page.goto(`${BASE_URL}${current.profilePath}`);
      await expect(page.locator(`text=${current.expectedProfileHeading}`).first()).toBeVisible({
        timeout: 15000,
      });
      await expect(page.locator(`text=${current.email}`).first()).toBeVisible();

      // Verify previous account's profile heading is NOT rendered
      const prev = i > 0 ? switchOrder[i - 1] : null;
      if (prev && prev.email !== current.email) {
        await expect(page.locator(`text=${prev.email}`)).toHaveCount(0);
      }

      // Logout via sidebar before switching to next account
      if (i < switchOrder.length - 1) {
        await page.getByRole("button", { name: "Sidebar Logout" }).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await dialog.getByRole("button", { name: "Logout", exact: true }).click();
        await assertSessionCleared(page);
      }
    }
  });
});
