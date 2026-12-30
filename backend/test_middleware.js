import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Donor from './models/donorModel.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/JeevanDaan';

async function test() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const donor = await Donor.findOne({ email: 'donor@jeevandaan.demo' }).select('-password').lean();
  console.log('Donor found:', !!donor);
  console.log('Donor id:', donor._id.toString());
  console.log('Donor.id:', donor.id);

  // Test find by id
  if (donor.id) {
    const found = await Donor.findById(donor.id);
    console.log('Found by id:', !!found);
  }

  await mongoose.disconnect();
}

test().catch(console.error);