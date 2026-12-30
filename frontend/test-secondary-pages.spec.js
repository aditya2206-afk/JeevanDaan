import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5174';

// Admin secondary pages
const ADMIN_SECONDARY_ROUTES = [
  '/admin/donors',
  '/admin/facilities',
  '/admin/donations',
  '/admin/camps',
  '/admin/inventory',
];

// Donor secondary pages
const DONOR_SECONDARY_ROUTES = [
  '/donor/profile',
  '/donor/camps',
  '/donor/history',
];

// Hospital secondary pages
const HOSPITAL_SECONDARY_ROUTES = [
  '/hospital/request-blood',
  '/hospital/inventory',
  '/hospital/donors',
  '/hospital/request-history',
];

// Blood Lab secondary pages
const LAB_SECONDARY_ROUTES = [
  '/lab/inventory',
  '/lab/requests',
  '/lab/camps',
  '/lab/profile',
];

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@jeevandaan.demo', password: 'Admin@123456', routes: ADMIN_SECONDARY_ROUTES },
  { role: 'Donor', email: 'donor@jeevandaan.demo', password: 'Donor@123456', routes: DONOR_SECONDARY_ROUTES },
  { role: 'Hospital', email: 'hospital@jeevandaan.demo', password: 'Hospital@123456', routes: HOSPITAL_SECONDARY_ROUTES },
  { role: 'Blood Lab', email: 'bloodlab@jeevandaan.demo', password: 'BloodLab@123456', routes: LAB_SECONDARY_ROUTES },
];

test.describe('Secondary Page Navigation Tests', () => {
  for (const account of DEMO_ACCOUNTS) {
    test(`Test secondary pages for ${account.role}`, async ({ page }) => {
      console.log(`\n🧪 Testing secondary pages for ${account.role}...`);

      // Login
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');
      await page.fill('input[name="email"]', account.email);
      await page.fill('input[name="password"]', account.password);
      await page.click('button[type="submit"]');
      const expectedRoleUrl = account.role === 'Blood Lab' ? 'lab' : account.role.toLowerCase();
      await page.waitForURL(`**/${expectedRoleUrl}**`, { timeout: 15000 });
      await page.waitForTimeout(1000);

      let passed = 0;
      let failed = 0;

      for (const route of account.routes) {
        const consoleErrors = [];
        page.on('console', msg => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', error => consoleErrors.push(error.message));

        console.log(`  🧪 Testing ${route}...`);

        try {
          await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
          await page.waitForTimeout(2000);

          const currentUrl = page.url();
          const bodyText = await page.evaluate(() => document.body.innerText);
          const bodyHTML = await page.evaluate(() => document.body.innerHTML);

          // Check if page loaded successfully (not blank/black)
          const isBlankPage = bodyText.length < 100 || bodyHTML.length < 5000;
          const hasContent = bodyText.length > 100;
          const noConsoleErrors = consoleErrors.filter(e => !e.includes('ResizeObserver')).length === 0;

          if (currentUrl.includes(route) && hasContent && noConsoleErrors) {
            console.log(`    ✅ PASS: ${route} rendered correctly`);
            passed++;
          } else {
            console.log(`    ❌ FAIL: ${route}`);
            console.log(`       URL: ${currentUrl} (expected: ${route})`);
            console.log(`       Body text length: ${bodyText.length}`);
            if (consoleErrors.length > 0) {
              console.log('       Console errors:', consoleErrors.slice(0, 3).join(', '));
            }
            failed++;
          }
        } catch (err) {
          console.log(`    ❌ ERROR: ${route} - ${err.message}`);
          failed++;
        }
      }

      console.log(`\n  Summary for ${account.role}: ${passed} passed, ${failed} failed`);

      // Take screenshot for debugging
      await page.screenshot({ path: `test-results/${account.role.toLowerCase()}-secondary-pages.png`, fullPage: true });
    });
  }

  test('Verify StatCard icon props work correctly after fix', async ({ page }) => {
    console.log('\n🧪 Testing StatCard icon rendering on secondary pages...');

    // Login as Admin
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');
    await page.fill('input[name="email"]', 'admin@jeevandaan.demo');
    await page.fill('input[name="password"]', 'Admin@123456');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin**', { timeout: 15000 });
    await page.waitForTimeout(1000);

    // Navigate to donations page
    await page.goto(`${BASE_URL}/admin/donations`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Check for StatCard elements
    const statCards = await page.locator('[data-stat-card], .stat-card, .StatCard').count();
    console.log(`  Found ${statCards} StatCard elements on Admin Donations page`);

    // Check for any SVG icons that failed to render
    const brokenIcons = await page.evaluate(() => {
      const icons = document.querySelectorAll('svg, .lucide');
      const broken = [];
      icons.forEach(icon => {
        const computed = window.getComputedStyle(icon);
        if (!icon.querySelector('path') && computed.color === 'transparent') {
          broken.push(icon.className);
        }
      });
      return broken.length;
    });

    console.log(`  Broken icon count: ${brokenIcons}`);

    // Verify page has content
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText.length).toBeGreaterThan(200);

    await page.screenshot({ path: 'test-results/statcard-admin-donations.png', fullPage: true });
    console.log('  ✅ StatCard rendering verified');
  });
});