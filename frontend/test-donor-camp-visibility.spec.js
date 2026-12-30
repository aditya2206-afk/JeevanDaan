import { test, expect } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:5174";
const API_URL = process.env.TEST_API_URL || "http://127.0.0.1:5000";

function getISTParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

function addMinutesIST(baseDate, offsetMinutes) {
  const target = new Date(baseDate.getTime() + offsetMinutes * 60 * 1000);
  const p = getISTParts(target);
  return {
    dateStr: p.dateStr,
    hhmm: `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`,
  };
}

async function apiLogin(request, email, password) {
  const res = await request.post(`${API_URL}/api/auth/login`, {
    data: { email, password },
  });
  expect(res.ok()).toBeTruthy();
  return (await res.json()).data.token;
}

async function registerFreshDonor(request, suffix, label) {
  const email = `vis_${label}_${suffix}@jeevandaan.demo`;
  const password = "VisDonor@123";
  const randNine = String(Math.floor(100000000 + Math.random() * 899999999));
  const res = await request.post(`${API_URL}/api/auth/register`, {
    data: {
      role: "donor",
      fullName: `Vis ${label} ${suffix}`,
      email,
      password,
      phone: `6${randNine}`,
      bloodGroup: "A+",
      age: 27,
      gender: "Female",
      weight: 60,
      address: { street: "11 Drive", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
    },
  });
  expect(res.ok()).toBeTruthy();
  const id = (await res.json()).data.user.id;
  const token = await apiLogin(request, email, password);
  return { id, email, password, token };
}

async function uiLogin(page, email, password) {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/donor", { timeout: 15000 });
}

test.describe("Donor Camp Visibility & Genuine Donation History Isolation", () => {
  test("Hides Completed & Cancelled camps; records Donation History & cooldown only after Blood Lab confirmation", async ({
    page,
    request,
  }) => {
    const labToken = await apiLogin(request, "bloodlab@jeevandaan.demo", "BloodLab@123456");
    const suffix = Date.now();
    const now = new Date();
    const todayIST = getISTParts(now);
    const futureDate = addMinutesIST(now, 48 * 60).dateStr;
    const yesterdayDate = addMinutesIST(now, -24 * 60).dateStr;

    const successfulDonor = await registerFreshDonor(request, suffix, "Successful");
    const noShowDonor = await registerFreshDonor(request, suffix, "NoShow");
    const unregisteredDonor = await registerFreshDonor(request, suffix, "Unregistered");

    const createdCampIds = [];
    const createCamp = async (payload) => {
      const r = await request.post(`${API_URL}/api/blood-lab/camps`, {
        headers: { Authorization: `Bearer ${labToken}` },
        data: payload,
      });
      expect(r.ok()).toBeTruthy();
      const id = (await r.json()).data.camp._id;
      createdCampIds.push(id);
      return id;
    };

    try {
      // 1. Active Upcoming & Ongoing camps (must be visible)
      const upcomingTitle = `Visible Upcoming ${suffix}`;
      await createCamp({
        title: upcomingTitle,
        date: futureDate,
        time: { start: "10:00", end: "14:00" },
        location: { venue: "Upcoming Hall", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 20,
      });

      const ongoingStart = addMinutesIST(now, -20);
      const ongoingEnd = addMinutesIST(now, 60);
      const sameDay = ongoingStart.dateStr === ongoingEnd.dateStr;
      const ongoingTitle = `Visible Ongoing ${suffix}`;
      await createCamp({
        title: ongoingTitle,
        date: sameDay ? ongoingStart.dateStr : todayIST.dateStr,
        time: {
          start: sameDay ? ongoingStart.hhmm : "00:00",
          end: sameDay ? ongoingEnd.hhmm : "23:59",
        },
        location: { venue: "Ongoing Hall", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 20,
      });

      // 2. Cancelled camp (register noShowDonor before cancelling to verify cancelled camp stays hidden & adds no donation history/cooldown)
      const cancelledTitle = `Hidden Cancelled ${suffix}`;
      const cancelledId = await createCamp({
        title: cancelledTitle,
        date: futureDate,
        time: { start: "10:00", end: "14:00" },
        location: { venue: "Cancelled Hall", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 20,
      });
      expect(
        (
          await request.post(`${API_URL}/api/donor/camps/${cancelledId}/register`, {
            headers: { Authorization: `Bearer ${noShowDonor.token}` },
          })
        ).ok()
      ).toBeTruthy();
      expect(
        (
          await request.patch(`${API_URL}/api/blood-lab/camps/${cancelledId}/status`, {
            headers: { Authorization: `Bearer ${labToken}` },
            data: { status: "Cancelled" },
          })
        ).ok()
      ).toBeTruthy();

      // 3. Camp that completes: both successfulDonor and noShowDonor register BEFORE completion;
      //    ONLY successfulDonor gets a confirmed donation from Blood Lab!
      const completedTitle = `Completed Camp ${suffix}`;
      const completedId = await createCamp({
        title: completedTitle,
        date: futureDate,
        time: { start: "09:00", end: "12:00" },
        location: { venue: "Completed Hall", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 20,
      });

      expect(
        (
          await request.post(`${API_URL}/api/donor/camps/${completedId}/register`, {
            headers: { Authorization: `Bearer ${successfulDonor.token}` },
          })
        ).ok()
      ).toBeTruthy();
      expect(
        (
          await request.post(`${API_URL}/api/donor/camps/${completedId}/register`, {
            headers: { Authorization: `Bearer ${noShowDonor.token}` },
          })
        ).ok()
      ).toBeTruthy();

      // Blood Lab confirms successful donation ONLY for successfulDonor (linked to completedId)
      const confirmRes = await request.post(
        `${API_URL}/api/blood-lab/donors/donate/${successfulDonor.id}`,
        {
          headers: { Authorization: `Bearer ${labToken}` },
          data: {
            quantity: 1,
            bloodGroup: "A+",
            campId: completedId,
            remarks: "Confirmed camp donation",
          },
        }
      );
      expect(confirmRes.ok()).toBeTruthy();

      // Now move completedCamp to yesterday so its status becomes Completed
      expect(
        (
          await request.put(`${API_URL}/api/blood-lab/camps/${completedId}`, {
            headers: { Authorization: `Bearer ${labToken}` },
            data: { date: yesterdayDate, time: { start: "09:00", end: "12:00" } },
          })
        ).ok()
      ).toBeTruthy();

      // --- Verify Case A: Successful donor ---
      // API: Completed & Cancelled hidden from available camps; genuine donation history preserved; cooldown active
      const succCampsRes = await request.get(`${API_URL}/api/donor/camps?limit=50`, {
        headers: { Authorization: `Bearer ${successfulDonor.token}` },
      });
      const succCampTitles = (await succCampsRes.json()).data.camps.map((c) => c.title);
      expect(succCampTitles).not.toContain(completedTitle);
      expect(succCampTitles).not.toContain(cancelledTitle);
      expect(succCampTitles).toContain(upcomingTitle);
      expect(succCampTitles).toContain(ongoingTitle);

      await uiLogin(page, successfulDonor.email, successfulDonor.password);
      await expect(page.locator(`text=${completedTitle}`).first()).toBeVisible({ timeout: 15000 }); // Visible in Donation History!
      await expect(page.locator(`text=${cancelledTitle}`)).toHaveCount(0);
      await expect(
        page.locator("text=/You recently donated blood\\. You can donate again on/i").first()
      ).toBeVisible();

      await page.goto(`${BASE_URL}/donor/history`);
      await expect(page.locator(`text=${completedTitle}`).first()).toBeVisible({ timeout: 15000 });

      await page.goto(`${BASE_URL}/donor/camps`);
      await expect(page.locator(`text=${upcomingTitle}`).first()).toBeVisible({ timeout: 15000 });
      await expect(page.locator(`text=${ongoingTitle}`).first()).toBeVisible();
      await expect(page.locator(`text=${completedTitle}`)).toHaveCount(0);
      await expect(page.locator(`text=${cancelledTitle}`)).toHaveCount(0);

      // Logout successfulDonor before checking noShowDonor
      await page.getByRole("button", { name: "Sidebar Logout" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Logout", exact: true }).click();
      await page.waitForURL("**/login");

      // --- Verify Case B: Registered donor who did NOT donate ---
      const noShowHistRes = await request.get(`${API_URL}/api/donor/history`, {
        headers: { Authorization: `Bearer ${noShowDonor.token}` },
      });
      expect((await noShowHistRes.json()).data.history).toHaveLength(0);

      const noShowStatsRes = await request.get(`${API_URL}/api/donor/stats`, {
        headers: { Authorization: `Bearer ${noShowDonor.token}` },
      });
      const noShowStats = (await noShowStatsRes.json()).data;
      expect(noShowStats.totalDonations).toBe(0);
      expect(noShowStats.isEligible).toBe(true);

      await uiLogin(page, noShowDonor.email, noShowDonor.password);
      await expect(page.locator("text=No donation records yet").first()).toBeVisible({
        timeout: 15000,
      });
      await expect(page.locator(`text=${completedTitle}`)).toHaveCount(0);
      await expect(page.locator(`text=${cancelledTitle}`)).toHaveCount(0);

      await page.goto(`${BASE_URL}/donor/camps`);
      await expect(page.locator(`text=${upcomingTitle}`).first()).toBeVisible({ timeout: 15000 });
      await expect(page.locator(`text=${completedTitle}`)).toHaveCount(0);
      await expect(page.locator(`text=${cancelledTitle}`)).toHaveCount(0);

      // --- Verify Case C: Unregistered donor ---
      const unregHistRes = await request.get(`${API_URL}/api/donor/history`, {
        headers: { Authorization: `Bearer ${unregisteredDonor.token}` },
      });
      expect((await unregHistRes.json()).data.history).toHaveLength(0);

      const unregCampsRes = await request.get(`${API_URL}/api/donor/camps?limit=50`, {
        headers: { Authorization: `Bearer ${unregisteredDonor.token}` },
      });
      const unregTitles = (await unregCampsRes.json()).data.camps.map((c) => c.title);
      expect(unregTitles).not.toContain(completedTitle);
      expect(unregTitles).not.toContain(cancelledTitle);
      expect(unregTitles).toContain(upcomingTitle);
      expect(unregTitles).toContain(ongoingTitle);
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
