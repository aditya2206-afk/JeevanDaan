import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5174';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@jeevandaan.demo', password: 'Admin@123456', expectedRedirect: '/admin' },
  { role: 'Donor', email: 'donor@jeevandaan.demo', password: 'Donor@123456', expectedRedirect: '/donor' },
  { role: 'Hospital', email: 'hospital@jeevandaan.demo', password: 'Hospital@123456', expectedRedirect: '/hospital' },
  { role: 'Blood Lab', email: 'bloodlab@jeevandaan.demo', password: 'BloodLab@123456', expectedRedirect: '/lab' },
];

test.describe('Dashboard Content Verification', () => {
  for (const account of DEMO_ACCOUNTS) {
    test(`Dashboard content renders for ${account.role}`, async ({ page }) => {
      const consoleErrors = [];
      const consoleWarnings = [];

      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
        if (msg.type() === 'warning') {
          consoleWarnings.push(msg.text());
        }
      });

      page.on('pageerror', error => {
        consoleErrors.push(error.message);
      });

      console.log(`\n🧪 Testing ${account.role} dashboard content...`);

      // Login
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      await page.fill('input[name="email"]', account.email);
      await page.fill('input[name="password"]', account.password);
      await page.click('button[type="submit"]');

      // Wait for navigation
      await page.waitForURL(`**${account.expectedRedirect}**`, { timeout: 10000 });

      // Wait for dashboard to fully render
      await page.waitForTimeout(3000);

      const currentUrl = page.url();
      console.log(`  Current URL: ${currentUrl}`);

      // Check for console errors
      if (consoleErrors.length > 0) {
        console.log(`  ❌ CONSOLE ERRORS:`);
        consoleErrors.forEach(err => console.log(`    - ${err}`));
      } else {
        console.log(`  ✅ No console errors`);
      }

      if (consoleWarnings.length > 0) {
        console.log(`  ⚠️ CONSOLE WARNINGS:`);
        consoleWarnings.forEach(warn => console.log(`    - ${warn}`));
      }

      // Check if page has actual content (not blank)
      const bodyText = await page.evaluate(() => document.body.innerText);
      const bodyHTML = await page.evaluate(() => document.body.innerHTML);

      console.log(`  Body text length: ${bodyText.length}`);
      console.log(`  Body HTML length: ${bodyHTML.length}`);

      // Check for key dashboard elements
      const hasSidebar = await page.locator('aside, nav[aria-label="sidebar"], .sidebar').first().isVisible({ timeout: 2000 }).catch(() => false);
      const hasMainContent = await page.locator('main, .main-content, [role="main"]').first().isVisible({ timeout: 2000 }).catch(() => false);
      const hasHeader = await page.locator('header, .header, nav[role="banner"]').first().isVisible({ timeout: 2000 }).catch(() => false);

      console.log(`  Has sidebar: ${hasSidebar}`);
      console.log(`  Has main content: ${hasMainContent}`);
      console.log(`  Has header: ${hasHeader}`);

      // Check for dashboard-specific content - check each text element individually
      let hasDashboardContent = false;
      if (account.role === 'Admin') {
        const texts = ['System Administration', 'Total Donors', 'Total Facilities', 'Total Donations'];
        for (const text of texts) {
          const visible = await page.locator(`text=${text}`).first().isVisible({ timeout: 1000 }).catch(() => false);
          if (visible) { hasDashboardContent = true; break; }
        }
      } else if (account.role === 'Donor') {
        const texts = ['Welcome back', 'Total Donations', 'Lives Impacted', 'Donor Level'];
        for (const text of texts) {
          const visible = await page.locator(`text=${text}`).first().isVisible({ timeout: 1000 }).catch(() => false);
          if (visible) { hasDashboardContent = true; break; }
        }
      } else if (account.role === 'Hospital') {
        const texts = ['Hospital Operations', 'Total Units', 'Blood Types', 'Blood Inventory'];
        for (const text of texts) {
          const visible = await page.locator(`text=${text}`).first().isVisible({ timeout: 1000 }).catch(() => false);
          if (visible) { hasDashboardContent = true; break; }
        }
      } else if (account.role === 'Blood Lab') {
        const texts = ['Blood Lab Operations', 'Total Camps', 'Total Donors', 'Blood Inventory'];
        for (const text of texts) {
          const visible = await page.locator(`text=${text}`).first().isVisible({ timeout: 1000 }).catch(() => false);
          if (visible) { hasDashboardContent = true; break; }
        }
      }

      console.log(`  Has dashboard content: ${hasDashboardContent}`);

      // Take screenshot for debugging
      await page.screenshot({ path: `test-results/${account.role.toLowerCase()}-dashboard.png`, fullPage: true });

      // Assertions
      expect(consoleErrors.length).toBe(0);
      expect(bodyText.length).toBeGreaterThan(100);
      expect(hasSidebar || hasMainContent || hasHeader).toBeTruthy();
      expect(hasDashboardContent).toBeTruthy();

      console.log(`  ✅ ${account.role} dashboard content verified!`);
    });
  }

  test('Direct navigation to protected routes after login', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', error => consoleErrors.push(error.message));

    // Login as Admin first
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');
    await page.fill('input[name="email"]', 'admin@jeevandaan.demo');
    await page.fill('input[name="password"]', 'Admin@123456');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin**', { timeout: 10000 });
    await page.waitForTimeout(2000);

    // Test direct navigation to each dashboard
    const routes = ['/admin', '/donor', '/hospital', '/lab'];
    for (const route of routes) {
      console.log(`\n🧪 Testing direct navigation to ${route}...`);
      await page.goto(`${BASE_URL}${route}`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);

      const bodyText = await page.evaluate(() => document.body.innerText);
      console.log(`  Body text length: ${bodyText.length}`);
      console.log(`  Console errors: ${consoleErrors.length}`);

      if (consoleErrors.length > 0) {
        consoleErrors.forEach(err => console.log(`    - ${err}`));
      }

      // Should not redirect to login (since already authenticated)
      const currentUrl = page.url();
      expect(currentUrl).toContain(route);
    }
  });
});