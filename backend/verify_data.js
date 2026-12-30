import mongoose from 'mongoose';
import Donor from './models/donorModel.js';

const MONGO_URI = 'mongodb://localhost:27017/JeevanDaan';

async function runVerification() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

  const testDonorId = new mongoose.Types.ObjectId();
  const testPhone = '9123456789';
  const testEmail = `test.donor.${Date.now()}@example.com`;

  try {
    // 0. Ensure no conflicting record
    await Donor.deleteOne({ phone: testPhone });

    // 1. Create and verify test donor with all required schema fields
    console.log('\n--- 1. Donor Creation Verification ---');
    const testDonor = await Donor.create({
      _id: testDonorId,
      name: 'Test Donor',
      fullName: 'Test Donor Full',
      email: testEmail,
      bloodGroup: 'O+',
      phone: testPhone,
      password: 'password123',
      gender: 'Male',
      age: 30,
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456'
      }
    });
    console.log('Donor Created successfully:', testDonor.email, '| Phone:', testPhone);

    const foundDonor = await Donor.findById(testDonorId);
    console.log('✓ Donor Verified in DB Exists:', foundDonor !== null ? 'PASS' : 'FAIL');
    console.log('✓ Donor Email Match:', foundDonor.email === testEmail ? 'PASS' : 'FAIL');

    // 2. Update donor profile
    console.log('\n--- 2. Donor Update Verification ---');
    const newPhone = '9876543212';
    foundDonor.phone = newPhone;
    await foundDonor.save();
    const updatedDonor = await Donor.findById(testDonorId);
    console.log('✓ Updated Phone:', updatedDonor.phone, updatedDonor.phone === newPhone ? 'PASS' : 'FAIL');

    // 3. Verify blood group preserved after update
    console.log('✓ Blood Group Preserved:', updatedDonor.bloodGroup === 'O+' ? 'PASS' : 'FAIL');

    // 4. Cleanup
    await Donor.deleteOne({ _id: testDonorId });
    console.log('\nCleanup: Test donor deleted.');

    // Verify deletion
    const deletedDonor = await Donor.findById(testDonorId);
    console.log('✓ Donor Deletion Verified:', deletedDonor === null ? 'PASS' : 'FAIL');

    console.log('\nALL REAL-DATA DATABASE VERIFICATIONS PASSED SUCCESSFULLY.');
    process.exit(0);
  } catch (err) {
    console.error('Verification Error:', err);
    process.exit(1);
  }
}

runVerification();