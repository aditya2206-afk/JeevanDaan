import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin from "./models/adminModel.js";

dotenv.config();

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/JeevanDaan")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  });

const seedAdmin = async () => {
  try {
    console.log("\n🔐 Seeding Admin account...\n");

    // Remove existing admin with same email
    await Admin.deleteMany({ email: "suraj@admin.com" });

    // Create new admin
    const admin = new Admin({
      name: "Suraj Savle",
      email: "suraj@admin.com",
      password: "bbms@admin",
      role: "admin",
    });

    await admin.save();
    console.log("✅ Admin seeded successfully: suraj@admin.com");
    console.log("\n📋 For demo credentials, see DEMO_CREDENTIALS.md");
    console.log("   Or run: npm run seed-demo");

    process.exit(0);
  } catch (error) {
    console.error("\n❌ Seeding Error:", error);
    process.exit(1);
  }
};

seedAdmin();