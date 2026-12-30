import mongoose from 'mongoose';
import dotenv from 'dotenv';
import BloodCamp from './models/bloodCampModel.js';
import Facility from './models/facilityModel.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/JeevanDaan';

async function check() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const filter = {};
  const camps = await BloodCamp.find(filter)
    .populate("hospital", "name email phone address facilityType")
    .sort({ date: 1 })
    .lean();

  console.log(`Found ${camps.length} camps`);
  camps.forEach((c, i) => {
    console.log(`${i+1}. ${c.title} | Organizer: ${c.hospital?.name || 'N/A'} | Type: ${c.hospital?.facilityType || 'N/A'}`);
  });

  await mongoose.disconnect();
}

check().catch(console.error);
