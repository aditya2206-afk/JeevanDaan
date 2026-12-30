import mongoose from "mongoose";
import Donor from "../models/donorModel.js";
import Facility from "../models/facilityModel.js";
import Blood from "../models/bloodModel.js";
import BloodCamp from "../models/bloodCampModel.js";
import BloodRequest from "../models/bloodRequestModel.js";
import Notification from "../models/notificationModel.js";
import ContactMessage from "../models/contactModel.js";
import {
  computeCampStatus,
  decorateCamp,
  computeCampStats,
  syncCampStatusesInDB,
} from "../utils/campStatus.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const COOLDOWN_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export function formatEligibleDateIST(dateValue) {
  if (!dateValue) return "";
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Resolves the latest successful (verified) whole-blood donation date.
 * Pending, rejected, or unverified records never trigger a cooldown.
 */
export function getLatestSuccessfulDonationDate(donor) {
  if (!donor) return null;

  if (Array.isArray(donor.donationHistory) && donor.donationHistory.length > 0) {
    const successful = donor.donationHistory.filter(
      (entry) =>
        entry &&
        entry.verified === true &&
        entry.status !== "pending" &&
        entry.status !== "rejected" &&
        entry.status !== "cancelled" &&
        entry.donationDate
    );

    if (successful.length === 0) {
      return null;
    }

    let latest = null;
    for (const entry of successful) {
      const d = new Date(entry.donationDate);
      if (!Number.isNaN(d.getTime()) && (!latest || d > latest)) {
        latest = d;
      }
    }
    return latest;
  }

  if (donor.lastDonationDate) {
    const d = new Date(donor.lastDonationDate);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  return null;
}

// 🧩 Helper: consistent donor eligibility computation (single source of truth)
export const computeDonorEligibility = (donor, now = new Date()) => {
  const manualEligible = donor?.eligibleToDonate !== false;
  const nowDate = now instanceof Date ? now : new Date(now);
  let cooldownPassed = true;
  let nextEligibleDate = null;
  let remainingCooldownDays = 0;
  let cooldownMessage = "";

  const lastDonation = getLatestSuccessfulDonationDate(donor);
  if (lastDonation) {
    const next = new Date(lastDonation.getTime() + COOLDOWN_DAYS * DAY_MS);
    nextEligibleDate = next;

    const diffMs = next.getTime() - nowDate.getTime();
    if (diffMs > 0) {
      cooldownPassed = false;
      remainingCooldownDays = Math.ceil(diffMs / DAY_MS);
      cooldownMessage = `You recently donated blood. You can donate again on ${formatEligibleDateIST(next)}.`;
    }
  }

  const isEligible = cooldownPassed && manualEligible;
  const eligibilityMessage = !cooldownPassed
    ? cooldownMessage
    : !manualEligible
    ? "You are currently marked ineligible to donate blood."
    : "";

  return {
    isEligible,
    cooldownPassed,
    manualEligible,
    lastDonationDate: lastDonation,
    nextEligibleDate,
    nextEligibleDateFormatted: nextEligibleDate ? formatEligibleDateIST(nextEligibleDate) : null,
    remainingCooldownDays,
    cooldownMessage,
    eligibilityMessage,
  };
};

// 🧩 Get Dashboard Overview Stats
export const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalDonors,
      totalFacilities,
      totalHospitals,
      totalBloodBanks,
      pendingFacilities,
      approvedFacilities,
      rejectedFacilities,
      donors,
      totalDonationsResult,
      allCampsForCount,
      totalRequests,
      pendingRequests,
      acceptedRequests,
      fulfilledRequests,
      rejectedRequests,
      stockByGroup,
      recentFacilities,
      recentDonors,
      recentCamps,
      recentRequests,
    ] = await Promise.all([
      Donor.countDocuments(),
      Facility.countDocuments(),
      Facility.countDocuments({ facilityType: "hospital" }),
      Facility.countDocuments({ facilityType: "blood-lab" }),
      Facility.countDocuments({ status: "pending" }),
      Facility.countDocuments({ status: "approved" }),
      Facility.countDocuments({ status: "rejected" }),
      Donor.find({}, "lastDonationDate eligibleToDonate isActive"),
      Donor.aggregate([
        { $project: { donationCount: { $size: { $ifNull: ["$donationHistory", []] } } } },
        { $group: { _id: null, total: { $sum: "$donationCount" } } },
      ]),
      BloodCamp.find({ status: { $ne: "Cancelled" } }).select("date time status").lean(),
      BloodRequest.countDocuments(),
      BloodRequest.countDocuments({ status: "pending" }),
      BloodRequest.countDocuments({ status: { $in: ["accepted", "reserved"] } }),
      BloodRequest.countDocuments({ status: "fulfilled" }),
      BloodRequest.countDocuments({ status: "rejected" }),
      Blood.aggregate([
        { $match: { bloodLab: { $exists: true, $ne: null }, expiryDate: { $gt: now } } },
        {
          $group: {
            _id: "$bloodGroup",
            totalUnits: {
              $sum: {
                $max: [{ $subtract: ["$quantity", { $ifNull: ["$reservedQuantity", 0] }] }, 0],
              },
            },
          },
        },
      ]),
      Facility.find({ "history.0": { $exists: true } })
        .select("name facilityType history")
        .limit(20)
        .lean(),
      Donor.find({}, "fullName email createdAt donationHistory")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      BloodCamp.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      BloodRequest.find({})
        .populate("hospitalId", "name")
        .populate("labId", "name")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const totalDonations = totalDonationsResult[0]?.total || 0;
    const adminCampStats = computeCampStats(allCampsForCount, now);
    const upcomingCamps = adminCampStats.upcoming + adminCampStats.ongoing;
    const activeDonors = donors.filter(
      (donor) => donor.isActive !== false && computeDonorEligibility(donor).isEligible
    ).length;

    const totalAvailableUnits = stockByGroup.reduce((sum, g) => sum + g.totalUnits, 0);
    const criticalStock = BLOOD_GROUPS.filter((bg) => {
      const found = stockByGroup.find((g) => g._id === bg);
      return !found || found.totalUnits < 5;
    }).length;

    const activity = [];
    recentFacilities.forEach((facility) => {
      (facility.history || []).slice(-3).forEach((h) => {
        activity.push({
          type: "facility",
          description: `${facility.name} (${facility.facilityType}): ${h.description}`,
          timestamp: h.date,
          facilityType: facility.facilityType,
        });
      });
    });

    recentDonors.forEach((donor) => {
      activity.push({
        type: "donor_registration",
        description: `New donor registered: ${donor.fullName}`,
        timestamp: donor.createdAt,
        donorId: donor._id,
      });

      if (donor.donationHistory && donor.donationHistory.length > 0) {
        donor.donationHistory.slice(-2).forEach((donation) => {
          activity.push({
            type: "donation",
            description: `Donation by ${donor.fullName}: ${donation.bloodGroup} (${donation.quantity} unit${donation.quantity > 1 ? "s" : ""})`,
            timestamp: donation.donationDate,
            donorId: donor._id,
          });
        });
      }
    });

    recentCamps.forEach((camp) => {
      const liveStatus = computeCampStatus(camp, now);
      activity.push({
        type: "camp",
        description: `Blood camp ${liveStatus.toLowerCase()}: ${camp.title} at ${camp.location?.venue || camp.location?.city || ""}`,
        timestamp: camp.createdAt,
        campId: camp._id,
        status: liveStatus,
      });
    });

    recentRequests.forEach((request) => {
      activity.push({
        type: "blood_request",
        description: `Blood request ${request.status}: ${request.units} units of ${request.bloodType} (${request.hospitalId?.name || "Hospital"} → ${request.labId?.name || "Blood Lab"})`,
        timestamp: request.createdAt,
        requestId: request._id,
        status: request.status,
      });
    });

    const sortedActivity = activity
      .filter((a) => a.timestamp)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 12);

    return res.status(200).json({
      success: true,
      message: "Dashboard stats fetched successfully",
      data: {
        totalDonors,
        totalFacilities,
        totalHospitals,
        totalBloodBanks,
        approvedFacilities,
        pendingFacilities,
        rejectedFacilities,
        pendingApprovals: pendingFacilities,
        totalDonations,
        activeDonors,
        upcomingCamps,
        totalRequests,
        pendingRequests,
        acceptedRequests,
        fulfilledRequests,
        rejectedRequests,
        totalAvailableUnits,
        criticalStock,
        recentActivity: sortedActivity,
      },
    });
  } catch (err) {
    console.error("Admin Stats Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard stats",
    });
  }
};

