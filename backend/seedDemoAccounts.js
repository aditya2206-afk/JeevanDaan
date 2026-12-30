import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import Donor from "./models/donorModel.js";
import Admin from "./models/adminModel.js";
import Facility from "./models/facilityModel.js";

dotenv.config();

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/JeevanDaan")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  });

// Demo credentials
const demoCredentials = {
  admin: {
    email: "admin@jeevandaan.demo",
    password: "Admin@123456",
    name: "Admin User (Demo)"
  },
  donor: {
    email: "donor@jeevandaan.demo",
    password: "Donor@123456",
    fullName: "John Doe",
    phone: "9876543210"
  },
  hospital: {
    email: "hospital@jeevandaan.demo",
    password: "Hospital@123456",
    name: "City General Hospital",
    phone: "8765432109",
    facilityType: "hospital"
  },
  bloodLab: {
    email: "bloodlab@jeevandaan.demo",
    password: "BloodLab@123456",
    name: "Premium Blood Center",
    phone: "7654321098",
    facilityType: "blood-lab"
  }
};

async function seedAll() {
  try {
    console.log("\n🚀 Starting Demo Account Seeding...\n");

    // 1. Seed Admin (always approved)
    console.log("🔐 Seeding Admin account...");
    await Admin.deleteMany({ email: demoCredentials.admin.email });
    const admin = new Admin({
      name: demoCredentials.admin.name,
      email: demoCredentials.admin.email,
      password: demoCredentials.admin.password,
      role: "admin",
      isActive: true
    });
    await admin.save();
    console.log(`✅ Admin created: ${demoCredentials.admin.email}`);

    // 2. Seed Donor
    console.log("\n🩸 Seeding Donor account...");
    await Donor.deleteMany({ email: demoCredentials.donor.email });
    const donor = new Donor({
      fullName: demoCredentials.donor.fullName,
      email: demoCredentials.donor.email,
      password: demoCredentials.donor.password,
      phone: demoCredentials.donor.phone,
      gender: "Male",
      bloodGroup: "A+",
      age: 25,
      weight: 70,
      address: {
        street: "123 Demo Street",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001"
      },
      eligibleToDonate: true,
      isActive: true
    });
    await donor.save();
    console.log(`✅ Donor created: ${demoCredentials.donor.email}`);

    // 3. Seed Hospital (approved status)
    console.log("\n🏥 Seeding Hospital account...");
    await Facility.deleteMany({ email: demoCredentials.hospital.email });
    const hospital = new Facility({
      name: demoCredentials.hospital.name,
      email: demoCredentials.hospital.email,
      password: demoCredentials.hospital.password,
      phone: demoCredentials.hospital.phone,
      emergencyContact: "8888888888",
      facilityType: "hospital",
      role: "hospital",
      facilityCategory: "Private",
      status: "approved", // Pre-approved for demo
      address: {
        street: "456 Hospital Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400002"
      },
      registrationNumber: "HOSP-DEMO-001",
      operatingHours: {
        open: "08:00",
        close: "20:00",
        workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
      },
      is24x7: false,
      emergencyServices: true,
      documents: {
        registrationProof: {
          url: "https://example.com/hospital-proof.pdf",
          filename: "hospital-registration.pdf"
        }
      },
      isActive: true,
      history: [
        {
          eventType: "Verification",
          description: "Demo facility auto-approved for testing",
          date: new Date()
        }
      ]
    });
    await hospital.save();
    console.log(`✅ Hospital created: ${demoCredentials.hospital.email}`);

    // 4. Seed Blood Lab (approved status)
    console.log("\n🧪 Seeding Blood Lab account...");
    await Facility.deleteMany({ email: demoCredentials.bloodLab.email });
    const bloodLab = new Facility({
      name: demoCredentials.bloodLab.name,
      email: demoCredentials.bloodLab.email,
      password: demoCredentials.bloodLab.password,
      phone: demoCredentials.bloodLab.phone,
      emergencyContact: "9999999999",
      facilityType: "blood-lab",
      role: "blood-lab",
      facilityCategory: "Private",
      status: "approved", // Pre-approved for demo
      address: {
        street: "789 Lab Street",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400003"
      },
      registrationNumber: "BLOODLAB-DEMO-001",
      operatingHours: {
        open: "09:00",
        close: "18:00",
        workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"]
      },
      is24x7: true,
      emergencyServices: true,
      documents: {
        registrationProof: {
          url: "https://example.com/bloodlab-proof.pdf",
          filename: "bloodlab-registration.pdf"
        }
      },
      isActive: true,
      history: [
        {
          eventType: "Verification",
          description: "Demo blood lab auto-approved for testing",
          date: new Date()
        }
      ]
    });
    await bloodLab.save();
    console.log(`✅ Blood Lab created: ${demoCredentials.bloodLab.email}`);

    console.log("\n" + "=".repeat(50));
    console.log("✅ ALL DEMO ACCOUNTS CREATED SUCCESSFULLY!");
    console.log("=".repeat(50));

    // Output credentials table
    console.log("\n📋 DEMO CREDENTIALS:");
    console.log("-".repeat(60));
    console.log(`Role          | Email                          | Password`);
    console.log("-".repeat(60));
    console.log(`Admin         | ${demoCredentials.admin.email.padEnd(34)} | ${demoCredentials.admin.password}`);
    console.log(`Donor         | ${demoCredentials.donor.email.padEnd(34)} | ${demoCredentials.donor.password}`);
    console.log(`Hospital      | ${demoCredentials.hospital.email.padEnd(34)} | ${demoCredentials.hospital.password}`);
    console.log(`Blood Lab     | ${demoCredentials.bloodLab.email.padEnd(34)} | ${demoCredentials.bloodLab.password}`);
    console.log("-".repeat(60));

    console.log("\n🌐 Login URLs:");
    console.log(`  - Admin:     http://localhost:5174/login → Admin Dashboard`);
    console.log(`  - Donor:     http://localhost:5174/login → Donor Dashboard`);
    console.log(`  - Hospital:  http://localhost:5174/login → Hospital Dashboard`);
    console.log(`  - Blood Lab: http://localhost:5174/login → Blood Lab Dashboard`);

    process.exit(0);
  } catch (error) {
    console.error("\n❌ Seeding Error:", error);
    process.exit(1);
  }
}

// Run seeding
seedAll();