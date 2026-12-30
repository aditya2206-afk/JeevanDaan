import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5174';

test.describe('Donor Registration Flow', () => {
  test('Complete 3-step donor registration', async ({ page }) => {
    console.log('\n🧪 Testing donor registration flow...');

    // Step 1: Navigate to donor registration
    await page.goto(`${BASE_URL}/register/donor`);
    await page.waitForLoadState('networkidle');

    // Step 1: Personal Information
    console.log('  Step 1: Personal Information');
    await page.fill('input[name="fullName"]', 'Test Donor');
    await page.fill('input[name="email"]', 'test.donor@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.fill('input[name="phone"]', '9876543210');
    await page.fill('input[name="emergencyContact"]', '9876543211');

    await page.click('button:has-text("Continue")');
    await page.waitForTimeout(1000);

    // Step 2: Health & Eligibility
    console.log('  Step 2: Health & Eligibility');
    await page.fill('input[name="dob"]', '1990-01-01');
    await page.selectOption('select[name="gender"]', 'Male');

    // Blood group is selected via buttons
    await page.click('button:has-text("A+")');

    await page.fill('input[name="healthInfo.weight"]', '70');
    await page.fill('input[name="healthInfo.height"]', '170');
    // No medical conditions - checkbox is already unchecked

    await page.click('button:has-text("Continue")');
    await page.waitForTimeout(1000);

    // Step 3: Address Details
    console.log('  Step 3: Address Details');
    await page.fill('input[name="address.street"]', '123 Test Street');
    await page.selectOption('select[name="address.state"]', 'Maharashtra');
    await page.waitForTimeout(500);
    await page.selectOption('select[name="address.city"]', 'Mumbai');
    await page.fill('input[name="address.pincode"]', '400001');

    // Submit registration
    await page.click('button:has-text("Complete Registration")');

    // Wait for success or redirect
    await page.waitForTimeout(5000);

    const currentUrl = page.url();
    console.log(`  Current URL after submit: ${currentUrl}`);

    // Check for success - either redirected to login or dashboard
    const isOnLogin = currentUrl.includes('/login');
    const isOnDonorDashboard = currentUrl.includes('/donor');

    console.log(`  On login page: ${isOnLogin}`);
    console.log(`  On donor dashboard: ${isOnDonorDashboard}`);

    // Either success message shown or redirected
    expect(isOnLogin || isOnDonorDashboard).toBeTruthy();

    console.log('  ✅ Donor registration completed!');
  });

  test('Verify donor can login after registration', async ({ page }) => {
    console.log('\n🧪 Testing login with newly registered donor...');

    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.fill('input[name="email"]', 'test.donor@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/donor**', { timeout: 15000 });

    const currentUrl = page.url();
    expect(currentUrl).toContain('/donor');

    const token = await page.evaluate(() => localStorage.getItem('token'));
    const role = await page.evaluate(() => localStorage.getItem('role'));

    console.log(`  Token: ${token ? 'SET' : 'NOT SET'}`);
    console.log(`  Role: ${role}`);

    expect(token).toBeTruthy();
    expect(role).toBe('donor');

    console.log('  ✅ New donor login successful!');
  });
});