// 🧍 Get All Donors (with search, filters, pagination)
export const getAllDonors = async (req, res) => {
  try {
    const {
      search = "",
      bloodGroup = "",
      bloodType = "",
      city = "",
      eligibility = "",
      status = "",
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }, { "address.city": rx }];
    }
    const bg = bloodGroup || bloodType;
    if (bg && bg !== "all") filter.bloodGroup = bg;
    if (city && city !== "all") filter["address.city"] = { $regex: city.trim(), $options: "i" };
    if (status === "active") filter.isActive = { $ne: false };
    if (status === "inactive") filter.isActive = false;

    const allMatching = await Donor.find(filter)
      .select("-password -__v")
      .sort({ createdAt: -1 })
      .lean();

    let enriched = allMatching.map((donor) => {
      const elig = computeDonorEligibility(donor);
      return {
        ...donor,
        isEligible: elig.isEligible,
        canDonate: elig.isEligible,
        nextEligibleDate: elig.nextEligibleDate,
        remainingCooldownDays: elig.remainingCooldownDays,
        totalDonations: (donor.donationHistory || []).length,
      };
    });

    if (eligibility === "eligible") {
      enriched = enriched.filter((d) => d.isEligible);
    } else if (eligibility === "ineligible") {
      enriched = enriched.filter((d) => !d.isEligible);
    }

    const total = enriched.length;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;
    const paginated = enriched.slice(skip, skip + limitNum);

    const stats = {
      total,
      eligible: enriched.filter((d) => d.isEligible).length,
      active: enriched.filter((d) => d.isActive !== false).length,
      bloodTypes: new Set(enriched.map((d) => d.bloodGroup).filter(Boolean)).size,
      totalDonations: enriched.reduce((sum, d) => sum + d.totalDonations, 0),
    };

    return res.status(200).json({
      success: true,
      message: "Donors fetched successfully",
      data: {
        donors: paginated,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
          hasNext: skip + paginated.length < total,
          hasPrev: pageNum > 1,
        },
        stats,
      },
    });
  } catch (err) {
    console.error("Get All Donors Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching donors",
    });
  }
};

