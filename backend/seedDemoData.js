import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import Donor from "./models/donorModel.js";
import Facility from "./models/facilityModel.js";
import Blood from "./models/bloodModel.js";
import BloodRequest from "./models/bloodRequestModel.js";
import BloodCamp from "./models/bloodCampModel.js";
import Admin from "./models/adminModel.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/JeevanDaan";

const INDIAN_NAMES = [
  "Arun Kumar", "Priya Sharma", "Sanjay Singh", "Deepika Patel", "Rahul Verma",
  "Anjali Gupta", "Amit Shah", "Sunita Reddy", "Vikram Malhotra", "Neha Joshi",
  "Rohan Deshmukh", "Kavita Nair", "Aditya Bose", "Meera Iyer", "Rajesh Khanna",
  "Pooja Hegde", "Vivek Oberoi", "Swati Mishra", "Karan Johar", "Ritu Beri",
  "Vijay Mallya", "Aiswarya Rai", "Salman Khan", "Preity Zinta", "Hrithik Roshan",
  "Kareena Kapoor", "Ranbir Kapoor", "Alia Bhatt", "Varun Dhawan", "Sara Ali Khan",
  "Kartik Aaryan", "Janhvi Kapoor", "Ishaan Khatter", "Ananya Panday", "Ayushmann Khurrana",
  "Bhumi Pednekar", "Rajkummar Rao", "Taapsee Pannu", "Vicky Kaushal", "Katrina Kaif",
  "Ranveer Singh", "Deepika Padukone", "Shah Rukh Khan", "Aamir Khan", "Akshay Kumar",
  "Vidya Balan", "Priyanka Chopra", "Irfaan Khan", "Nawazuddin Siddiqui", "Manoj Bajpayee"
];

