import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Donor from "../models/donorModel.js";
import Facility from "../models/facilityModel.js";
import BloodCamp from "../models/bloodCampModel.js";

dotenv.config();

const API_URL = process.env.TEST_API_URL || "http://127.0.0.1:5055";
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27018/JeevanDaan";
const DAY_MS = 24 * 60 * 60 * 1000;

async function login(email, password) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json();
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(body)}`);
  return body.data.token;
}

test("API E2E: 90-day cooldown enforcement, non-triggering events, 90th-day boundary, and post-cooldown restoration", async () => {
  await mongoose.connect(MONGO_URI);

  const suffix = Date.now();
  const labToken = await login("bloodlab@jeevandaan.demo", "BloodLab@123456");
  const labDoc = await Facility.findOne({ email: "bloodlab@jeevandaan.demo" });
  assert.ok(labDoc, "Demo blood lab must exist");

  const donorEmail = `boundary_donor_${suffix}@jeevandaan.demo`;
  const donorPass = "Boundary@123";

  const regRes = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      role: "donor",
      fullName: `Boundary Donor ${suffix}`,
      email: donorEmail,
      password: donorPass,
      phone: `7${String(suffix).slice(-9)}`,
      bloodGroup: "O+",
      age: 30,
      gender: "Male",
      weight: 70,
      address: { street: "1 Test Rd", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
    }),
  });
  assert.equal(regRes.status, 201);
  const donorId = (await regRes.json()).data.user.id;
  const donorToken = await login(donorEmail, donorPass);

  const futureDate = new Date(Date.now() + 5 * DAY_MS).toISOString().split("T")[0];
  const createdCamps = [];

  const createCamp = async (title) => {
    const r = await fetch(`${API_URL}/api/blood-lab/camps`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${labToken}` },
      body: JSON.stringify({
        title,
        date: futureDate,
        time: { start: "10:00", end: "15:00" },
        location: { venue: "Test Venue", city: "Mumbai", state: "Maharashtra" },
        expectedDonors: 50,
      }),
    });
    const b = await r.json();
    assert.equal(r.status, 201);
    createdCamps.push(b.data.camp._id);
    return b.data.camp._id;
  };

  try {
    const campBeforeId = await createCamp(`Boundary Before ${suffix}`);
    const campAttendedId = await createCamp(`Boundary Attended ${suffix}`);
    const campCooldownId = await createCamp(`Boundary Cooldown ${suffix}`);
    const camp90thId = await createCamp(`Boundary 90th ${suffix}`);
    const campAfterId = await createCamp(`Boundary After ${suffix}`);

    // 1. Before donation: registration succeeds
    let res = await fetch(`${API_URL}/api/donor/camps/${campBeforeId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert.equal(res.status, 200);

    // 2. Camp attendance + unverified/pending donation entry must NOT trigger cooldown
    await BloodCamp.updateOne(
      { _id: campBeforeId, "registeredDonors.donor": donorId },
      { $set: { "registeredDonors.$.status": "attended" } }
    );
    await Donor.updateOne(
      { _id: donorId },
      {
        $push: {
          donationHistory: {
            donationDate: new Date(),
            facility: labDoc._id,
            bloodGroup: "O+",
            quantity: 1,
            remarks: "Pending screening",
            verified: false,
          },
        },
      }
    );

    res = await fetch(`${API_URL}/api/donor/camps/${campAttendedId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert.equal(res.status, 200, "Attendance/unverified entry must not block camp registration");

    // 3. Blood Lab confirms donation -> starts 90-day cooldown
    const donateRes = await fetch(`${API_URL}/api/blood-lab/donors/donate/${donorId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${labToken}` },
      body: JSON.stringify({ quantity: 1, bloodGroup: "O+", remarks: "Confirmed donation" }),
    });
    assert.equal(donateRes.status, 201);

    // 4. During cooldown -> camp registration blocked (400)
    res = await fetch(`${API_URL}/api/donor/camps/${campCooldownId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert.equal(res.status, 400);
    const blockedBody = await res.json();
    assert.match(blockedBody.message, /You recently donated blood\. You can donate again on/i);
    assert.equal(blockedBody.data.cooldownActive, true);

    // 5. Just before 90th-day boundary (89 days + 23h 59m ago) -> still blocked (400)
    const almost90DaysAgo = new Date(Date.now() - (90 * DAY_MS - 60 * 1000));
    await Donor.updateOne(
      { _id: donorId },
      {
        $set: {
          lastDonationDate: almost90DaysAgo,
          "donationHistory.$[v].donationDate": almost90DaysAgo,
        },
      },
      { arrayFilters: [{ "v.verified": true }] }
    );

    res = await fetch(`${API_URL}/api/donor/camps/${campCooldownId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert.equal(res.status, 400, "89d 23h 59m must still be in cooldown");

    // 6. Exact 90th-day boundary (90 days ago) -> eligibility restored (200)
    const exact90DaysAgo = new Date(Date.now() - 90 * DAY_MS);
    await Donor.updateOne(
      { _id: donorId },
      {
        $set: {
          lastDonationDate: exact90DaysAgo,
          "donationHistory.$[v].donationDate": exact90DaysAgo,
        },
      },
      { arrayFilters: [{ "v.verified": true }] }
    );

    res = await fetch(`${API_URL}/api/donor/camps/${camp90thId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert.equal(res.status, 200, "Exact 90th-day boundary must restore eligibility");

    // 7. After cooldown (95 days ago) -> allowed (200)
    const after95Days = new Date(Date.now() - 95 * DAY_MS);
    await Donor.updateOne(
      { _id: donorId },
      {
        $set: {
          lastDonationDate: after95Days,
          "donationHistory.$[v].donationDate": after95Days,
        },
      },
      { arrayFilters: [{ "v.verified": true }] }
    );

    res = await fetch(`${API_URL}/api/donor/camps/${campAfterId}/register`, {
      method: "POST",
      headers: { Authorization: `Bearer ${donorToken}` },
    });
    assert.equal(res.status, 200, "After 90 days must allow registration");
  } finally {
    await BloodCamp.deleteMany({ _id: { $in: createdCamps } });
    await Donor.deleteOne({ _id: donorId });
    await mongoose.disconnect();
  }
});