// 🔄 Toggle Donor Active Status
export const toggleDonorStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid donor ID" });
    }
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive boolean is required" });
    }

    const donor = await Donor.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, select: "-password -__v" }
    );
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    return res.status(200).json({
      success: true,
      message: `Donor account ${isActive ? "activated" : "deactivated"} successfully`,
      data: { donor },
    });
  } catch (err) {
    console.error("Toggle Donor Status Error:", err.message);
    return res.status(500).json({ success: false, message: "Error updating donor status" });
  }
};

// 🏥 Get All Facilities (with search, filters, pagination)
export const getAllFacilities = async (req, res) => {
  try {
    const { search = "", type = "", facilityType = "", status = "", page = 1, limit = 50 } = req.query;
    const filter = {};
    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      filter.$or = [{ name: rx }, { email: rx }, { registrationNumber: rx }, { "address.city": rx }];
    }
    const fType = facilityType || type;
    if (fType && fType !== "all") filter.facilityType = fType;
    if (status && status !== "all") filter.status = status;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [facilities, total, hospitalsCount, labsCount, pendingCount, approvedCount] = await Promise.all([
      Facility.find(filter)
        .select("-password -__v")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Facility.countDocuments(filter),
      Facility.countDocuments({ facilityType: "hospital" }),
      Facility.countDocuments({ facilityType: "blood-lab" }),
      Facility.countDocuments({ status: "pending" }),
      Facility.countDocuments({ status: "approved" }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Facilities fetched successfully",
      data: {
        facilities,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
          hasNext: skip + facilities.length < total,
          hasPrev: pageNum > 1,
        },
        stats: {
          total: hospitalsCount + labsCount,
          hospitals: hospitalsCount,
          bloodLabs: labsCount,
          pending: pendingCount,
          approved: approvedCount,
        },
      },
    });
  } catch (err) {
    console.error("Get All Facilities Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching facilities",
    });
  }
};

// ✅ Approve a Facility
export const approveFacility = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid facility ID" });
    }
    const facility = await Facility.findById(req.params.id);
    if (!facility) {
      return res.status(404).json({ success: false, message: "Facility not found" });
    }

    facility.status = "approved";
    facility.rejectionReason = undefined;
    facility.approvedBy = req.user.id;
    facility.approvedAt = new Date();
    facility.isActive = true;
    facility.history.push({
      eventType: "Verification",
      description: "Facility approved by admin",
      date: new Date(),
    });
    await facility.save();

    Notification.create({
      recipientId: facility._id,
      recipientRole: facility.facilityType,
      type: "facility_approved",
      title: "Facility Account Approved",
      message: "Your facility has been verified and approved by JeevanDaan administration.",
      link: facility.facilityType === "hospital" ? "/hospital" : "/lab",
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Facility approved successfully",
      data: { facility },
    });
  } catch (err) {
    console.error("Facility Approval Error:", err.message);
    return res.status(500).json({ success: false, message: "Error approving facility" });
  }
};

