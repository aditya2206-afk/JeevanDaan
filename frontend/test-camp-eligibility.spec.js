import { test, expect } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:5174";
const API_URL = process.env.TEST_API_URL || "http://127.0.0.1:5000";

function getISTParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function addMinutesIST(baseDate, offsetMinutes) {
  const target = new Date(baseDate.getTime() + offsetMinutes * 60 * 1000);
  const p = getISTParts(target);
  return {
    dateStr: p.dateStr,
    hhmm: `${pad(p.hour)}:${pad(p.minute)}`,
    dateObj: target,
  };
}

async function apiLogin(request, email, password) {
  const res = await request.post(`${API_URL}/api/auth/login`, {
    data: { email, password },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return body.data.token;
}

async function uiLoginDonor(page) {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', "donor@jeevandaan.demo");
  await page.fill('input[name="password"]', "Donor@123456");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/donor", { timeout: 15000 });
}

test.describe("Camp Registration Eligibility (Frontend + Backend IST)", () => {
  test("Allows registration for Upcoming & Ongoing camps, enforces capacity/cancelled/completed/duplicate, and auto-refreshes without reload", async ({
    page,
    request,
  }) => {
    const labToken = await apiLogin(request, "bloodlab@jeevandaan.demo", "BloodLab@123456");
    const donorToken = await apiLogin(request, "donor@jeevandaan.demo", "Donor@123456");
    const adminToken = await apiLogin(request, "admin@jeevandaan.demo", "Admin@123456");

    const now = new Date();
    const todayIST = getISTParts(now);

    // Ensure safe time windows on today's IST date (or tomorrow if near midnight)
    const isNearDayEnd = todayIST.hour >= 22;
    const futureDay = addMinutesIST(now, 24 * 60).dateStr;

    const upcomingCampDate = isNearDayEnd ? futureDay : todayIST.dateStr;
    const upcomingStart = isNearDayEnd ? "10:00" : addMinutesIST(now, 60).hhmm;
    const upcomingEnd = isNearDayEnd ? "12:00" : addMinutesIST(now, 120).hhmm;

    const createdIds = [];

    const createCamp = async (payload) => {
      const res = await request.post(`${API_URL}/api/blood-lab/camps`, {
        headers: { Authorization: `Bearer ${labToken}` },
        data: payload,
      });
      expect(res.ok()).toBeTruthy();
      const body = await res.json();
      const id = body.data.camp._id;
      createdIds.push(id);
      return id;
    };

    try {
      const suffix = Date.now();

      // 1. Upcoming camp
      const upcomingTitle = `Upcoming Camp ${suffix}`;
      const upcomingId = await createCamp({
        title: upcomingTitle,
        description: "Upcoming test camp",
        date: upcomingCampDate,
        time: { start: upcomingStart, end: upcomingEnd },
        location: { venue: "City Hall", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 10,
      });

      // 2. Ongoing camp (started 30m ago, ends 60m from now; fallback to tomorrow if near midnight boundary)
      const ongoingStart = addMinutesIST(now, -30);
      const ongoingEnd = addMinutesIST(now, 60);
      const ongoingSameDay = ongoingStart.dateStr === ongoingEnd.dateStr;
      const ongoingTitle = `Ongoing Camp ${suffix}`;
      const ongoingId = await createCamp({
        title: ongoingTitle,
        description: "Ongoing test camp",
        date: ongoingSameDay ? ongoingStart.dateStr : todayIST.dateStr,
        time: {
          start: ongoingSameDay ? ongoingStart.hhmm : "00:00",
          end: ongoingSameDay ? ongoingEnd.hhmm : "23:59",
        },
        location: { venue: "Central Square", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 10,
      });

      // 3. Cancelled camp (active window but Cancelled)
      const cancelledTitle = `Cancelled Camp ${suffix}`;
      const cancelledId = await createCamp({
        title: cancelledTitle,
        description: "Cancelled test camp",
        date: upcomingCampDate,
        time: { start: upcomingStart, end: upcomingEnd },
        location: { venue: "North Wing", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 10,
      });
      const cancelStatusRes = await request.patch(
        `${API_URL}/api/blood-lab/camps/${cancelledId}/status`,
        {
          headers: { Authorization: `Bearer ${labToken}` },
          data: { status: "Cancelled" },
        }
      );
      expect(cancelStatusRes.ok()).toBeTruthy();

      // 4. Full camp (expectedDonors: 1, pre-filled by another registered donor via admin or secondary donor, or we register via donorToken -> wait, let's verify capacity via UI after donor registers on a capacity=1 camp OR create second donor? Let's test via a newly registered temp donor!)
      const tempDonorEmail = `tempdonor_${suffix}@jeevandaan.demo`;
      const regDonorRes = await request.post(`${API_URL}/api/auth/register`, {
        data: {
          role: "donor",
          fullName: "Capacity Test Donor",
          email: tempDonorEmail,
          password: "TempDonor@123",
          phone: `9${String(suffix).slice(-9)}`,
          bloodGroup: "O+",
          age: 26,
          gender: "Male",
          weight: 68,
          address: { street: "10 Park Rd", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
        },
      });
      expect(regDonorRes.ok()).toBeTruthy();
      const tempToken = await apiLogin(request, tempDonorEmail, "TempDonor@123");

      const fullTitle = `Full Ongoing Camp ${suffix}`;
      const fullId = await createCamp({
        title: fullTitle,
        description: "Capacity 1 ongoing camp",
        date: ongoingSameDay ? ongoingStart.dateStr : todayIST.dateStr,
        time: {
          start: ongoingSameDay ? ongoingStart.hhmm : "00:00",
          end: ongoingSameDay ? ongoingEnd.hhmm : "23:59",
        },
        location: { venue: "East Pavilion", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 1,
      });
      // Temp donor takes the only spot
      const fillRes = await request.post(`${API_URL}/api/donor/camps/${fullId}/register`, {
        headers: { Authorization: `Bearer ${tempToken}` },
      });
      expect(fillRes.ok()).toBeTruthy();

      // 5. Completed camp (create upcoming camp then update its date/time to yesterday/past via admin or API? Wait: updateBloodCamp allows past date, or let's check via UI clock!)
      const completedTitle = `Past Camp ${suffix}`;
      const completedId = await createCamp({
        title: completedTitle,
        description: "Past camp for completed check",
        date: upcomingCampDate,
        time: { start: upcomingStart, end: upcomingEnd },
        location: { venue: "West Hall", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 5,
      });
      const yesterday = addMinutesIST(now, -24 * 60).dateStr;
      const makePastRes = await request.put(`${API_URL}/api/blood-lab/camps/${completedId}`, {
        headers: { Authorization: `Bearer ${labToken}` },
        data: {
          date: yesterday,
          time: { start: "09:00", end: "11:00" },
        },
      });
      expect(makePastRes.ok()).toBeTruthy();

      // Log in as main demo donor in browser and visit /donor/camps
      await uiLoginDonor(page);
      await page.goto(`${BASE_URL}/donor/camps`);
      await page.waitForSelector(`text=${ongoingTitle}`, { timeout: 15000 });

      // Check Ongoing Camp: badge is Ongoing, Register button is ENABLED, click registers!
      const ongoingCard = page.locator("div.rounded-2xl", { hasText: ongoingTitle }).first();
      await expect(ongoingCard.locator("text=Ongoing").first()).toBeVisible();
      const ongoingBtn = ongoingCard.getByRole("button", { name: "Register for Camp" });
      await expect(ongoingBtn).toBeEnabled();
      await ongoingBtn.click();

      // After registering on Ongoing camp, button becomes disabled Registered (Ongoing) & duplicate API call returns 409
      await expect(ongoingCard.getByRole("button", { name: /Registered \(Ongoing\)/i })).toBeDisabled();
      const dupRes = await request.post(`${API_URL}/api/donor/camps/${ongoingId}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(dupRes.status()).toBe(409);

      // Check Upcoming Camp: badge is Upcoming, Register button enabled & registers
      const upcomingCard = page.locator("div.rounded-2xl", { hasText: upcomingTitle }).first();
      await expect(upcomingCard.locator("text=Upcoming").first()).toBeVisible();
      const upcomingBtn = upcomingCard.getByRole("button", { name: "Register for Camp" });
      await expect(upcomingBtn).toBeEnabled();
      await upcomingBtn.click();
      await expect(
        upcomingCard.getByRole("button", { name: /Cancel Registration/i })
      ).toBeVisible();

      // Check Cancelled Camp: hidden from Available Camps AND API rejects 400
      await expect(page.locator(`text=${cancelledTitle}`)).toHaveCount(0);
      const cancelApiRes = await request.post(`${API_URL}/api/donor/camps/${cancelledId}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(cancelApiRes.status()).toBe(400);

      // Check Full Ongoing Camp: hidden from Available Camps AND API rejects 400
      await expect(page.locator(`text=${fullTitle}`)).toHaveCount(0);
      const fullApiRes = await request.post(`${API_URL}/api/donor/camps/${fullId}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(fullApiRes.status()).toBe(400);

      // Check Completed (Past) Camp: hidden from Available Camps AND API rejects 400
      await expect(page.locator(`text=${completedTitle}`)).toHaveCount(0);
      const pastApiRes = await request.post(`${API_URL}/api/donor/camps/${completedId}/register`, {
        headers: { Authorization: `Bearer ${donorToken}` },
      });
      expect(pastApiRes.status()).toBe(400);

      // Check Public Camps page also enables registration for Ongoing camp
      await page.goto(`${BASE_URL}/camps`);
      const publicOngoingCard = page.locator("div.rounded-2xl", { hasText: ongoingTitle }).first();
      await expect(publicOngoingCard.locator("text=Ongoing").first()).toBeVisible();
      await expect(
        publicOngoingCard.getByRole("link", { name: "Register in Donor Portal" })
      ).toBeVisible();

      // Suppress unused variable warning for adminToken
      expect(adminToken).toBeTruthy();
    } finally {
      // Clean up test camps created during the test
      for (const id of createdIds) {
        await request
          .delete(`${API_URL}/api/blood-lab/camps/${id}`, {
            headers: { Authorization: `Bearer ${labToken}` },
          })
          .catch(() => {});
      }
    }
  });

  test("Auto-refreshes camp status & registration button across start/end time without page reload", async ({
    page,
    request,
  }) => {
    const labToken = await apiLogin(request, "bloodlab@jeevandaan.demo", "BloodLab@123456");

    // Create a camp scheduled on 2026-12-30 from 11:00 to 15:00 IST (or future date relative to virtual clock)
    const campDate = "2026-12-30";
    const title = `AutoRefresh Clock Camp ${Date.now()}`;

    // Install Playwright fake clock at 2026-12-30 10:59:50 IST BEFORE creating or visiting page
    const beforeStartMs = new Date(`${campDate}T10:59:50+05:30`).getTime();
    await page.clock.install({ time: beforeStartMs });

    let campId = null;
    try {
      const createRes = await request.post(`${API_URL}/api/blood-lab/camps`, {
        headers: { Authorization: `Bearer ${labToken}` },
        data: {
          title,
          description: "Clock auto-refresh test",
          date: campDate,
          time: { start: "11:00", end: "15:00" },
          location: { venue: "Clock Arena", city: "Mumbai", state: "Maharashtra" },
          expectedDonors: 10,
        },
      });
      expect(createRes.ok()).toBeTruthy();
      campId = (await createRes.json()).data.camp._id;

      await uiLoginDonor(page);
      await page.goto(`${BASE_URL}/donor/camps`);
      const card = page.locator("div.rounded-2xl", { hasText: title }).first();
      await expect(card).toBeVisible({ timeout: 15000 });

      // 10:59:50 IST -> Upcoming & Register enabled
      await expect(card.locator("text=Upcoming").first()).toBeVisible();
      await expect(card.getByRole("button", { name: "Register for Camp" })).toBeEnabled();

      // Advance clock by 20s -> 11:00:10 IST (NO page reload!) -> Ongoing & Register STILL enabled
      await page.clock.runFor(20000);
      await expect(card.locator("text=Ongoing").first()).toBeVisible({ timeout: 5000 });
      await expect(card.getByRole("button", { name: "Register for Camp" })).toBeEnabled();

      // Jump clock to 14:59:55 IST -> still Ongoing, then advance 10s -> 15:00:05 IST -> Completed camp automatically hidden without page reload!
      await page.clock.fastForward(4 * 60 * 60 * 1000 - 15000);
      await page.clock.runFor(10000);
      await expect(page.locator(`text=${title}`)).toHaveCount(0, { timeout: 5000 });
    } finally {
      if (campId) {
        await request
          .delete(`${API_URL}/api/blood-lab/camps/${campId}`, {
            headers: { Authorization: `Bearer ${labToken}` },
          })
          .catch(() => {});
      }
    }
  });
});