const CITIES = [
  { city: "Mumbai", state: "Maharashtra", pincode: "400001" },
  { city: "Delhi", state: "Delhi", pincode: "110001" },
  { city: "Bangalore", state: "Karnataka", pincode: "560001" },
  { city: "Hyderabad", state: "Telangana", pincode: "500001" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380001" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
  { city: "Kolkata", state: "West Bengal", pincode: "700001" },
  { city: "Pune", state: "Maharashtra", pincode: "411001" }
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

async function seedData() {
  try {
    console.log("🚀 Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const counts = {
      donors: { created: 0, skipped: 0 },
      hospitals: { created: 0, skipped: 0 },
      labs: { created: 0, skipped: 0 },
      camps: { created: 0, skipped: 0 },
      inventory: { created: 0, skipped: 0 },
      requests: { created: 0, skipped: 0 },
      donations: { created: 0 }
    };

    // 1. Seed Facilities (Hospitals and Labs)
    console.log("🏥 Seeding Facilities...");
    const hospitalNames = ["Lifeline Hospital", "City Care Clinic", "Holy Family Medical Center", "Metro General Hospital", "Apex Multispeciality", "Grace Hospital", "Sunrise Medical", "Unity Hospital"];
    const labNames = ["RedCross Lab", "Diagnostic Center", "Blood Line Services", "Wellness Blood Bank", "PureLife Labs"];

    const hospitalEmails = hospitalNames.map(name => `hospital.${name.toLowerCase().replace(/ /g, "")}@demo.jeevandaan.com`);
    const labEmails = labNames.map(name => `lab.${name.toLowerCase().replace(/ /g, "")}@demo.jeevandaan.com`);

    const allHospitals = [];
    for (let i = 0; i < hospitalNames.length; i++) {
      const email = hospitalEmails[i];
      let hospital = await Facility.findOne({ email });
      if (!hospital) {
        hospital = await Facility.create({
          name: hospitalNames[i],
          email,
          password: "Password@123",
          phone: `9${Math.floor(100000000 + Math.random() * 900000000)}`,
          emergencyContact: `8${Math.floor(100000000 + Math.random() * 900000000)}`,
          facilityType: "hospital",
          facilityCategory: "Private",
          registrationNumber: `HOSP-DEMO-${100 + i}`,
          address: {
            street: `${100 + i} Medical Square`,
            city: CITIES[i % CITIES.length].city,
            state: CITIES[i % CITIES.length].state,
            pincode: CITIES[i % CITIES.length].pincode
          },
          documents: { registrationProof: { url: "https://example.com/doc.pdf", filename: "reg.pdf" } },
          status: "approved",
          isDemoData: true,
          isActive: true
        });
        counts.hospitals.created++;
      } else {
        counts.hospitals.skipped++;
      }
      allHospitals.push(hospital);
    }

    const allLabs = [];
    for (let i = 0; i < labNames.length; i++) {
      const email = labEmails[i];
      let lab = await Facility.findOne({ email });
      if (!lab) {
        lab = await Facility.create({
          name: labNames[i],
          email,
          password: "Password@123",
          phone: `7${Math.floor(100000000 + Math.random() * 900000000)}`,
          emergencyContact: `7${Math.floor(100000000 + Math.random() * 900000000)}`,
          facilityType: "blood-lab",
          facilityCategory: "Private",
          registrationNumber: `LAB-DEMO-${100 + i}`,
          address: {
            street: `${200 + i} Lab Lane`,
            city: CITIES[(i + 4) % CITIES.length].city,
            state: CITIES[(i + 4) % CITIES.length].state,
            pincode: CITIES[(i + 4) % CITIES.length].pincode
          },
          documents: { registrationProof: { url: "https://example.com/doc.pdf", filename: "reg.pdf" } },
          status: "approved",
          isDemoData: true,
          isActive: true
        });
        counts.labs.created++;
      } else {
        counts.labs.skipped++;
      }
      allLabs.push(lab);
    }

    // Add existing demo accounts to the pools for relationship linking
    const demoHospital = await Facility.findOne({ email: "hospital@jeevandaan.demo" });
    const demoLab = await Facility.findOne({ email: "bloodlab@jeevandaan.demo" });
    if (demoHospital) allHospitals.push(demoHospital);
    if (demoLab) allLabs.push(demoLab);

    // 2. Seed Donors
    console.log("🩸 Seeding Donors...");
    const allDonors = [];
    for (let i = 0; i < 50; i++) {
      const name = INDIAN_NAMES[i];
      const email = `donor.${name.toLowerCase().replace(/ /g, ".")}@demo.jeevandaan.com`;
      let donor = await Donor.findOne({ email });
      if (!donor) {
        donor = await Donor.create({
          fullName: name,
          email,
          password: "Password@123",
          phone: `9${Math.floor(100000000 + Math.random() * 900000000)}`,
          gender: i % 2 === 0 ? "Male" : "Female",
          bloodGroup: BLOOD_GROUPS[i % BLOOD_GROUPS.length],
          age: 20 + Math.floor(Math.random() * 40),
          weight: 50 + Math.floor(Math.random() * 40),
          address: {
            street: `${Math.floor(Math.random() * 500)} Residency Road`,
            city: CITIES[i % CITIES.length].city,
            state: CITIES[i % CITIES.length].state,
            pincode: CITIES[i % CITIES.length].pincode
          },
          eligibleToDonate: Math.random() > 0.1,
          isDemoData: true,
          isActive: true
        });
        counts.donors.created++;
      } else {
        counts.donors.skipped++;
      }
      allDonors.push(donor);
    }

    // 3. Seed Blood Donation Camps
    console.log("🏕️ Seeding Blood Camps...");
    for (let i = 0; i < 10; i++) {
      const hospital = allHospitals[i % allHospitals.length];
      const title = `Mega Blood Donation Camp - ${hospital.name}`;
      let camp = await BloodCamp.findOne({ title, isDemoData: true });
      if (!camp) {
        const campDate = new Date();
        campDate.setDate(campDate.getDate() + (i - 5) * 10); // Some past, some future

        camp = await BloodCamp.create({
          hospital: hospital._id,
          title,
          description: "Help save lives by donating blood at our professional facility.",
          date: campDate,
          time: { start: "09:00", end: "17:00" },
          location: {
            venue: `${hospital.name} Auditorium`,
            city: hospital.address.city,
            state: hospital.address.state,
            pincode: hospital.address.pincode
          },
          expectedDonors: 50 + i * 10,
          actualDonors: i < 5 ? 40 + i * 8 : 0,
          status: i < 5 ? "Completed" : "Upcoming",
          isDemoData: true
        });
        counts.camps.created++;
      } else {
        counts.camps.skipped++;
      }
    }

    // 4. Seed Blood Inventory
    console.log("📦 Seeding Blood Inventory...");
    // 40 records across labs
    for (let i = 0; i < 40; i++) {
      const lab = allLabs[i % allLabs.length];
      const bloodGroup = BLOOD_GROUPS[i % BLOOD_GROUPS.length];

      const expiryDate = new Date();
      // Mix of fresh, near expiry, and expired
      if (i < 5) {
        expiryDate.setDate(expiryDate.getDate() - 5); // Expired
      } else if (i < 10) {
        expiryDate.setDate(expiryDate.getDate() + 3); // Near expiry
      } else {
        expiryDate.setDate(expiryDate.getDate() + 30); // Fresh
      }

      // Check if we already have this specific demo batch
      let stock = await Blood.findOne({
        bloodLab: lab._id,
        bloodGroup,
        isDemoData: true,
        // Using quantity as a unique marker for this seed run's individual records
        quantity: 10 + i
      });

      if (!stock) {
        await Blood.create({
          bloodGroup,
          quantity: 10 + i,
          expiryDate,
          bloodLab: lab._id,
          isDemoData: true
        });
        counts.inventory.created++;
      } else {
        counts.inventory.skipped++;
      }
    }

    // 5. Seed Hospital Blood Requests
    console.log("📥 Seeding Blood Requests...");
    for (let i = 0; i < 25; i++) {
      const hospital = allHospitals[i % allHospitals.length];
      const lab = allLabs[(i + 1) % allLabs.length];
      const bloodType = BLOOD_GROUPS[i % BLOOD_GROUPS.length];

      const note = `Urgent request for surgery - Demo Request #${i+1}`;
      let request = await BloodRequest.findOne({ notes: note, isDemoData: true });

      if (!request) {
        await BloodRequest.create({
          hospitalId: hospital._id,
          labId: lab._id,
          bloodType,
          units: 2 + (i % 5),
          status: i < 15 ? (i % 2 === 0 ? "accepted" : "rejected") : "pending",
          notes: note,
          isDemoData: true
        });
        counts.requests.created++;
      } else {
        counts.requests.skipped++;
      }
    }

    // 6. Seed Donation Records (Add to existing donors' history)
    console.log("💉 Seeding Donation History...");
    // 35 donation records across the 50 donors
    for (let i = 0; i < 35; i++) {
      const donor = allDonors[i % allDonors.length];
      const lab = allLabs[i % allLabs.length];

      const donationDate = new Date();
      donationDate.setMonth(donationDate.getMonth() - (1 + i % 12));

      // Check if donor already has this specific demo donation
      const alreadyHas = donor.donationHistory.some(d =>
        d.remarks === `Demo Donation #${i+1}`
      );

      if (!alreadyHas) {
        donor.donationHistory.push({
          donationDate,
          facility: lab._id,
          bloodGroup: donor.bloodGroup,
          quantity: 1,
          remarks: `Demo Donation #${i+1}`,
          verified: true
        });

        // Update last donation date if it's the most recent
        if (!donor.lastDonationDate || donationDate > donor.lastDonationDate) {
          donor.lastDonationDate = donationDate;
        }

        await donor.save();
        counts.donations.created++;
      }
    }

    console.log("\n" + "=".repeat(50));
    console.log("✅ SEEDING SUMMARY:");
    console.log("=".repeat(50));
    console.log(`Donors:        ${counts.donors.created} created, ${counts.donors.skipped} skipped`);
    console.log(`Hospitals:     ${counts.hospitals.created} created, ${counts.hospitals.skipped} skipped`);
    console.log(`Blood Labs:    ${counts.labs.created} created, ${counts.labs.skipped} skipped`);
    console.log(`Camps:         ${counts.camps.created} created, ${counts.camps.skipped} skipped`);
    console.log(`Inventory:     ${counts.inventory.created} created, ${counts.inventory.skipped} skipped`);
    console.log(`Requests:      ${counts.requests.created} created, ${counts.requests.skipped} skipped`);
    console.log(`Donations:     ${counts.donations.created} entries added to donor histories`);
    console.log("=".repeat(50));

    await mongoose.disconnect();
    console.log("👋 Disconnected from MongoDB");
  } catch (error) {
    console.error("❌ Seeding Error:", error);
    process.exit(1);
  }
}

seedData();
