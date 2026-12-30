import Facility from "../models/facilityModel.js";
import BloodCamp from "../models/bloodCampModel.js";
import BloodRequest from "../models/bloodRequestModel.js";
import Blood from "../models/bloodModel.js";
import { computeCampStats } from "../utils/campStatus.js";

/**
 * @desc Get facility profile
 * @route GET /api/facility/profile
 */
export const getProfile = async (req, res) => {
  try {
    const facility = await Facility.findById(req.user._id)
      .select("-password -__v")
      .lean();

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: "Facility not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: { facility },
    });
  } catch (error) {
    console.error("Get Facility Profile Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching profile",
    });
  }
};

/**
 * @desc Update facility profile (standalone-MongoDB compatible — no multi-doc transaction required)
 * @route PUT /api/facility/profile
 */
export const updateProfile = async (req, res) => {
  try {
    const facilityId = req.user._id;
    const updates = req.body || {};

    const facility = await Facility.findById(facilityId).select("+password");
    if (!facility) {
      return res.status(404).json({
        success: false,
        message: "Facility not found",
      });
    }

    const allowedFields = ["name", "phone", "emergencyContact", "is24x7", "emergencyServices"];
    allowedFields.forEach((field) => {
      if (updates[field] !== undefined && updates[field] !== "") {
        facility[field] = updates[field];
      }
    });

    if (updates.address && typeof updates.address === "object") {
      facility.address = {
        street: updates.address.street?.trim() || facility.address.street,
        city: updates.address.city?.trim() || facility.address.city,
        state: updates.address.state?.trim() || facility.address.state,
        pincode: updates.address.pincode?.toString().trim() || facility.address.pincode,
      };
    }

    if (updates.operatingHours && typeof updates.operatingHours === "object") {
      facility.operatingHours = {
        open: updates.operatingHours.open || facility.operatingHours.open,
        close: updates.operatingHours.close || facility.operatingHours.close,
        workingDays: Array.isArray(updates.operatingHours.workingDays)
          ? updates.operatingHours.workingDays
          : facility.operatingHours.workingDays,
      };
    }

    if (updates.password) {
      if (updates.password.length < 6) {
        return res.status(400).json({
          success: false,
          message: "Password must be at least 6 characters long",
        });
      }
      // Pre-save hook hashes password once automatically
      facility.password = updates.password;
    }

    facility.history.push({
      eventType: "Profile Update",
      description: "Facility profile updated by user",
      date: new Date(),
    });
    if (facility.history.length > 50) {
      facility.history = facility.history.slice(-50);
    }

    await facility.save();

    const safeFacility = facility.toObject();
    delete safeFacility.password;

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: { facility: safeFacility },
    });
  } catch (error) {
    console.error("Update Facility Profile Error:", error.message);
    if (error.name === "ValidationError") {
      const validationErrors = {};
      for (const field in error.errors) {
        validationErrors[field] = error.errors[field].message;
      }
      return res.status(400).json({
        success: false,
        message: "Validation failed: Please check your input.",
        errors: validationErrors,
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

/**
 * @desc Facility dashboard overview (real DB queries)
 * @route GET /api/facility/dashboard
 */
export const getFacilityDashboard = async (req, res) => {
  try {
    const facilityId = req.user._id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const now = new Date();
    const [facility, facilityCamps, activeRequests, stockAgg] = await Promise.all([
      Facility.findById(facilityId).select("name history facilityType").lean(),
      BloodCamp.find({ hospital: facilityId }).select("date time status").lean(),
      BloodRequest.countDocuments({
        $or: [{ hospitalId: facilityId }, { labId: facilityId }],
        status: "pending",
      }),
      Blood.aggregate([
        {
          $match: {
            $or: [{ hospital: facilityId }, { bloodLab: facilityId }],
            expiryDate: { $gt: now },
          },
        },
        { $group: { _id: null, totalUnits: { $sum: "$quantity" } } },
      ]),
    ]);

    const campStats = computeCampStats(facilityCamps, now);
    const totalCamps = campStats.total;
    const upcomingCamps = campStats.upcoming + campStats.ongoing;

    if (!facility) {
      return res.status(404).json({ success: false, message: "Facility not found" });
    }

    const recentHistory = (facility.history || [])
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      data: {
        facility: facility.name,
        facilityType: facility.facilityType,
        stats: {
          totalCamps,
          upcomingCamps,
          bloodUnits: stockAgg[0]?.totalUnits || 0,
          activeRequests,
          totalHistory: (facility.history || []).length,
          recentHistory,
        },
      },
    });
  } catch (error) {
    console.error("Facility Dashboard Error:", error.message);
    return res.status(500).json({ success: false, message: "Error fetching dashboard data" });
  }
};

export const getAllLabs = async (req, res) => {
  try {
    const labs = await Facility.find({
      facilityType: "blood-lab",
      status: "approved",
      isActive: { $ne: false },
    })
      .select("name email phone address operatingHours is24x7 emergencyServices")
      .lean();

    return res.status(200).json({
      success: true,
      data: { labs },
    });
  } catch (error) {
    console.error("Get Labs Error:", error.message);
    return res.status(500).json({ success: false, message: "Error fetching blood labs" });
  }
};
