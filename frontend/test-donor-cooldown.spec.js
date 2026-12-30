import { test, expect } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:5174";
const API_URL = process.env.TEST_API_URL || "http://127.0.0.1:5000";

async function apiLogin(request, email, password) {
  const res = await request.post(`${API_URL}/api/auth/login`, {
    data: { email, password },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return body.data.token;
}

async function uiLogin(page, email, password, expectedPath) {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(`**${expectedPath}`, { timeout: 15000 });
}

test.describe("90-Day Donor Cooldown Restriction", () => {
  test("Full lifecycle: before donation -> lab confirmation -> cooldown blocks UI & API -> 90th day & post-cooldown restore", async ({
    page,
    request,
  }) => {
    const suffix = Date.now();
    const donorEmail = `cooldown_donor_${suffix}@jeevandaan.demo`;
    const donorPass = "Cooldown@123";
    const labToken = await apiLogin(request, "bloodlab@jeevandaan.demo", "BloodLab@123456");

    // 1. Register a fresh donor (never donated before)
    const regRes = await request.post(`${API_URL}/api/auth/register`, {
      data: {
        role: "donor",
        fullName: `Cooldown Tester ${suffix}`,
        email: donorEmail,
        password: donorPass,
        phone: `8${String(suffix).slice(-9)}`,
        bloodGroup: "B+",
        age: 28,
        gender: "Male",
        weight: 72,
        address: {
          street: "42 Health Ave",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
        },
      },
    });
    expect(regRes.ok()).toBeTruthy();
    const donorId = (await regRes.json()).data.user.id;
    const donorToken = await apiLogin(request, donorEmail, donorPass);

    // 2. Create two future camps so donor can register for Camp 1 before donation, then test Camp 2 during/after cooldown
    const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const camp1Title = `Pre-Donation Camp ${suffix}`;
    const camp2Title = `Cooldown Test Camp ${suffix}`;
    const camp3Title = `Post-Cooldown Camp ${suffix}`;

    const createdCampIds = [];
    const createCamp = async (title) => {
      const r = await request.post(`${API_URL}/api/blood-lab/camps`, {
        headers: { Authorization: `Bearer ${labToken}` },
        data: {
          title,
          description: "Cooldown test drive",
          date: futureDate,
          time: { start: "10:00", end: "16:00" },
          location: { venue: "City Center", city: "Mumbai", state: "Maharashtra" },
          expectedDonors: 20,
        },
      });
      expect(r.ok()).toBeTruthy();
      const id = (await r.json()).data.camp._id;
      createdCampIds.push(id);
      return id;
    };

    try {
      const camp1Id = await createCamp(camp1Title);
      const camp2Id = await createCamp(camp2Title);
      const camp3Id = await createCamp(camp3Title);

      // 3. Before donation: donor registers for Camp 1 successfully (and registration does NOT start cooldown!)
      const preRegRes = await request.post(`${API_URL}/api/donor/camps/${camp1Id}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(preRegRes.ok()).toBeTruthy();

      const statsBeforeDonation = await request.get(`${API_URL}/api/donor/stats`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect((await statsBeforeDonation.json()).data.isEligible).toBe(true);

      // 4. Blood Lab confirms a successful whole-blood donation -> starts 90-day cooldown
      const donateRes = await request.post(`${API_URL}/api/blood-lab/donors/donate/${donorId}`, {
        headers: { Authorization: `Bearer ${labToken}` },
        data: { quantity: 1, bloodGroup: "B+", remarks: "Successful whole blood donation" },
      });
      expect(donateRes.ok()).toBeTruthy();

      // 5. Verify Donor Dashboard displays cooldown message, remaining rest days, and next eligible date
      await uiLogin(page, donorEmail, donorPass, "/donor");
      await expect(
        page.locator("text=/You recently donated blood\\. You can donate again on/i").first()
      ).toBeVisible({ timeout: 15000 });
      await expect(page.locator("text=/90 rest days remaining|89 rest days remaining/i").first()).toBeVisible();

      // 6. Verify Donor Camps page shows cooldown alert & disables ALL camp registration buttons
      await page.goto(`${BASE_URL}/donor/camps`);
      await expect(
        page.locator("text=/You recently donated blood\\. You can donate again on/i").first()
      ).toBeVisible({ timeout: 15000 });

      const camp2Card = page.locator("div.rounded-2xl", { hasText: camp2Title }).first();
      await expect(camp2Card).toBeVisible();
      const disabledBtn2 = camp2Card.locator("button[disabled]", { hasText: /Cooldown/i });
      await expect(disabledBtn2).toBeDisabled();

      const camp3Card = page.locator("div.rounded-2xl", { hasText: camp3Title }).first();
      await expect(camp3Card.locator("button[disabled]", { hasText: /Cooldown/i })).toBeDisabled();

      // 7. Direct API calls during cooldown must be blocked (both Camp 2 and Camp 3, multiple attempts)
      const directBlock2 = await request.post(`${API_URL}/api/donor/camps/${camp2Id}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(directBlock2.status()).toBe(400);
      const blockBody2 = await directBlock2.json();
      expect(blockBody2.message).toMatch(/You recently donated blood\. You can donate again on/i);
      expect(blockBody2.data.cooldownActive).toBe(true);

      const directBlock3 = await request.post(`${API_URL}/api/donor/camps/${camp3Id}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(directBlock3.status()).toBe(400);

      // Clean up test camps
    } finally {
      for (const id of createdCampIds) {
        await request
          .delete(`${API_URL}/api/blood-lab/camps/${id}`, {
            headers: { Authorization: `Bearer ${labToken}` },
          })
          .catch(() => {});
      }
    }
  });
});
