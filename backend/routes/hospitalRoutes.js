import express from "express";
import { protectFacility, hospitalOnly } from "../middlewares/facilityMiddleware.js";
import {
  hospitalRequestBlood,
  getHospitalRequests,
  cancelHospitalRequest,
  getHospitalDashboard,
  getHospitalStock,
  getHospitalHistory,
  getAllDonors,
  logContactAttempt,
} from "../controllers/hospitalController.js";

const router = express.Router();

router.use(protectFacility, hospitalOnly);

router.post("/blood/request", hospitalRequestBlood);
router.get("/blood/requests", getHospitalRequests);
router.patch("/blood/requests/:id/cancel", cancelHospitalRequest);

router.get("/dashboard", getHospitalDashboard);
router.get("/blood/stock", getHospitalStock);
router.get("/history", getHospitalHistory);

router.get("/donors", getAllDonors);
router.post("/donors/:id/contact", logContactAttempt);

export default router;
