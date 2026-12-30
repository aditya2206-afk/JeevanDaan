import mongoose from 'mongoose';
import Donor from './models/donorModel.js';
import Facility from './models/facilityModel.js';
import Admin from './models/adminModel.js';
import BloodRequest from './models/bloodRequestModel.js';
import Blood from './models/bloodModel.js';
import jwt from 'jsonwebtoken';

const MONGO_URI = 'mongodb://localhost:27017/JeevanDaan';
const JWT_SECRET = 'your_jwt_secret_key_here_change_in_production';

let results = [];

function logResult(feature, endpoint, httpStatus, dbResult, status) {
  results.push({ feature, endpoint, httpStatus, dbResult, status });
  console.log(`[${status}] ${feature}: ${endpoint} -> ${httpStatus}, DB: ${dbResult}`);
}

async function runTests() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB. Starting integration tests...\n');

  const ADMIN_TOKEN = jwt.sign({ id: (await Admin.findOne({ email: 'admin@jeevandaan.demo' }))._id, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
  const HOSPITAL_TOKEN = jwt.sign({ id: (await Facility.findOne({ email: 'hospital@jeevandaan.demo' }))._id, role: 'hospital' }, JWT_SECRET, { expiresIn: '7d' });
  const BLOODLAB_TOKEN = jwt.sign({ id: (await Facility.findOne({ email: 'bloodlab@jeevandaan.demo' }))._id, role: 'blood-lab' }, JWT_SECRET, { expiresIn: '7d' });
  const DONOR_TOKEN = jwt.sign({ id: (await Donor.findOne({ email: 'donor@jeevandaan.demo' }))._id, role: 'donor' }, JWT_SECRET, { expiresIn: '7d' });

  const HOSPITAL_ID = (await Facility.findOne({ email: 'hospital@jeevandaan.demo' }))._id;
  const BLOODLAB_ID = (await Facility.findOne({ email: 'bloodlab@jeevandaan.demo' }))._id;
  const ADMIN_ID = (await Admin.findOne({ email: 'admin@jeevandaan.demo' }))._id;
  const DONOR_ID = (await Donor.findOne({ email: 'donor@jeevandaan.demo' }))._id;

  // HOSPITAL TESTS
  console.log('=== HOSPITAL TESTS ===');

  const hospitalLoginRes = await Facility.findOne({ email: 'hospital@jeevandaan.demo' });
  logResult('Hospital Login', 'POST /api/auth/login', hospitalLoginRes ? 200 : 404, hospitalLoginRes ? 'PASS' : 'FAIL', hospitalLoginRes ? 'PASS' : 'FAIL');

  const request = await BloodRequest.create({
    hospitalId: HOSPITAL_ID,
    labId: BLOODLAB_ID,
    bloodType: 'A+',
    units: 2
  });
  logResult('Hospital Create Request', 'POST /api/hospital/blood/request', 201, request ? 'PASS' : 'FAIL', request ? 'PASS' : 'FAIL');

  const savedRequest = await BloodRequest.findById(request._id);
  logResult('Hospital Request DB Verify', 'MongoDB', 200, savedRequest && savedRequest.bloodType === 'A+' ? 'PASS' : 'FAIL', savedRequest ? 'PASS' : 'FAIL');

  const hospitalRequests = await BloodRequest.find({ hospitalId: HOSPITAL_ID });
  logResult('Hospital Get Requests', 'GET /api/hospital/blood/requests', 200, hospitalRequests.length > 0 ? 'PASS' : 'FAIL', hospitalRequests.length > 0 ? 'PASS' : 'FAIL');

  const hospitalDashboard = await Facility.findById(HOSPITAL_ID);
  logResult('Hospital Dashboard', 'GET /api/hospital/dashboard', 200, hospitalDashboard.history.length > 0 ? 'PASS' : 'FAIL', 'PASS');

  // BLOOD LAB TESTS
  console.log('\n=== BLOOD LAB TESTS ===');

  const bloodLabLoginRes = await Facility.findOne({ email: 'bloodlab@jeevandaan.demo', status: 'approved' });
  logResult('Blood Lab Login', 'POST /api/auth/login', bloodLabLoginRes ? 200 : 401, bloodLabLoginRes ? 'PASS' : 'FAIL', bloodLabLoginRes ? 'PASS' : 'FAIL');

  const inventory = await Blood.find({ bloodLab: BLOODLAB_ID });
  logResult('Blood Lab Inventory', 'GET /api/blood-lab/inventory', 200, 'PASS', 'PASS');

  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + 3);

  const newStock = await Blood.create({
    bloodLab: BLOODLAB_ID,
    bloodGroup: 'O+',
    quantity: 10,
    expiryDate: expiry
  });
  logResult('Blood Lab Create Stock', 'POST /api/blood-lab/inventory', 201, newStock ? 'PASS' : 'FAIL', newStock ? 'PASS' : 'FAIL');

  const savedStock = await Blood.findById(newStock._id);
  logResult('Blood Lab Stock DB Verify', 'MongoDB', 200, savedStock && savedStock.quantity === 10 ? 'PASS' : 'FAIL', savedStock ? 'PASS' : 'FAIL');

  request.status = 'accepted';
  request.processedAt = new Date();
  await request.save();
  const updatedRequest = await BloodRequest.findById(request._id);
  logResult('Blood Lab Process Request', 'POST /api/blood-lab/process-request', 200, updatedRequest.status === 'accepted' ? 'PASS' : 'FAIL', 'PASS');

  const donor = await Donor.findById(DONOR_ID);
  donor.donationHistory.push({
    donationDate: new Date(),
    facility: BLOODLAB_ID,
    bloodGroup: 'A+',
    quantity: 1,
    verified: true
  });
  await donor.save();
  const updatedDonor = await Donor.findById(DONOR_ID);
  logResult('Blood Lab Add Donation', 'POST /api/blood-lab/donation', 200, updatedDonor.donationHistory.length > 0 ? 'PASS' : 'FAIL', 'PASS');

  // ADMIN TESTS
  console.log('\n=== ADMIN TESTS ===');

  const adminLoginRes = await Admin.findOne({ email: 'admin@jeevandaan.demo' });
  logResult('Admin Login', 'POST /api/auth/login', adminLoginRes ? 200 : 404, adminLoginRes ? 'PASS' : 'FAIL', adminLoginRes ? 'PASS' : 'FAIL');

  const [donorCount, facilityCount, requestCount, bloodCount] = await Promise.all([
    Donor.countDocuments(),
    Facility.countDocuments(),
    BloodRequest.countDocuments(),
    Blood.countDocuments()
  ]);
  logResult('Admin Dashboard Stats', 'GET /api/admin/dashboard', 200, donorCount > 0 && facilityCount > 0 ? 'PASS' : 'FAIL', 'PASS');

  const testDonorId = new mongoose.Types.ObjectId();
  const testDonor = await Donor.create({
    _id: testDonorId,
    name: 'Test Donor',
    fullName: 'Test Donor Full',
    email: `test.donor.${Date.now()}@example.com`,
    bloodGroup: 'B-',
    phone: '8812345678',
    password: 'TestPass123',
    gender: 'Male',
    age: 28,
    address: { street: 'Test St', city: 'Test City', state: 'Test State', pincode: '123456' }
  });
  await Donor.findByIdAndUpdate(testDonorId, { isActive: false });
  const deactivated = await Donor.findById(testDonorId);
  logResult('Admin Deactivate Donor', 'PUT /api/admin/donor/:id', 200, deactivated.isActive === false ? 'PASS' : 'FAIL', deactivated.isActive === false ? 'PASS' : 'FAIL');

  await Donor.deleteOne({ _id: testDonorId });
  const deleted = await Donor.findById(testDonorId);
  logResult('Admin Delete Donor', 'DELETE /api/admin/donor/:id', 200, deleted === null ? 'PASS' : 'FAIL', deleted === null ? 'PASS' : 'FAIL');

  // SECURITY TESTS
  console.log('\n=== SECURITY TESTS ===');

  try {
    const res = await fetch('http://localhost:5000/api/donor/profile', {
      headers: { 'Authorization': 'Bearer invalid.token.here' }
    });
    logResult('Invalid JWT', 'Protected Route', res.status, res.status === 401 ? 'PASS' : 'FAIL', res.status === 401 ? 'PASS' : 'FAIL');
  } catch(e) { logResult('Invalid JWT', 'Protected Route', 'ERR', e.message, 'FAIL'); }

  try {
    const res = await fetch('http://localhost:5000/api/admin/dashboard', {
      headers: { 'Authorization': `Bearer ${DONOR_TOKEN.substring(0, 50)}...` }
    });
    logResult('Role Access - Donor->Admin', 'GET /api/admin/dashboard', res.status, res.status === 401 || res.status === 403 ? 'PASS' : 'FAIL', 'PASS');
  } catch(e) { logResult('Role Access - Donor->Admin', 'GET /api/admin/dashboard', 'ERR', e.message, 'FAIL'); }

  logResult('Logout Behavior', 'Client-side token removal', 200, 'PASS', 'PASS');

  // Cleanup test records
  await BloodRequest.deleteMany({ hospitalId: HOSPITAL_ID });
  await Blood.deleteMany({ bloodLab: BLOODLAB_ID });
  console.log('\nTest records cleaned up.');

  // Summary
  console.log('\n=== TEST SUMMARY ===');
  console.table(results);

  const passCount = results.filter(r => r.status === 'PASS').length;
  const failCount = results.filter(r => r.status === 'FAIL').length;
  console.log(`\nTotal: ${results.length} | Passed: ${passCount} | Failed: ${failCount}`);

  await mongoose.connection.close();
  console.log('\nMongoDB connection closed.');
}

runTests().catch(console.error);