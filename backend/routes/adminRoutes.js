import express from "express";
import { protect, adminOnly } from "../middlewares/authMiddleware.js";
import {
  getAllFacilities,
  approveFacility,
  rejectFacility,
  toggleFacilityStatus,
  getDashboardStats,
  getAllDonors,
  toggleDonorStatus,
  getAllDonations,
  getAllCamps,
  adminUpdateCampStatus,
  getBloodInventoryOverview,
  getAllBloodRequests,
  getContactMessages,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect);
router.use(adminOnly);

router.get("/dashboard", getDashboardStats);
router.get("/facilities", getAllFacilities);
router.put("/facility/approve/:id", approveFacility);
router.put("/facility/reject/:id", rejectFacility);
router.patch("/facilities/:id/status", toggleFacilityStatus);
router.get("/donors", getAllDonors);
router.patch("/donors/:id/status", toggleDonorStatus);
router.get("/donations", getAllDonations);
router.get("/camps", getAllCamps);
router.patch("/camps/:id/status", adminUpdateCampStatus);
router.get("/blood-inventory", getBloodInventoryOverview);
router.get("/blood-requests", getAllBloodRequests);
router.get("/contacts", getContactMessages);

export default router;
