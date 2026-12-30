import { test, expect } from '@playwright/test';

test('Login flow and redirect test for Admin only - debug with API response', async ({ page }) => {
  const BASE_URL = 'http://localhost:5174';

  // Capture API response
  let loginResponseData = null;
  page.on('response', async response => {
    if (response.url().includes('/api/auth/login') && response.request().method() === 'POST') {
      console.log(`LOGIN API Response: ${response.status()}`);
      try {
        loginResponseData = await response.json();
        console.log('LOGIN API Data:', JSON.stringify(loginResponseData, null, 2));
      } catch(e) {
        console.log('Could not parse JSON');
      }
    }
  });

  const acc = { role: 'Admin', email: 'admin@jeevandaan.demo', password: 'Admin@123456', redirect: '/admin' };

  console.log(`\nTesting login for ${acc.role}...`);
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');

  await page.fill('input[name="email"]', acc.email);
  await page.fill('input[name="password"]', acc.password);
  await page.click('button[type="submit"]');

  // Wait a bit for navigation
  await page.waitForTimeout(5000);

  console.log('Current URL:', page.url());
  console.log('Login Response Data:', JSON.stringify(loginResponseData, null, 2));

  // Check localStorage
  const token = await page.evaluate(() => localStorage.getItem('token'));
  const role = await page.evaluate(() => localStorage.getItem('role'));
  console.log('LocalStorage token:', token ? 'SET' : 'NOT SET');
  console.log('LocalStorage role:', role);

  // Take screenshot
  await page.screenshot({ path: 'debug-after-submit.png' });
});