import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5174';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@jeevandaan.demo', password: 'Admin@123456', expectedRedirect: '/admin' },
  { role: 'Donor', email: 'donor@jeevandaan.demo', password: 'Donor@123456', expectedRedirect: '/donor' },
  { role: 'Hospital', email: 'hospital@jeevandaan.demo', password: 'Hospital@123456', expectedRedirect: '/hospital' },
  { role: 'Blood Lab', email: 'bloodlab@jeevandaan.demo', password: 'BloodLab@123456', expectedRedirect: '/lab' },
];

test.describe('Login Flow Tests for All Roles', () => {
  for (const account of DEMO_ACCOUNTS) {
    test(`Login as ${account.role} and verify redirect to dashboard`, async ({ page }) => {
      console.log(`\n🧪 Testing ${account.role} login...`);

      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      await page.fill('input[name="email"]', account.email);
      await page.fill('input[name="password"]', account.password);
      await page.click('button[type="submit"]');

      // Wait for navigation to expected redirect
      await page.waitForURL(`**${account.expectedRedirect}**`, { timeout: 10000 });

      const currentUrl = page.url();
      console.log(`  Current URL: ${currentUrl}`);
      console.log(`  Expected redirect: ${account.expectedRedirect}`);

      expect(currentUrl).toContain(account.expectedRedirect);

      // Check localStorage
      const token = await page.evaluate(() => localStorage.getItem('token'));
      const role = await page.evaluate(() => localStorage.getItem('role'));
      console.log(`  Token: ${token ? 'SET' : 'NOT SET'}`);
      console.log(`  Role in localStorage: ${role}`);

      expect(token).toBeTruthy();
      expect(role).toBe(account.role === 'Blood Lab' ? 'blood-lab' : account.role.toLowerCase());

      // Verify dashboard loaded (not still on login page)
      await expect(page.locator('input[name="email"]')).not.toBeVisible({ timeout: 3000 });

      console.log(`  ✅ ${account.role} login successful and redirected to dashboard!`);
    });
  }

  test('Verify login page shows demo account helper', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Check that demo account helper is visible
    await expect(page.locator('text=Quick Demo Account Helper')).toBeVisible();
    await expect(page.locator('button:has-text("Admin")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Donor")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Hospital")').first()).toBeVisible();
    await expect(page.locator('button:has-text("Blood Lab")').first()).toBeVisible();

    console.log('✅ Demo account helper is visible on login page');
  });
});