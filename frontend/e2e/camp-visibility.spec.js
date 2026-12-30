import { test, expect } from '@playwright/test';

test.describe('Blood Camp Visibility & Registration Flow', () => {

  test('Blood Lab creates camp and Donor sees it as Upcoming', async ({ page, request }) => {
    // 1. Log in as Blood Lab
    await page.goto('/login');
    await page.fill('input[type="email"]', 'bloodlab@jeevandaan.demo');
    await page.fill('input[type="password"]', 'BloodLab@123456');
    await page.click('button[type="submit"]');

    // Wait for dashboard navigation
    await expect(page).toHaveURL(/\/lab\/dashboard|\/lab/);

    // Navigate to Blood Lab Camps page
    await page.goto('/lab/camps');
    await expect(page).toHaveURL('/lab/camps');

    // Create a unique camp title
    const uniqueTitle = `Automated Camp Test ${Date.now()}`;

    // Click on create camp button if modal or form is used
    const createButton = page.locator('button:has-text("Create Camp"), button:has-text("Add Camp"), button:has-text("Schedule Camp")');
    if (await createButton.count() > 0) {
      await createButton.first().click();
    }

    // Fill camp details
    await page.fill('input[name="title"], input[placeholder*="Title"], input[placeholder*="Camp Name"]', uniqueTitle);
    await page.fill('textarea[name="description"], textarea[placeholder*="Description"]', 'Test camp description');

    // Set date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    await page.fill('input[type="date"]', dateStr);

    // Times
    const startTimeInput = page.locator('input[name="startTime"], input[name="time.start"]').first();
    if (await startTimeInput.count() > 0) {
      await startTimeInput.fill('09:00');
      await page.fill('input[name="endTime"], input[name="time.end"]', '17:00');
    }

    // Location
    await page.fill('input[name="venue"], input[placeholder*="Venue"]', 'Central Hall');
    await page.fill('input[name="city"], input[placeholder*="City"]', 'Mumbai');

    // Submit camp form
    await page.click('button[type="submit"]:has-text("Create"), button[type="submit"]:has-text("Save"), button:has-text("Submit")');

    // Verify camp appears in lab list as Upcoming
    await expect(page.locator(`text=${uniqueTitle}`)).toBeVisible();

    // 2. Log out and Log in as Donor
    await page.goto('/login');
    await page.fill('input[type="email"]', 'donor@jeevandaan.demo');
    await page.fill('input[type="password"]', 'Donor@123456');
    await page.click('button[type="submit"]');

    // Wait for dashboard navigation
    await expect(page).toHaveURL(/\/donor\/dashboard|\/donor/);

    // Navigate to Donor Camps page
    await page.goto('/donor/camps');
    await expect(page).toHaveURL('/donor/camps');

    // 3. Verify camp is visible to donor as Upcoming
    await expect(page.locator(`text=${uniqueTitle}`)).toBeVisible();

    // Check status badge and details
    const campCard = page.locator(`div:has-text("${uniqueTitle}")`).first();
    await expect(campCard).toContainText('Upcoming');
    await expect(campCard).toContainText('Premium Blood Center');
  });

});