// ❌ Reject Facility
export const rejectFacility = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid facility ID" });
    }
    const facility = await Facility.findById(req.params.id);
    if (!facility) {
      return res.status(404).json({ success: false, message: "Facility not found" });
    }

    const { rejectionReason } = req.body;
    if (!rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required.",
      });
    }

    facility.status = "rejected";
    facility.rejectionReason = rejectionReason.trim();
    facility.history.push({
      eventType: "Verification",
      description: `Facility rejected: ${rejectionReason.trim()}`,
      date: new Date(),
    });
    await facility.save();

    Notification.create({
      recipientId: facility._id,
      recipientRole: facility.facilityType,
      type: "facility_rejected",
      title: "Facility Application Rejected",
      message: `Reason: ${rejectionReason.trim()}`,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Facility rejected and status updated",
      data: { facility },
    });
  } catch (err) {
    console.error("Facility Rejection Error:", err.message);
    return res.status(500).json({ success: false, message: "Error rejecting facility" });
  }
};

// 🔄 Toggle Facility Active Status
export const toggleFacilityStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid facility ID" });
    }
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive boolean is required" });
    }

    const facility = await Facility.findByIdAndUpdate(
      id,
      {
        isActive,
        $push: {
          history: {
            eventType: "Verification",
            description: `Facility ${isActive ? "activated" : "deactivated"} by admin`,
            date: new Date(),
          },
        },
      },
      { new: true, select: "-password -__v" }
    );

    if (!facility) {
      return res.status(404).json({ success: false, message: "Facility not found" });
    }

    return res.status(200).json({
      success: true,
      message: `Facility ${isActive ? "activated" : "deactivated"} successfully`,
      data: { facility },
    });
  } catch (err) {
    console.error("Toggle Facility Status Error:", err.message);
    return res.status(500).json({ success: false, message: "Error updating facility status" });
  }
};

// 📋 Get All Donations (Admin)
export const getAllDonations = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = "",
      bloodGroup = "",
      bloodType = "",
      status = "all",
      sortBy = "date",
      sortOrder = "desc",
    } = req.query;

    const basePipeline = [
      { $unwind: "$donationHistory" },
      {
        $lookup: {
          from: "facilities",
          localField: "donationHistory.facility",
          foreignField: "_id",
          as: "facilityInfo",
        },
      },
      { $unwind: { path: "$facilityInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: "$donationHistory._id",
          donorId: "$_id",
          donorName: "$fullName",
          donorEmail: "$email",
          donorPhone: "$phone",
          bloodGroup: "$donationHistory.bloodGroup",
          quantity: "$donationHistory.quantity",
          donationDate: "$donationHistory.donationDate",
          facility: "$donationHistory.facility",
          facilityName: { $ifNull: ["$facilityInfo.name", "N/A"] },
          facilityType: "$facilityInfo.facilityType",
          verified: { $ifNull: ["$donationHistory.verified", false] },
          remarks: "$donationHistory.remarks",
        },
      },
    ];

    const matchStage = {};
    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      matchStage.$or = [
        { donorName: rx },
        { donorEmail: rx },
        { donorPhone: rx },
        { facilityName: rx },
      ];
    }
    const bg = bloodGroup || bloodType;
    if (bg && bg !== "all") matchStage.bloodGroup = bg;
    if (status === "verified") matchStage.verified = true;
    else if (status === "unverified") matchStage.verified = false;

    if (Object.keys(matchStage).length > 0) {
      basePipeline.push({ $match: matchStage });
    }

    const sortField =
      sortBy === "donor"
        ? "donorName"
        : sortBy === "bloodGroup"
        ? "bloodGroup"
        : "donationDate";
    const sortStage = { [sortField]: sortOrder === "asc" ? 1 : -1 };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [donations, summaryAgg] = await Promise.all([
      Donor.aggregate([...basePipeline, { $sort: sortStage }, { $skip: skip }, { $limit: limitNum }]),
      Donor.aggregate([
        ...basePipeline,
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            verified: { $sum: { $cond: ["$verified", 1, 0] } },
            totalUnits: { $sum: { $ifNull: ["$quantity", 0] } },
            uniqueDonors: { $addToSet: "$donorId" },
            uniqueFacilities: { $addToSet: "$facility" },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || { total: 0, verified: 0, totalUnits: 0, uniqueDonors: [], uniqueFacilities: [] };

    return res.status(200).json({
      success: true,
      message: "Donations fetched successfully",
      data: {
        donations,
        pagination: {
          total: summary.total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(summary.total / limitNum), 1),
          hasNext: skip + donations.length < summary.total,
          hasPrev: pageNum > 1,
        },
        stats: {
          total: summary.total,
          verified: summary.verified,
          unverified: summary.total - summary.verified,
          totalUnits: summary.totalUnits,
          uniqueDonors: summary.uniqueDonors.length,
          uniqueFacilities: summary.uniqueFacilities.filter(Boolean).length,
        },
      },
    });
  } catch (err) {
    console.error("Get All Donations Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching donations",
    });
  }
};

