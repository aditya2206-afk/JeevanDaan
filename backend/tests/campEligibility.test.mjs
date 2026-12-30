import test from "node:test";
import assert from "node:assert/strict";
import {
  computeCampStatus,
  decorateCamp,
  getCampRegistrationEligibility,
} from "../utils/campStatus.js";
import {
  computeCampStatus as frontendComputeCampStatus,
  getCampRegistrationEligibility as frontendGetEligibility,
} from "../../frontend/src/utils/campStatus.js";

function istInstant(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr}+05:30`);
}

const baseCamp = {
  _id: "camp-1",
  title: "Today Blood Drive",
  date: new Date("2026-12-30T00:00:00.000+05:30"),
  time: { start: "11:00 AM", end: "3:00 PM" },
  expectedDonors: 5,
  registeredDonors: [],
  status: "Upcoming",
};

test("Before camp starts (10:59 AM IST): Upcoming & registration allowed", () => {
  const now = istInstant("2026-12-30", "10:59:00");
  const be = getCampRegistrationEligibility(baseCamp, now);
  const fe = frontendGetEligibility(baseCamp, now);

  assert.equal(be.status, "Upcoming");
  assert.equal(be.canRegister, true);
  assert.equal(fe.status, be.status);
  assert.equal(fe.canRegister, be.canRegister);
});

test("Exactly at start time (11:00 AM IST): Ongoing & registration allowed", () => {
  const now = istInstant("2026-12-30", "11:00:00");
  const be = getCampRegistrationEligibility(baseCamp, now);
  const fe = frontendGetEligibility(baseCamp, now);

  assert.equal(be.status, "Ongoing");
  assert.equal(be.canRegister, true);
  assert.equal(fe.status, be.status);
  assert.equal(fe.canRegister, be.canRegister);
});

test("During ongoing camp (11:14 AM IST for 11:00 AM - 3:00 PM): Ongoing & registration allowed", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const decorated = decorateCamp(baseCamp, now);
  const fe = frontendGetEligibility(baseCamp, now);

  assert.equal(decorated.status, "Ongoing");
  assert.equal(decorated.canRegister, true);
  assert.equal(decorated.registrationMessage, "");
  assert.equal(fe.status, "Ongoing");
  assert.equal(fe.canRegister, true);
});

test("Does not rely solely on stale stored status (stale Completed during ongoing window)", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const staleCamp = { ...baseCamp, status: "Completed" };

  assert.equal(computeCampStatus(staleCamp, now), "Ongoing");
  assert.equal(frontendComputeCampStatus(staleCamp, now), "Ongoing");
  assert.equal(getCampRegistrationEligibility(staleCamp, now).canRegister, true);
  assert.equal(frontendGetEligibility(staleCamp, now).canRegister, true);
});

test("Exactly at end time (3:00 PM IST): Completed & registration closed", () => {
  const now = istInstant("2026-12-30", "15:00:00");
  const be = getCampRegistrationEligibility(baseCamp, now);
  const fe = frontendGetEligibility(baseCamp, now);

  assert.equal(be.status, "Completed");
  assert.equal(be.canRegister, false);
  assert.equal(fe.status, "Completed");
  assert.equal(fe.canRegister, false);
});

test("After end time (3:01 PM IST): Completed & registration closed", () => {
  const now = istInstant("2026-12-30", "15:01:00");
  const be = getCampRegistrationEligibility(baseCamp, now);
  const fe = frontendGetEligibility(baseCamp, now);

  assert.equal(be.status, "Completed");
  assert.equal(be.canRegister, false);
  assert.equal(fe.status, "Completed");
  assert.equal(fe.canRegister, false);
});

test("Past camp (yesterday): Completed & registration closed", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const pastCamp = {
    ...baseCamp,
    date: new Date("2026-12-29T00:00:00.000+05:30"),
    status: "Upcoming",
  };
  const be = getCampRegistrationEligibility(pastCamp, now);
  const fe = frontendGetEligibility(pastCamp, now);

  assert.equal(be.status, "Completed");
  assert.equal(be.canRegister, false);
  assert.equal(fe.status, "Completed");
  assert.equal(fe.canRegister, false);
});

test("Cancelled camp: Cancelled & registration closed", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const cancelledCamp = { ...baseCamp, status: "Cancelled" };
  const be = getCampRegistrationEligibility(cancelledCamp, now);
  const fe = frontendGetEligibility(cancelledCamp, now);

  assert.equal(be.status, "Cancelled");
  assert.equal(be.canRegister, false);
  assert.equal(fe.status, "Cancelled");
  assert.equal(fe.canRegister, false);
});

test("Fully booked camp (ongoing or upcoming): registration closed", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const fullCamp = {
    ...baseCamp,
    expectedDonors: 2,
    registeredDonors: [
      { donor: "d1", status: "registered" },
      { donor: "d2", status: "registered" },
    ],
  };
  const be = getCampRegistrationEligibility(fullCamp, now);
  const fe = frontendGetEligibility(fullCamp, now);

  assert.equal(be.status, "Ongoing");
  assert.equal(be.isFull, true);
  assert.equal(be.canRegister, false);
  assert.equal(fe.isFull, true);
  assert.equal(fe.canRegister, false);
});

test("Cancelled registrations do not count toward camp capacity", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const campWithCancelledReg = {
    ...baseCamp,
    expectedDonors: 2,
    registeredDonors: [
      { donor: "d1", status: "registered" },
      { donor: "d2", status: "cancelled" },
    ],
  };
  const be = getCampRegistrationEligibility(campWithCancelledReg, now);
  const fe = frontendGetEligibility(campWithCancelledReg, now);

  assert.equal(be.registeredCount, 1);
  assert.equal(be.isFull, false);
  assert.equal(be.canRegister, true);
  assert.equal(fe.canRegister, true);
});

test("Duplicate registration: prevented when donor is already registered", () => {
  const now = istInstant("2026-12-30", "11:14:00");
  const be = getCampRegistrationEligibility(baseCamp, now, { isRegistered: true });
  const fe = frontendGetEligibility(baseCamp, now, { isRegistered: true });

  assert.equal(be.status, "Ongoing");
  assert.equal(be.isRegistered, true);
  assert.equal(be.canRegister, false);
  assert.equal(fe.isRegistered, true);
  assert.equal(fe.canRegister, false);
});
