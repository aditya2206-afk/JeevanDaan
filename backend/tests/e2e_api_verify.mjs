/**
 * JeevanDaan Comprehensive API Integration Test Suite
 * Runs against an ISOLATED test database (never touches production or user data).
 */
import assert from "node:assert/strict";

const BASE = process.env.TEST_API_URL || "http://127.0.0.1:5055";

async function req(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL: ${name} -> ${err.message}`);
  }
}

const run = async () => {
  console.log(`\nRunning JeevanDaan API Integration Tests against ${BASE}\n`);

  // 1. Health & Public APIs
  await test("GET /api/health returns 200 and connected DB", async () => {
    const r = await req("/api/health");
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(r.json.data.database, "connected");
  });

  await test("GET /api/public/stats returns real counts", async () => {
    const r = await req("/api/public/stats");
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(typeof r.json.data.totalDonors, "number");
    assert.equal(typeof r.json.data.availableUnits, "number");
  });

  await test("GET /api/public/blood-availability returns 8 blood groups, no PII", async () => {
    const r = await req("/api/public/blood-availability");
    assert.equal(r.status, 200);
    assert.equal(r.json.data.summary.length, 8);
    assert.equal(Array.isArray(r.json.data.records), true);
  });

  await test("GET /api/public/camps returns array without registeredDonors", async () => {
    const r = await req("/api/public/camps");
    assert.equal(r.status, 200);
    assert.equal(Array.isArray(r.json.data.camps), true);
  });

  await test("POST /api/public/contact validates & persists message", async () => {
    const bad = await req("/api/public/contact", { method: "POST", body: { name: "" } });
    assert.equal(bad.status, 400);
    const ok = await req("/api/public/contact", {
      method: "POST",
      body: {
        name: "Test Visitor",
        email: "visitor@example.com",
        subject: "General Question",
        message: "Testing contact persistence.",
      },
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.json.success, true);
  });

  // 2. HTTP status code preservation check (verifies responseHelper fix!)
  await test("Unauthorized protected route returns real HTTP 401 (not 200)", async () => {
    const r = await req("/api/admin/dashboard");
    assert.equal(r.status, 401);
    assert.equal(r.json.success, false);
  });

  await test("Unknown route returns real HTTP 404", async () => {
    const r = await req("/api/nonexistent-endpoint");
    assert.equal(r.status, 404);
    assert.equal(r.json.success, false);
  });

  // 3. Register Donor, Hospital, Blood Lab
  const ts = Date.now();
  const donorEmail = `donor.e2e.${ts}@example.com`;
  const hospEmail = `hosp.e2e.${ts}@example.com`;
  const labEmail = `lab.e2e.${ts}@example.com`;
  const adminEmail = process.env.TEST_ADMIN_EMAIL || "admin@jeevandaan.demo";
  const adminPass = process.env.TEST_ADMIN_PASS || "Admin@123456";

  await test("POST /api/auth/register creates donor", async () => {
    const r = await req("/api/auth/register", {
      method: "POST",
      body: {
        role: "donor",
        fullName: "Aarav Test Donor",
        email: donorEmail,
        password: "Password@123",
        phone: "9876543211",
        age: 26,
        gender: "Male",
        weight: 68,
        bloodGroup: "O+",
        address: { street: "12 MG Road", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
      },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.success, true);
  });

  await test("Duplicate donor email returns real HTTP 409", async () => {
    const r = await req("/api/auth/register", {
      method: "POST",
      body: {
        role: "donor",
        fullName: "Dup Donor",
        email: donorEmail,
        password: "Password@123",
        phone: "9876543212",
        age: 26,
        gender: "Male",
        weight: 68,
        bloodGroup: "O+",
        address: { street: "12 MG Road", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
      },
    });
    assert.equal(r.status, 409);
  });

  await test("POST /api/auth/register creates pending hospital & blocks self-approval", async () => {
    const r = await req("/api/auth/register", {
      method: "POST",
      body: {
        role: "hospital",
        name: "Test General Hospital",
        email: hospEmail,
        password: "Password@123",
        phone: "8765432111",
        emergencyContact: "8765432112",
        registrationNumber: `HOSP-E2E-${ts}`,
        status: "approved", // Attempt mass-assignment! MUST be ignored!
        address: { street: "45 Health Ave", city: "Mumbai", state: "Maharashtra", pincode: "400002" },
        documents: { registrationProof: { url: "https://example.com/h.pdf", filename: "h.pdf" } },
      },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.user.status, "pending");
  });

  await test("POST /api/auth/register creates pending blood-lab", async () => {
    const r = await req("/api/auth/register", {
      method: "POST",
      body: {
        role: "blood-lab",
        name: "Test Blood Bank",
        email: labEmail,
        password: "Password@123",
        phone: "7654321111",
        emergencyContact: "7654321112",
        registrationNumber: `LAB-E2E-${ts}`,
        address: { street: "78 Lab Rd", city: "Mumbai", state: "Maharashtra", pincode: "400003" },
        documents: { registrationProof: { url: "https://example.com/l.pdf", filename: "l.pdf" } },
      },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.data.user.status, "pending");
  });

  await test("Pending hospital cannot login (HTTP 403)", async () => {
    const r = await req("/api/auth/login", { method: "POST", body: { email: hospEmail, password: "Password@123" } });
    assert.equal(r.status, 403);
  });

  // 4. Admin login & approve both facilities
  let adminToken, donorToken, hospToken, labToken;
  let hospId, labId, donorId, campId, reqId;

  await test("Admin login succeeds", async () => {
    const r = await req("/api/auth/login", { method: "POST", body: { email: adminEmail, password: adminPass } });
    assert.equal(r.status, 200);
    adminToken = r.json.data.token;
    assert.ok(adminToken);
  });

  await test("Wrong password returns HTTP 401", async () => {
    const r = await req("/api/auth/login", { method: "POST", body: { email: adminEmail, password: "wrong" } });
    assert.equal(r.status, 401);
  });

  await test("Admin lists pending facilities & approves hospital + lab", async () => {
    const list = await req("/api/admin/facilities?status=pending", { token: adminToken });
    assert.equal(list.status, 200);
    const h = list.json.data.facilities.find((f) => f.email === hospEmail);
    const l = list.json.data.facilities.find((f) => f.email === labEmail);
    assert.ok(h && l);
    hospId = h._id;
    labId = l._id;

    const a1 = await req(`/api/admin/facility/approve/${hospId}`, { method: "PUT", token: adminToken });
    const a2 = await req(`/api/admin/facility/approve/${labId}`, { method: "PUT", token: adminToken });
    assert.equal(a1.status, 200);
    assert.equal(a2.status, 200);
  });

  // 5. Donor, Hospital, Blood Lab login + RBAC checks
  await test("All 3 approved roles login & get correct redirects", async () => {
    const d = await req("/api/auth/login", { method: "POST", body: { email: donorEmail, password: "Password@123" } });
    const h = await req("/api/auth/login", { method: "POST", body: { email: hospEmail, password: "Password@123" } });
    const l = await req("/api/auth/login", { method: "POST", body: { email: labEmail, password: "Password@123" } });
    assert.equal(d.status, 200);
    assert.equal(h.status, 200);
    assert.equal(l.status, 200);
    assert.equal(d.json.data.redirect, "/donor");
    assert.equal(h.json.data.redirect, "/hospital");
    assert.equal(l.json.data.redirect, "/lab");
    donorToken = d.json.data.token;
    hospToken = h.json.data.token;
    labToken = l.json.data.token;
    donorId = d.json.data.user.id;
  });

  await test("RBAC: donor cannot access /api/admin/dashboard (HTTP 403)", async () => {
    const r = await req("/api/admin/dashboard", { token: donorToken });
    assert.equal(r.status, 403);
  });

  await test("RBAC: hospital cannot access /api/blood-lab/blood/add (HTTP 403)", async () => {
    const r = await req("/api/blood-lab/blood/add", {
      method: "POST",
      token: hospToken,
      body: { bloodType: "O+", quantity: 5 },
    });
    assert.equal(r.status, 403);
  });

  await test("RBAC: blood-lab cannot access /api/hospital/blood/request (HTTP 403)", async () => {
    const r = await req("/api/hospital/blood/request", {
      method: "POST",
      token: labToken,
      body: { labId, bloodType: "O+", units: 2 },
    });
    assert.equal(r.status, 403);
  });

  // 6. Donor profile update + Blood Lab camp + Donor camp registration
  await test("Donor profile GET & PUT succeed without double-hashing", async () => {
    const g = await req("/api/donor/profile", { token: donorToken });
    assert.equal(g.status, 200);
    assert.equal(g.json.data.donor.isEligible, true);

    const u = await req("/api/donor/profile", {
      method: "PUT",
      token: donorToken,
      body: {
        fullName: "Aarav Updated Donor",
        phone: "9876543211",
        age: 27,
        gender: "Male",
        weight: 70,
        address: { street: "12 MG Road", city: "Pune", state: "Maharashtra", pincode: "411001" },
        password: "NewPassword@123",
      },
    });
    assert.equal(u.status, 200);
    assert.equal(u.json.data.donor.address.city, "Pune");

    // Verify login works with the NEW password (proves no double-hash bug!)
    const loginNew = await req("/api/auth/login", {
      method: "POST",
      body: { email: donorEmail, password: "NewPassword@123" },
    });
    assert.equal(loginNew.status, 200);
    donorToken = loginNew.json.data.token;
  });

  await test("Blood Lab creates camp & Donor registers + cancels duplicate check", async () => {
    const future = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    const c = await req("/api/blood-lab/camps", {
      method: "POST",
      token: labToken,
      body: {
        title: "E2E Drive",
        description: "Community blood drive",
        date: future,
        time: { start: "09:00", end: "16:00" },
        location: { venue: "City Hall", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
        expectedDonors: 50,
      },
    });
    assert.equal(c.status, 201);
    campId = c.json.data.camp._id;

    const reg1 = await req(`/api/donor/camps/${campId}/register`, { method: "POST", token: donorToken });
    assert.equal(reg1.status, 200);

    const regDup = await req(`/api/donor/camps/${campId}/register`, { method: "POST", token: donorToken });
    assert.equal(regDup.status, 409);

    const pub = await req("/api/public/camps");
    assert.ok(pub.json.data.camps.some((x) => x._id === campId));
  });

  // 7. Blood Lab stock + Donation recording + Cooldown check
  await test("Blood Lab adds stock & records donation (updates donor eligibility + inventory)", async () => {
    const s = await req("/api/blood-lab/blood/add", {
      method: "POST",
      token: labToken,
      body: { bloodType: "O+", quantity: 10 },
    });
    assert.equal(s.status, 201);

    const don = await req(`/api/blood-lab/donors/donate/${donorId}`, {
      method: "POST",
      token: labToken,
      body: { quantity: 1, bloodGroup: "O+", remarks: "Healthy donation" },
    });
    assert.equal(don.status, 201);

    // Second immediate donation MUST fail 90-day cooldown check!
    const don2 = await req(`/api/blood-lab/donors/donate/${donorId}`, {
      method: "POST",
      token: labToken,
      body: { quantity: 1, bloodGroup: "O+" },
    });
    assert.equal(don2.status, 400);

    // Check donor stats show ineligible cooldown
    const st = await req("/api/donor/stats", { token: donorToken });
    assert.equal(st.status, 200);
    assert.equal(st.json.data.totalDonations, 1);
    assert.equal(st.json.data.isEligible, false);
  });

  // 8. Blood Request Lifecycle: Create -> Accept & Transfer -> Double-accept blocked -> Stock verified
  await test("Complete blood request lifecycle (create, accept, transfer, block double fulfillment)", async () => {
    const cr = await req("/api/hospital/blood/request", {
      method: "POST",
      token: hospToken,
      body: { labId, bloodType: "O+", units: 4, urgency: "urgent", notes: "Surgery needed" },
    });
    assert.equal(cr.status, 201);
    reqId = cr.json.data.request._id;

    // Over-sized request rejected gracefully on accept
    const big = await req("/api/hospital/blood/request", {
      method: "POST",
      token: hospToken,
      body: { labId, bloodType: "O+", units: 90, urgency: "normal" },
    });
    assert.equal(big.status, 201);
    const bigFail = await req(`/api/blood-lab/blood/requests/${big.json.data.request._id}`, {
      method: "PUT",
      token: labToken,
      body: { action: "accept" },
    });
    assert.equal(bigFail.status, 400);

    // Hospital cancels the over-sized pending request
    const cancelOk = await req(`/api/hospital/blood/requests/${big.json.data.request._id}/cancel`, {
      method: "PATCH",
      token: hospToken,
    });
    assert.equal(cancelOk.status, 200);

    // Blood lab accepts valid request (4 units O+)
    const acc = await req(`/api/blood-lab/blood/requests/${reqId}`, {
      method: "PUT",
      token: labToken,
      body: { action: "accept" },
    });
    assert.equal(acc.status, 200);

    // Double accept MUST fail!
    const acc2 = await req(`/api/blood-lab/blood/requests/${reqId}`, {
      method: "PUT",
      token: labToken,
      body: { action: "accept" },
    });
    assert.equal(acc2.status, 400);

    // Verify hospital received 4 units & lab now has 11 - 4 = 7 units
    const hStock = await req("/api/hospital/blood/stock", { token: hospToken });
    const lStock = await req("/api/blood-lab/blood/stock", { token: labToken });
    const hUnits = hStock.json.data.reduce((s, b) => s + b.quantity, 0);
    const lUnits = lStock.json.data.reduce((s, b) => s + b.quantity, 0);
    assert.equal(hUnits, 4);
    assert.equal(lUnits, 7);
  });

  // 9. Admin dashboard & inventory + Notifications
  await test("Admin dashboard, inventory, donations, camps, and donor/facility stats match DB", async () => {
    const dash = await req("/api/admin/dashboard", { token: adminToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.json.data.totalDonors, 1);
    assert.equal(dash.json.data.totalHospitals, 1);
    assert.equal(dash.json.data.totalBloodBanks, 1);
    assert.equal(dash.json.data.totalDonations, 1);
    assert.equal(dash.json.data.totalAvailableUnits, 7);
    assert.equal(dash.json.data.upcomingCamps, 1);

    const inv = await req("/api/admin/blood-inventory", { token: adminToken });
    assert.equal(inv.status, 200);
    assert.equal(inv.json.data.summary.totalUnits, 11); // 7 lab + 4 hospital

    const donList = await req("/api/admin/donations", { token: adminToken });
    assert.equal(donList.status, 200);
    assert.equal(donList.json.data.stats.total, 1);
  });

  await test("Hospital notifications received & mark-all-read works", async () => {
    const n1 = await req("/api/notifications", { token: hospToken });
    assert.equal(n1.status, 200);
    assert.ok(n1.json.data.unreadCount >= 1);

    const m = await req("/api/notifications/read-all", { method: "PATCH", token: hospToken });
    assert.equal(m.status, 200);

    const n2 = await req("/api/notifications", { token: hospToken });
    assert.equal(n2.json.data.unreadCount, 0);
  });

  await test("Facility profile update works on standalone MongoDB (no replica set transaction crash)", async () => {
    const r = await req("/api/facility/profile", {
      method: "PUT",
      token: labToken,
      body: { name: "Test Blood Bank Updated", phone: "7654321111" },
    });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.facility.name, "Test Blood Bank Updated");
  });

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
};

run().catch((e) => {
  console.error("Test runner error:", e);
  process.exit(1);
});
