import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5174';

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

      // Listen for console messages
      page.on('console', msg => {
        if (msg.type() === 'error' || msg.text().includes('Login')) {
          console.log(`  Console: ${msg.text()}`);
        }
      });

      // Listen for API responses
      page.on('response', response => {
        if (response.url().includes('/api/auth/login')) {
          console.log(`  API Response: ${response.status()} ${response.statusText()}`);
          response.json().then(data => console.log(`  API Data:`, JSON.stringify(data, null, 2)));
        }
      });

      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      // Check form elements
      const emailInput = page.locator('input[name="email"]');
      const passwordInput = page.locator('input[name="password"]');
      const submitBtn = page.locator('button[type="submit"]');

      console.log(`  Email input visible: ${await emailInput.isVisible()}`);
      console.log(`  Password input visible: ${await passwordInput.isVisible()}`);
      console.log(`  Submit button visible: ${await submitBtn.isVisible()}`);

      await emailInput.fill(account.email);
      await passwordInput.fill(account.password);

      // Check if form data was filled
      console.log(`  Email value: ${await emailInput.inputValue()}`);
      console.log(`  Password value: ${await passwordInput.inputValue()}`);

      await submitBtn.click();

      // Wait for navigation to expected redirect
      await page.waitForURL(`**${account.expectedRedirect}**`, { timeout: 10000 });

      const currentUrl = page.url();
      console.log(`  Current URL: ${currentUrl}`);
      console.log(`  Expected redirect: ${account.expectedRedirect}`);

      // Check if we're still on login page - check for error message
      const errorMsg = await page.locator('.bg-red-50, .text-red-800, [class*="error"]').first().textContent().catch(() => null);
      if (errorMsg) {
        console.log(`  Error message: ${errorMsg}`);
      }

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
});