import express from "express";
import {
  createBloodCamp,
  deleteBloodCamp,
  getBloodLabCamps,
  getBloodLabDashboard,
  getBloodLabHistory,
  updateBloodCamp,
  updateCampStatus,
  addBloodStock,
  removeBloodStock,
  getBloodStock,
  updateBloodRequestStatus,
  getLabBloodRequests,
  getAllLabs,
} from "../controllers/bloodLabController.js";
import { protectFacility, bloodLabOnly } from "../middlewares/facilityMiddleware.js";
import { getRecentDonations, markDonation, searchDonor } from "../controllers/donorController.js";

const router = express.Router();

// Any authenticated approved facility can list approved blood labs
router.get("/labs", protectFacility, getAllLabs);

// All remaining routes require an approved Blood Lab account
router.use(protectFacility, bloodLabOnly);

// Dashboard routes
router.get("/dashboard", getBloodLabDashboard);
router.get("/history", getBloodLabHistory);

// Camp management
router.post("/camps", createBloodCamp);
router.get("/camps", getBloodLabCamps);
router.put("/camps/:id", updateBloodCamp);
router.patch("/camps/:id/status", updateCampStatus);
router.delete("/camps/:id", deleteBloodCamp);

// Blood stock routes
router.post("/blood/add", addBloodStock);
router.post("/blood/remove", removeBloodStock);
router.get("/blood/stock", getBloodStock);

// Blood request routes
router.get("/blood/requests", getLabBloodRequests);
router.put("/blood/requests/:id", updateBloodRequestStatus);

// Donor & Donation recording routes
router.get("/donors/search", searchDonor);
router.post("/donors/donate/:id", markDonation);
router.get("/donations/recent", getRecentDonations);

export default router;
