import test from "node:test";
import assert from "node:assert/strict";
import {
  COOLDOWN_DAYS,
  computeDonorEligibility,
  formatEligibleDateIST,
} from "../controllers/adminController.js";

const DAY_MS = 24 * 60 * 60 * 1000;

test("Before any donation: donor is eligible with no cooldown", () => {
  const donor = { eligibleToDonate: true, lastDonationDate: null, donationHistory: [] };
  const res = computeDonorEligibility(donor, new Date("2026-12-30T11:00:00+05:30"));

  assert.equal(res.isEligible, true);
  assert.equal(res.cooldownPassed, true);
  assert.equal(res.remainingCooldownDays, 0);
  assert.equal(res.nextEligibleDate, null);
  assert.equal(res.cooldownMessage, "");
});

test("Pending, rejected, or unverified donation entries do not start cooldown", () => {
  const now = new Date("2026-12-30T11:00:00+05:30");
  const donor = {
    eligibleToDonate: true,
    lastDonationDate: null,
    donationHistory: [
      { donationDate: new Date("2026-12-28T10:00:00+05:30"), verified: false },
      { donationDate: new Date("2026-12-29T10:00:00+05:30"), verified: true, status: "pending" },
      { donationDate: new Date("2026-12-29T12:00:00+05:30"), verified: true, status: "rejected" },
    ],
  };

  const res = computeDonorEligibility(donor, now);
  assert.equal(res.isEligible, true);
  assert.equal(res.cooldownPassed, true);
  assert.equal(res.remainingCooldownDays, 0);
  assert.equal(res.lastDonationDate, null);
});

test("Confirmed donation starts 90-day cooldown with accurate date and message", () => {
  const donationDate = new Date("2026-12-30T10:00:00+05:30");
  const now = new Date("2026-12-31T10:00:00+05:30"); // 1 day later -> 89 days left
  const expectedNext = new Date(donationDate.getTime() + COOLDOWN_DAYS * DAY_MS);

  const donor = {
    eligibleToDonate: true,
    lastDonationDate: donationDate,
    donationHistory: [{ donationDate, verified: true }],
  };

  const res = computeDonorEligibility(donor, now);
  assert.equal(res.isEligible, false);
  assert.equal(res.cooldownPassed, false);
  assert.equal(res.remainingCooldownDays, 89);
  assert.equal(res.nextEligibleDate.getTime(), expectedNext.getTime());
  assert.equal(
    res.cooldownMessage,
    `You recently donated blood. You can donate again on ${formatEligibleDateIST(expectedNext)}.`
  );
});

test("Just before 90th-day boundary (89d 23h 59m): still in cooldown (1 day remaining)", () => {
  const donationDate = new Date("2026-10-01T10:00:00+05:30");
  const justBeforeBoundary = new Date(donationDate.getTime() + COOLDOWN_DAYS * DAY_MS - 60 * 1000);

  const donor = {
    eligibleToDonate: true,
    lastDonationDate: donationDate,
    donationHistory: [{ donationDate, verified: true }],
  };

  const res = computeDonorEligibility(donor, justBeforeBoundary);
  assert.equal(res.isEligible, false);
  assert.equal(res.cooldownPassed, false);
  assert.equal(res.remainingCooldownDays, 1);
});

test("Exact 90th-day boundary: eligibility automatically restores", () => {
  const donationDate = new Date("2026-10-01T10:00:00+05:30");
  const exact90thDay = new Date(donationDate.getTime() + COOLDOWN_DAYS * DAY_MS);

  const donor = {
    eligibleToDonate: true,
    lastDonationDate: donationDate,
    donationHistory: [{ donationDate, verified: true }],
  };

  const res = computeDonorEligibility(donor, exact90thDay);
  assert.equal(res.isEligible, true);
  assert.equal(res.cooldownPassed, true);
  assert.equal(res.remainingCooldownDays, 0);
  assert.equal(res.cooldownMessage, "");
});

test("After 90-day cooldown (day 95): donor is eligible", () => {
  const donationDate = new Date("2026-09-20T10:00:00+05:30");
  const afterCooldown = new Date(donationDate.getTime() + 95 * DAY_MS);

  const donor = {
    eligibleToDonate: true,
    lastDonationDate: donationDate,
    donationHistory: [{ donationDate, verified: true }],
  };

  const res = computeDonorEligibility(donor, afterCooldown);
  assert.equal(res.isEligible, true);
  assert.equal(res.cooldownPassed, true);
  assert.equal(res.remainingCooldownDays, 0);
});