// 🏕️ Get All Camps (Admin) — live Asia/Kolkata status computation
export const getAllCamps = async (req, res) => {
  try {
    const { page = 1, limit = 20, status = "all", search = "" } = req.query;
    const now = new Date();
    const filter = {};
    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      filter.$or = [{ title: rx }, { "location.city": rx }, { "location.venue": rx }];
    }

    const allRawCamps = await BloodCamp.find(filter)
      .populate("hospital", "name email phone facilityType")
      .sort({ date: -1 })
      .lean();

    await syncCampStatusesInDB(BloodCamp, allRawCamps, now);

    const formattedCamps = allRawCamps.map((c) => {
      const d = decorateCamp(c, now);
      return {
        ...d,
        registeredCount: (c.registeredDonors || []).filter((r) => r.status !== "cancelled").length,
      };
    });

    const statsObj = computeCampStats(formattedCamps, now);
    const filtered = status && status !== "all" ? formattedCamps.filter((c) => c.status === status) : formattedCamps;

    const total = filtered.length;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;
    const paged = filtered.slice(skip, skip + limitNum);

    return res.status(200).json({
      success: true,
      message: "Camps fetched successfully",
      data: {
        camps: paged,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
          hasNext: skip + paged.length < total,
          hasPrev: pageNum > 1,
        },
        stats: statsObj,
      },
    });
  } catch (err) {
    console.error("Get All Camps Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching camps",
    });
  }
};

// 🔄 Admin Update Camp Status
export const adminUpdateCampStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ["Upcoming", "Ongoing", "Completed", "Cancelled"];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Allowed: ${valid.join(", ")}` });
    }

    const existing = await BloodCamp.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Camp not found" });
    }

    if (status === "Upcoming" || status === "Ongoing") {
      const liveByDate = computeCampStatus({ ...existing.toObject(), status: "Upcoming" });
      if (liveByDate === "Completed") {
        return res.status(400).json({
          success: false,
          message: "Cannot mark an expired camp as Upcoming or Ongoing. Update the camp date first.",
        });
      }
    }

    existing.status = status;
    await existing.save();
    const camp = existing;

    if (status === "Cancelled" && camp.registeredDonors?.length > 0) {
      const notifs = camp.registeredDonors
        .filter((r) => r.status !== "cancelled")
        .map((r) => ({
          recipientId: r.donor,
          recipientRole: "donor",
          type: "camp_cancelled",
          title: "Donation Camp Cancelled",
          message: `"${camp.title}" scheduled on ${new Date(camp.date).toLocaleDateString()} has been cancelled.`,
          link: "/donor/camps",
        }));
      if (notifs.length > 0) Notification.insertMany(notifs).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Camp status updated to ${status}`,
      data: { camp },
    });
  } catch (err) {
    console.error("Admin Update Camp Status Error:", err.message);
    return res.status(500).json({ success: false, message: "Error updating camp status" });
  }
};

