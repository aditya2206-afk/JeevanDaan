import express from "express";
import {
  getDonorCamps,
  getDonorHistory,
  getDonorProfile,
  getDonorStats,
  updateDonorProfile,
  registerForCamp,
  cancelCampRegistration,
} from "../controllers/donorController.js";
import { protectDonor } from "../middlewares/donorMiddleware.js";

const router = express.Router();

router.use(protectDonor);

router.get("/profile", getDonorProfile);
router.put("/profile", updateDonorProfile);
router.get("/camps", getDonorCamps);
router.post("/camps/:id/register", registerForCamp);
router.delete("/camps/:id/register", cancelCampRegistration);
router.get("/history", getDonorHistory);
router.get("/stats", getDonorStats);

export default router;
