import express from "express";
import {
  getPublicStats,
  getPublicBloodAvailability,
  getPublicCamps,
  submitContactMessage,
} from "../controllers/publicController.js";

const router = express.Router();

router.get("/stats", getPublicStats);
router.get("/blood-availability", getPublicBloodAvailability);
router.get("/camps", getPublicCamps);
router.post("/contact", submitContactMessage);

export default router;