// 🩸 Get Blood Inventory Overview (Admin) — properly separates available vs expired units
export const getBloodInventoryOverview = async (req, res) => {
  try {
    const { bloodType = "", bloodGroup = "", search = "" } = req.query;
    const now = new Date();

    const [labStock, hospitalStock, expiredAgg, rawBatches] = await Promise.all([
      Blood.aggregate([
        { $match: { bloodLab: { $exists: true, $ne: null }, expiryDate: { $gt: now } } },
        {
          $group: {
            _id: "$bloodGroup",
            totalUnits: { $sum: { $max: [{ $subtract: ["$quantity", { $ifNull: ["$reservedQuantity", 0] }] }, 0] } },
            reservedUnits: { $sum: { $ifNull: ["$reservedQuantity", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      Blood.aggregate([
        { $match: { hospital: { $exists: true, $ne: null }, expiryDate: { $gt: now } } },
        { $group: { _id: "$bloodGroup", totalUnits: { $sum: "$quantity" }, count: { $sum: 1 } } },
      ]),
      Blood.aggregate([
        { $match: { expiryDate: { $lte: now } } },
        { $group: { _id: "$bloodGroup", expiredUnits: { $sum: "$quantity" } } },
      ]),
      Blood.find({})
        .populate("bloodLab", "name address.city facilityType")
        .populate("hospital", "name address.city facilityType")
        .sort({ bloodGroup: 1, expiryDate: 1 })
        .lean(),
    ]);

    const filterGroup = bloodGroup || bloodType;
    const inventory = BLOOD_GROUPS.filter((bg) => !filterGroup || filterGroup === "all" || bg === filterGroup).map(
      (bg) => {
        const lab = labStock.find((l) => l._id === bg) || { totalUnits: 0, reservedUnits: 0, count: 0 };
        const hosp = hospitalStock.find((h) => h._id === bg) || { totalUnits: 0, count: 0 };
        const exp = expiredAgg.find((e) => e._id === bg) || { expiredUnits: 0 };
        const totalAvailable = lab.totalUnits + hosp.totalUnits;
        return {
          bloodGroup: bg,
          labUnits: lab.totalUnits,
          reservedUnits: lab.reservedUnits,
          labEntries: lab.count,
          hospitalUnits: hosp.totalUnits,
          hospitalEntries: hosp.count,
          expiredUnits: exp.expiredUnits,
          totalUnits: totalAvailable,
          isCritical: totalAvailable < 5,
        };
      }
    );

    const batches = rawBatches
      .map((b) => {
        const facility = b.bloodLab || b.hospital;
        return {
          _id: b._id,
          bloodGroup: b.bloodGroup,
          quantity: b.quantity,
          reservedQuantity: b.reservedQuantity || 0,
          expiryDate: b.expiryDate,
          isExpired: new Date(b.expiryDate) <= now,
          facilityName: facility?.name || "Unknown",
          facilityType: facility?.facilityType || (b.bloodLab ? "blood-lab" : "hospital"),
          city: facility?.address?.city || "",
          updatedAt: b.updatedAt,
        };
      })
      .filter((b) => {
        if (filterGroup && filterGroup !== "all" && b.bloodGroup !== filterGroup) return false;
        if (search.trim()) {
          const s = search.trim().toLowerCase();
          return (
            b.bloodGroup.toLowerCase().includes(s) ||
            b.facilityName.toLowerCase().includes(s) ||
            b.city.toLowerCase().includes(s)
          );
        }
        return true;
      });

    const totalLabUnits = labStock.reduce((sum, s) => sum + s.totalUnits, 0);
    const totalHospitalUnits = hospitalStock.reduce((sum, s) => sum + s.totalUnits, 0);
    const totalExpiredUnits = expiredAgg.reduce((sum, s) => sum + s.expiredUnits, 0);
    const criticalCount = inventory.filter((i) => i.isCritical).length;

    return res.status(200).json({
      success: true,
      message: "Blood inventory fetched successfully",
      data: {
        inventory,
        batches,
        summary: {
          totalLabUnits,
          totalHospitalUnits,
          totalExpiredUnits,
          totalUnits: totalLabUnits + totalHospitalUnits,
          criticalCount,
        },
      },
    });
  } catch (err) {
    console.error("Get Blood Inventory Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching blood inventory",
    });
  }
};

// 📥 Get All Blood Requests (Admin monitoring)
export const getAllBloodRequests = async (req, res) => {
  try {
    const { status = "all", bloodType = "", page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (bloodType && bloodType !== "all") filter.bloodType = bloodType;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [requests, total] = await Promise.all([
      BloodRequest.find(filter)
        .populate("hospitalId", "name address.city")
        .populate("labId", "name address.city")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      BloodRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        requests,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
        },
      },
    });
  } catch (err) {
    console.error("Get All Blood Requests Error:", err.message);
    return res.status(500).json({ success: false, message: "Error fetching blood requests" });
  }
};

// ✉️ Get Contact Messages (Admin)
export const getContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.status(200).json({
      success: true,
      data: { messages },
    });
  } catch (err) {
    console.error("Get Contact Messages Error:", err.message);
    return res.status(500).json({ success: false, message: "Error fetching contact messages" });
  }
};
