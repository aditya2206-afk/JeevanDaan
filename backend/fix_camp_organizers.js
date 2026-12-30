import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Facility from './models/facilityModel.js';
import BloodCamp from './models/bloodCampModel.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/JeevanDaan';

async function fixCamps() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // 1. Get facilities
  const facilities = await Facility.find();
  console.log('Found facilities:');
  facilities.forEach(f => console.log(`- ${f._id}: ${f.name} (${f.facilityType}, ${f.email})`));

  // Find demo blood lab
  const bloodLab = facilities.find(f => f.facilityType === 'blood-lab' || f.email.includes('bloodlab'));
  const hospital = facilities.find(f => f.facilityType === 'hospital');

  console.log('\nSelected Blood Lab:', bloodLab ? `${bloodLab.name} (${bloodLab._id})` : 'None');
  console.log('Selected Hospital:', hospital ? `${hospital.name} (${hospital._id})` : 'None');

  // 2. Find camps with missing hospital or invalid hospital ref
  const camps = await BloodCamp.find().populate('hospital');
  console.log('\nChecking camps:');

  for (const camp of camps) {
    if (!camp.hospital) {
      console.log(`Camp "${camp.title}" has invalid/missing organizer.`);

      let targetFacility = bloodLab || hospital || facilities[0];
      if (camp.title.toLowerCase().includes('jeevandaan')) {
        // Link "jeevandaan" camp specifically to blood lab if available
        targetFacility = bloodLab || facilities[0];
      }

      if (targetFacility) {
        // Raw update in DB to bypass population issues
        await BloodCamp.updateOne(
          { _id: camp._id },
          { $set: { hospital: targetFacility._id } }
        );
        console.log(`-> Updated "${camp.title}" organizer to ${targetFacility.name} (${targetFacility._id})`);
      }
    } else {
      console.log(`Camp "${camp.title}" has valid organizer: ${camp.hospital.name}`);
    }
  }

  await mongoose.disconnect();
  console.log('Done fixing camps!');
}

fixCamps().catch(console.error);