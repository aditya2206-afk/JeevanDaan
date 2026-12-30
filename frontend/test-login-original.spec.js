const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:5176';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@jeevandaan.demo', password: 'Admin@123456', expectedRedirect: '/admin' },
  { role: 'Donor', email: 'donor@jeevandaan.demo', password: 'Donor@123456', expectedRedirect: '/donor' },
  { role: 'Hospital', email: 'hospital@jeevandaan.demo', password: 'Hospital@123456', expectedRedirect: '/hospital' },
  { role: 'Blood Lab', email: 'bloodlab@jeevandaan.demo', password: 'BloodLab@123456', expectedRedirect: '/lab' },
];

test.describe('Login Flow Tests', () => {
  for (const account of DEMO_ACCOUNTS) {
    test(`Login as ${account.role} and verify redirect to dashboard`, async ({ page }) => {
      console.log(`\n🧪 Testing ${account.role} login...`);

      // Go to login page
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      // Take screenshot of login page
      await page.screenshot({ path: `login-${account.role.toLowerCase().replace(' ', '-')}-before.png` });

      // Fill in credentials
      await page.fill('input[name="email"]', account.email);
      await page.fill('input[name="password"]', account.password);

      // Click login button
      await page.click('button[type="submit"]');

      // Wait for navigation
      await page.waitForLoadState('networkidle');

      // Check the URL after login
      const currentUrl = page.url();
      console.log(`  Current URL: ${currentUrl}`);
      console.log(`  Expected redirect: ${account.expectedRedirect}`);

      // Verify redirect
      expect(currentUrl).toContain(account.expectedRedirect);

      // Take screenshot of dashboard
      await page.screenshot({ path: `dashboard-${account.role.toLowerCase().replace(' ', '-')}.png` });

      // Verify dashboard elements are present
      if (account.role === 'Admin') {
        await expect(page.locator('text=Overview, text=Verifications, text=Facilities')).toBeVisible({ timeout: 5000 });
      } else if (account.role === 'Donor') {
        await expect(page.locator('text=Overview, text=My Profile, text=Donation History')).toBeVisible({ timeout: 5000 });
      } else if (account.role === 'Hospital') {
        await expect(page.locator('text=Dashboard, text=Create Request, text=Inventory')).toBeVisible({ timeout: 5000 });
      } else if (account.role === 'Blood Lab') {
        await expect(page.locator('text=Dashboard, text=Inventory, text=Donor Records')).toBeVisible({ timeout: 5000 });
      }

      console.log(`  ✅ ${account.role} login successful and redirected to dashboard!`);

      // Logout for next test
      await page.click('button:has-text("Logout")');
      await page.waitForLoadState('networkidle');
    });
  }

  test('Verify login page shows demo account helper', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Check that demo account helper is visible
    await expect(page.locator('text=Quick Demo Account Helper')).toBeVisible();
    await expect(page.locator('text=Admin')).toBeVisible();
    await expect(page.locator('text=Donor')).toBeVisible();
    await expect(page.locator('text=Hospital')).toBeVisible();
    await expect(page.locator('text=Blood Lab')).toBeVisible();

    console.log('✅ Demo account helper is visible on login page');
  });
});