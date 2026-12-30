import mongoose from "mongoose";
import Blood from "../models/bloodModel.js";
import Facility from "../models/facilityModel.js";
import BloodRequest from "../models/bloodRequestModel.js";
import Donor from "../models/donorModel.js";
import Notification from "../models/notificationModel.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

/* ==============================================================
   HOSPITAL BLOOD REQUEST MANAGEMENT
   ============================================================== */

export const hospitalRequestBlood = async (req, res) => {
  try {
    const hospitalId = req.user._id;
    const { labId, bloodType, units, urgency = "normal", requiredDate, notes = "" } = req.body;

    if (!labId || !bloodType || units === undefined || units === "") {
      return res.status(400).json({
        success: false,
        message: "Please provide blood lab, blood type, and required units.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(labId)) {
      return res.status(400).json({ success: false, message: "Invalid blood lab ID." });
    }

    if (!BLOOD_GROUPS.includes(bloodType)) {
      return res.status(400).json({ success: false, message: "Invalid blood type." });
    }

    const qty = Number(units);
    if (!Number.isFinite(qty) || qty < 1 || qty > 100) {
      return res.status(400).json({
        success: false,
        message: "Units must be a number between 1 and 100.",
      });
    }

    const validUrgencies = ["normal", "urgent", "emergency"];
    const normalizedUrgency = validUrgencies.includes(urgency) ? urgency : "normal";

    const lab = await Facility.findOne({
      _id: labId,
      facilityType: "blood-lab",
      status: "approved",
      isActive: { $ne: false },
    });

    if (!lab) {
      return res.status(404).json({
        success: false,
        message: "Blood lab not found or not approved.",
      });
    }

    const request = await BloodRequest.create({
      hospitalId,
      labId,
      bloodType,
      units: qty,
      urgency: normalizedUrgency,
      requiredDate: requiredDate ? new Date(requiredDate) : undefined,
      notes: notes.trim(),
    });

    await Facility.findByIdAndUpdate(hospitalId, {
      $push: {
        history: {
          eventType: "Blood Request",
          description: `Requested ${qty} units of ${bloodType} (${normalizedUrgency}) from ${lab.name}`,
          date: new Date(),
        },
      },
    });

    Notification.create({
      recipientId: lab._id,
      recipientRole: "blood-lab",
      type: "blood_request_created",
      title: normalizedUrgency === "emergency" ? "EMERGENCY Blood Request" : "New Blood Request",
      message: `${req.user.name} requested ${qty} unit(s) of ${bloodType} (${normalizedUrgency}).`,
      link: "/lab/requests",
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: "Blood request sent to lab successfully",
      data: { request },
    });
  } catch (error) {
    console.error("Hospital Request Blood Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Error sending blood request",
    });
  }
};

export const getHospitalRequests = async (req, res) => {
  try {
    const hospitalId = req.user._id;
    const requests = await BloodRequest.find({ hospitalId })
      .populate("labId", "name email phone address")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (err) {
    console.error("Get Hospital Requests Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch blood requests",
    });
  }
};

export const cancelHospitalRequest = async (req, res) => {
  try {
    const hospitalId = req.user._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid request ID" });
    }

    const request = await BloodRequest.findOne({ _id: id, hospitalId });
    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Only pending requests can be cancelled (current status: ${request.status}).`,
      });
    }

    request.status = "cancelled";
    request.cancelledAt = new Date();
    await request.save();

    Notification.create({
      recipientId: request.labId,
      recipientRole: "blood-lab",
      type: "blood_request_cancelled",
      title: "Blood Request Cancelled",
      message: `${req.user.name} cancelled their request for ${request.units} unit(s) of ${request.bloodType}.`,
      link: "/lab/requests",
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Blood request cancelled successfully",
      data: { request },
    });
  } catch (err) {
    console.error("Cancel Hospital Request Error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to cancel request" });
  }
};

/* ==============================================================
   HOSPITAL DASHBOARD & INVENTORY
   ============================================================== */

export const getHospitalDashboard = async (req, res) => {
  try {
    const hospitalId = req.user._id;
    const now = new Date();

    const [inventory, requests, hospital] = await Promise.all([
      Blood.find({ hospital: hospitalId }).lean(),
      BloodRequest.find({ hospitalId }).populate("labId", "name").sort({ createdAt: -1 }).lean(),
      Facility.findById(hospitalId).select("history name email phone address lastLogin status facilityType").lean(),
    ]);

    const availableInventory = inventory.filter((i) => new Date(i.expiryDate) > now);
    const totalUnits = availableInventory.reduce((sum, item) => sum + item.quantity, 0);
    const pendingRequests = requests.filter((r) => r.status === "pending").length;
    const acceptedRequests = requests.filter((r) => r.status === "accepted" || r.status === "fulfilled").length;
    const rejectedRequests = requests.filter((r) => r.status === "rejected").length;

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUnits,
          pendingRequests,
          acceptedRequests,
          rejectedRequests,
          totalRequests: requests.length,
        },
        inventory,
        recentRequests: requests.slice(0, 5),
        hospital,
      },
    });
  } catch (error) {
    console.error("Hospital Dashboard Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load hospital dashboard",
    });
  }
};

export const getHospitalStock = async (req, res) => {
  try {
    const hospitalId = req.user._id;
    const stock = await Blood.find({ hospital: hospitalId }).sort({ bloodGroup: 1, expiryDate: 1 }).lean();

    return res.status(200).json({
      success: true,
      data: stock,
    });
  } catch (error) {
    console.error("Get Hospital Stock Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hospital stock",
    });
  }
};

export const getHospitalHistory = async (req, res) => {
  try {
    const hospital = await Facility.findById(req.user._id).select("history lastLogin").lean();
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found" });
    }

    return res.status(200).json({
      success: true,
      data: {
        history: (hospital.history || []).sort((a, b) => new Date(b.date) - new Date(a.date)),
      },
    });
  } catch (error) {
    console.error("Get Hospital History Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hospital history",
    });
  }
};

/* ==============================================================
   DONOR DIRECTORY (Hospital access — verified hospitals only)
   ============================================================== */

export const getAllDonors = async (req, res) => {
  try {
    const {
      search = "",
      bloodGroup = "all",
      city = "all",
      availability = "all",
      sortBy = "lastDonation",
      page = 1,
      limit = 20,
    } = req.query;

    const conditions = [{ isActive: { $ne: false } }];

    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      conditions.push({
        $or: [{ fullName: rx }, { email: rx }, { phone: rx }, { "address.city": rx }],
      });
    }

    if (bloodGroup && bloodGroup !== "all") {
      conditions.push({ bloodGroup });
    }

    if (city && city !== "all") {
      conditions.push({ "address.city": { $regex: city.trim(), $options: "i" } });
    }

    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    if (availability === "available") {
      conditions.push({
        $or: [{ lastDonationDate: { $lt: ninetyDaysAgo } }, { lastDonationDate: { $exists: false } }, { lastDonationDate: null }],
      });
    } else if (availability === "soon") {
      const eightyThreeDaysAgo = new Date();
      eightyThreeDaysAgo.setDate(eightyThreeDaysAgo.getDate() - 83);
      conditions.push({
        lastDonationDate: { $gte: ninetyDaysAgo, $lte: eightyThreeDaysAgo },
      });
    }

    const filter = conditions.length > 1 ? { $and: conditions } : conditions[0];

    const sortOptions = {};
    switch (sortBy) {
      case "name":
        sortOptions.fullName = 1;
        break;
      case "bloodGroup":
        sortOptions.bloodGroup = 1;
        break;
      case "city":
        sortOptions["address.city"] = 1;
        break;
      default:
        sortOptions.lastDonationDate = -1;
        break;
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [donors, total, availableDonors, rareBloodDonors] = await Promise.all([
      Donor.find(filter)
        .select("fullName email phone bloodGroup lastDonationDate address isAvailable")
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Donor.countDocuments(filter),
      Donor.countDocuments({
        isActive: { $ne: false },
        $or: [{ lastDonationDate: { $lt: ninetyDaysAgo } }, { lastDonationDate: { $exists: false } }, { lastDonationDate: null }],
      }),
      Donor.countDocuments({
        isActive: { $ne: false },
        bloodGroup: { $in: ["O-", "AB-", "B-", "A-"] },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        donors,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
          hasNext: skip + donors.length < total,
          hasPrev: pageNum > 1,
        },
        stats: {
          total,
          available: availableDonors,
          rareBlood: rareBloodDonors,
        },
      },
    });
  } catch (err) {
    console.error("Get all donors error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch donors" });
  }
};

export const logContactAttempt = async (req, res) => {
  try {
    const donorId = req.params.id;
    const facilityId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(donorId)) {
      return res.status(400).json({ success: false, message: "Invalid donor ID" });
    }

    const donor = await Donor.findById(donorId);
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    await Promise.all([
      Facility.findByIdAndUpdate(facilityId, {
        $push: {
          history: {
            eventType: "Contact",
            description: `Contacted donor ${donor.fullName} (${donor.bloodGroup})`,
            date: new Date(),
          },
        },
      }),
      Donor.findByIdAndUpdate(donorId, {
        $push: {
          contactHistory: {
            contactedBy: facilityId,
            contactDate: new Date(),
            contactType: req.user.facilityType || "hospital",
          },
        },
      }),
    ]);

    return res.status(200).json({ success: true, message: "Contact logged successfully", data: {} });
  } catch (err) {
    console.error("Log contact error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to log contact" });
  }
};
