import Donor from "../models/donorModel.js";
import Facility from "../models/facilityModel.js";
import Blood from "../models/bloodModel.js";
import BloodCamp from "../models/bloodCampModel.js";
import ContactMessage from "../models/contactModel.js";
import { decorateCamp, computeCampStats, syncCampStatusesInDB } from "../utils/campStatus.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

/**
 * GET /api/public/stats
 * Real platform statistics from MongoDB (never exposes personal data)
 */
export const getPublicStats = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalDonors,
      approvedFacilities,
      hospitals,
      bloodLabs,
      donationAgg,
      stockAgg,
      allCamps,
    ] = await Promise.all([
      Donor.countDocuments({ isActive: { $ne: false } }),
      Facility.countDocuments({ status: "approved", isActive: { $ne: false } }),
      Facility.countDocuments({ facilityType: "hospital", status: "approved", isActive: { $ne: false } }),
      Facility.countDocuments({ facilityType: "blood-lab", status: "approved", isActive: { $ne: false } }),
      Donor.aggregate([
        { $project: { count: { $size: { $ifNull: ["$donationHistory", []] } } } },
        { $group: { _id: null, total: { $sum: "$count" } } },
      ]),
      Blood.aggregate([
        { $match: { expiryDate: { $gt: now } } },
        { $group: { _id: null, totalUnits: { $sum: { $max: [{ $subtract: ["$quantity", { $ifNull: ["$reservedQuantity", 0] }] }, 0] } } } },
      ]),
      BloodCamp.find({ status: { $ne: "Cancelled" } }).select("date time status").lean(),
    ]);

    const campStats = computeCampStats(allCamps, now);
    const upcomingCamps = campStats.upcoming + campStats.ongoing;

    return res.status(200).json({
      success: true,
      data: {
        totalDonors,
        approvedFacilities,
        hospitals,
        bloodLabs,
        totalDonations: donationAgg[0]?.total || 0,
        availableUnits: stockAgg[0]?.totalUnits || 0,
        upcomingCamps,
      },
    });
  } catch (error) {
    console.error("Public Stats Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load platform statistics",
    });
  }
};

/**
 * GET /api/public/blood-availability
 * Public non-expired blood stock summary & facility-level availability (no donor PII)
 */
export const getPublicBloodAvailability = async (req, res) => {
  try {
    const { bloodGroup = "", city = "" } = req.query;
    const now = new Date();

    const matchStock = {
      expiryDate: { $gt: now },
      bloodLab: { $exists: true, $ne: null },
    };
    if (bloodGroup && bloodGroup !== "ALL" && BLOOD_GROUPS.includes(bloodGroup)) {
      matchStock.bloodGroup = bloodGroup;
    }

    const [summaryAgg, facilitiesStock] = await Promise.all([
      Blood.aggregate([
        { $match: { expiryDate: { $gt: now }, bloodLab: { $exists: true, $ne: null } } },
        {
          $group: {
            _id: "$bloodGroup",
            totalUnits: {
              $sum: {
                $max: [{ $subtract: ["$quantity", { $ifNull: ["$reservedQuantity", 0] }] }, 0],
              },
            },
            lastUpdated: { $max: "$updatedAt" },
          },
        },
      ]),
      Blood.find(matchStock)
        .populate({
          path: "bloodLab",
          select: "name address.city address.state status isActive",
        })
        .select("bloodGroup quantity reservedQuantity expiryDate updatedAt bloodLab")
        .sort({ bloodGroup: 1, updatedAt: -1 })
        .lean(),
    ]);

    const summary = BLOOD_GROUPS.map((group) => {
      const found = summaryAgg.find((s) => s._id === group);
      const units = found?.totalUnits || 0;
      const status = units === 0 ? "Critical" : units < 10 ? "Low" : units < 25 ? "Moderate" : "Available";
      return {
        bloodGroup: group,
        availableUnits: units,
        status,
        lastUpdated: found?.lastUpdated || null,
      };
    });

    const filteredRecords = facilitiesStock
      .filter((item) => item.bloodLab && item.bloodLab.status === "approved" && item.bloodLab.isActive !== false)
      .filter((item) => {
        if (!city) return true;
        return item.bloodLab.address?.city?.toLowerCase().includes(city.trim().toLowerCase());
      })
      .map((item) => ({
        _id: item._id,
        bloodGroup: item.bloodGroup,
        availableUnits: Math.max((item.quantity || 0) - (item.reservedQuantity || 0), 0),
        facilityName: item.bloodLab.name,
        city: item.bloodLab.address?.city || "",
        state: item.bloodLab.address?.state || "",
        lastUpdated: item.updatedAt,
      }))
      .filter((item) => item.availableUnits > 0);

    return res.status(200).json({
      success: true,
      data: {
        summary,
        records: filteredRecords,
      },
    });
  } catch (error) {
    console.error("Public Blood Availability Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load blood availability",
    });
  }
};

/**
 * GET /api/public/camps
 * Upcoming/ongoing camps only (dynamically computed in Asia/Kolkata — no expired or cancelled camps)
 */
export const getPublicCamps = async (req, res) => {
  try {
    const { city = "", search = "", limit = 20 } = req.query;
    const now = new Date();

    const filter = { status: { $ne: "Cancelled" } };
    if (city) {
      filter["location.city"] = { $regex: city.trim(), $options: "i" };
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { "location.venue": { $regex: search.trim(), $options: "i" } },
        { "location.city": { $regex: search.trim(), $options: "i" } },
      ];
    }

    const rawCamps = await BloodCamp.find(filter)
      .populate("hospital", "name address.city address.state facilityType")
      .select("-registeredDonors")
      .sort({ date: 1 })
      .lean();

    await syncCampStatusesInDB(BloodCamp, rawCamps, now);

    const activeCamps = rawCamps
      .map((camp) => decorateCamp(camp, now))
      .filter((camp) => camp.status === "Upcoming" || camp.status === "Ongoing")
      .sort((a, b) => new Date(a.startDateTime || a.date) - new Date(b.startDateTime || b.date))
      .slice(0, Math.min(Number(limit) || 20, 50));

    return res.status(200).json({
      success: true,
      data: { camps: activeCamps },
    });
  } catch (error) {
    console.error("Public Camps Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load upcoming camps",
    });
  }
};

/**
 * POST /api/public/contact
 * Persist contact form submission in MongoDB
 */
export const submitContactMessage = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, email, subject, and message are required.",
      });
    }

    const saved = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || "",
      subject: subject.trim(),
      message: message.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for reaching out. Your message has been received.",
      data: { id: saved._id },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const fieldErrors = {};
      for (const [k, v] of Object.entries(error.errors)) {
        fieldErrors[k] = v.message;
      }
      return res.status(400).json({
        success: false,
        message: "Please check your contact form details.",
        errors: fieldErrors,
      });
    }
    console.error("Submit Contact Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to submit message. Please try again later.",
    });
  }
};
