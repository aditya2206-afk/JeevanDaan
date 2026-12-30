import mongoose from "mongoose";
import Blood from "../models/bloodModel.js";
import BloodCamp from "../models/bloodCampModel.js";
import Facility from "../models/facilityModel.js";
import BloodRequest from "../models/bloodRequestModel.js";
import Notification from "../models/notificationModel.js";
import Donor from "../models/donorModel.js";
import {
  computeCampStatus,
  decorateCamp,
  computeCampStats,
  syncCampStatusesInDB,
  isCampWindowInPast,
} from "../utils/campStatus.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

/* ==============================================================
   BLOOD LAB DASHBOARD & HISTORY
   ============================================================== */

export const getBloodLabDashboard = async (req, res) => {
  try {
    const labId = req.user._id;
    const now = new Date();

    const [camps, stock, facility, requests, donationAgg] = await Promise.all([
      BloodCamp.find({ hospital: labId }).sort({ date: -1 }).lean(),
      Blood.find({ bloodLab: labId }).lean(),
      Facility.findById(labId).select("history name email phone address operatingHours status lastLogin facilityType").lean(),
      BloodRequest.find({ labId }).select("status").lean(),
      Donor.aggregate([
        { $unwind: "$donationHistory" },
        { $match: { "donationHistory.facility": new mongoose.Types.ObjectId(labId) } },
        { $count: "total" },
      ]),
    ]);

    const availableStock = stock.filter((s) => new Date(s.expiryDate) > now);
    const expiredStock = stock.filter((s) => new Date(s.expiryDate) <= now);

    await syncCampStatusesInDB(BloodCamp, camps, now);
    const decoratedCamps = camps.map((c) => decorateCamp(c, now));
    const campStats = computeCampStats(decoratedCamps, now);

    const totalCamps = campStats.total;
    const upcomingCamps = campStats.upcoming + campStats.ongoing;
    const completedCamps = campStats.completed;
    const totalUnits = availableStock.reduce((sum, s) => sum + (s.quantity || 0), 0);
    const reservedUnits = availableStock.reduce((sum, s) => sum + (s.reservedQuantity || 0), 0);
    const expiredUnits = expiredStock.reduce((sum, s) => sum + (s.quantity || 0), 0);

    const pendingRequests = requests.filter((r) => r.status === "pending").length;
    const acceptedRequests = requests.filter((r) => r.status === "accepted" || r.status === "reserved").length;
    const fulfilledRequests = requests.filter((r) => r.status === "fulfilled").length;

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalCamps,
          upcomingCamps,
          completedCamps,
          totalDonors: donationAgg[0]?.total || 0,
          totalUnits,
          availableUnits: Math.max(totalUnits - reservedUnits, 0),
          reservedUnits,
          expiredUnits,
          pendingRequests,
          acceptedRequests,
          fulfilledRequests,
        },
        recentCamps: decoratedCamps.slice(0, 5),
        facility,
      },
    });
  } catch (error) {
    console.error("Lab Dashboard Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch blood lab dashboard data" });
  }
};

export const getBloodLabHistory = async (req, res) => {
  try {
    const lab = await Facility.findById(req.user._id).select("history lastLogin").lean();
    if (!lab) return res.status(404).json({ success: false, message: "Blood Lab not found" });

    const activity = (lab.history || []).sort((a, b) => new Date(b.date) - new Date(a.date));
    const logins = activity
      .filter((i) => i.eventType === "Login")
      .map((login) => ({
        date: login.date,
        ip: login.description || "Facility Login",
      }));

    return res.status(200).json({
      success: true,
      data: { activity, logins },
    });
  } catch (error) {
    console.error("Lab History Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch blood lab history" });
  }
};

/* ==============================================================
   BLOOD CAMP MANAGEMENT
   ============================================================== */

export const createBloodCamp = async (req, res) => {
  try {
    const labId = req.user._id;
    const { title, description, date, time, location, expectedDonors } = req.body;

    const requiredFields = [
      { field: title, name: "title" },
      { field: date, name: "date" },
      { field: time?.start, name: "start time" },
      { field: time?.end, name: "end time" },
      { field: location?.venue, name: "venue" },
      { field: location?.city, name: "city" },
      { field: location?.state, name: "state" },
    ];

    const missing = requiredFields.filter((f) => !f.field);
    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: `Missing required: ${missing.map((f) => f.name).join(", ")}`,
      });
    }

    const campDate = new Date(date);
    if (isNaN(campDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid camp date" });
    }
    if (time.start >= time.end) {
      return res.status(400).json({ success: false, message: "End time must be after start time" });
    }
    if (isCampWindowInPast(campDate, time.start, time.end)) {
      return res.status(400).json({
        success: false,
        message: "Camp date and time cannot be in the past (Asia/Kolkata time).",
      });
    }

    const camp = await BloodCamp.create({
      hospital: labId,
      title: title.trim(),
      description: description?.trim() || "",
      date: campDate,
      time,
      location,
      expectedDonors: Math.max(Number(expectedDonors) || 0, 0),
    });

    await Facility.findByIdAndUpdate(labId, {
      $push: {
        history: {
          eventType: "Blood Camp",
          description: `Organized "${camp.title}" at ${location.venue}, ${location.city}`,
          date: new Date(),
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Blood camp created successfully",
      data: { camp },
    });
  } catch (error) {
    console.error("Create Blood Camp Error:", error.message);
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map((e) => e.message).join(", ") });
    }
    return res.status(500).json({ success: false, message: "Failed to create blood camp" });
  }
};

export const getBloodLabCamps = async (req, res) => {
  try {
    const labId = req.user._id;
    const { status, search = "", page = 1, limit = 12 } = req.query;
    const now = new Date();

    const baseFilter = { hospital: labId };
    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      baseFilter.$or = [{ title: rx }, { "location.venue": rx }, { "location.city": rx }];
    }

    const allCamps = await BloodCamp.find(baseFilter)
      .populate("registeredDonors.donor", "fullName bloodGroup phone")
      .sort({ date: -1 })
      .lean();

    await syncCampStatusesInDB(BloodCamp, allCamps, now);

    const decorated = allCamps.map((c) => {
      const d = decorateCamp(c, now);
      return {
        ...d,
        registeredCount: (c.registeredDonors || []).filter((r) => r.status !== "cancelled").length,
      };
    });

    const stats = computeCampStats(decorated, now);
    const filtered = status && status !== "all" ? decorated.filter((c) => c.status === status) : decorated;

    const total = filtered.length;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50);
    const skip = (pageNum - 1) * limitNum;
    const paged = filtered.slice(skip, skip + limitNum);

    return res.status(200).json({
      success: true,
      data: {
        camps: paged,
        stats,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
          hasNext: skip + paged.length < total,
          hasPrev: pageNum > 1,
        },
      },
    });
  } catch (error) {
    console.error("Get Blood Camps Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch blood camps" });
  }
};

export const updateBloodCamp = async (req, res) => {
  try {
    const labId = req.user._id;
    const { id } = req.params;
    const { title, description, date, time, location, expectedDonors } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }

    const camp = await BloodCamp.findOne({ _id: id, hospital: labId });
    if (!camp) {
      return res.status(404).json({ success: false, message: "Camp not found or unauthorized" });
    }

    if (title) camp.title = title.trim();
    if (description !== undefined) camp.description = description.trim();
    if (date) camp.date = new Date(date);
    if (time) camp.time = time;
    if (location) camp.location = location;
    if (expectedDonors !== undefined) camp.expectedDonors = Math.max(Number(expectedDonors) || 0, 0);

    // Recalculate stored status automatically unless manually Cancelled
    if (camp.status !== "Cancelled") {
      camp.status = computeCampStatus({ ...camp.toObject(), status: "Upcoming" });
    }

    await camp.save();

    await Facility.findByIdAndUpdate(labId, {
      $push: {
        history: {
          eventType: "Blood Camp",
          description: `Updated camp: ${camp.title}`,
          date: new Date(),
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Camp updated successfully",
      data: { camp },
    });
  } catch (error) {
    console.error("Update Blood Camp Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update camp" });
  }
};

export const updateCampStatus = async (req, res) => {
  try {
    const labId = req.user._id;
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }

    const validStatuses = ["Upcoming", "Ongoing", "Completed", "Cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be: Upcoming, Ongoing, Completed, or Cancelled",
      });
    }

    const camp = await BloodCamp.findOne({ _id: id, hospital: labId });
    if (!camp) {
      return res.status(404).json({ success: false, message: "Camp not found or unauthorized" });
    }

    if (status === "Upcoming" || status === "Ongoing") {
      const liveByDate = computeCampStatus({ ...camp.toObject(), status: "Upcoming" });
      if (liveByDate === "Completed") {
        return res.status(400).json({
          success: false,
          message: "Cannot mark an expired camp as Upcoming or Ongoing. Update the camp date first.",
        });
      }
    }

    camp.status = status;
    await camp.save();

    if (status === "Cancelled" && camp.registeredDonors?.length > 0) {
      const notifs = camp.registeredDonors
        .filter((r) => r.status !== "cancelled")
        .map((r) => ({
          recipientId: r.donor,
          recipientRole: "donor",
          type: "camp_cancelled",
          title: "Camp Cancelled",
          message: `"${camp.title}" scheduled for ${new Date(camp.date).toLocaleDateString()} has been cancelled.`,
          link: "/donor/camps",
        }));
      if (notifs.length > 0) Notification.insertMany(notifs).catch(() => {});
    }

    await Facility.findByIdAndUpdate(labId, {
      $push: {
        history: {
          eventType: "Blood Camp",
          description: `Changed camp status to ${status}: ${camp.title}`,
          date: new Date(),
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: `Camp status updated to ${status}`,
      data: { camp },
    });
  } catch (error) {
    console.error("Update Camp Status Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update camp status" });
  }
};

export const deleteBloodCamp = async (req, res) => {
  try {
    const labId = req.user._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }

    const camp = await BloodCamp.findOne({ _id: id, hospital: labId });
    if (!camp) {
      return res.status(404).json({ success: false, message: "Camp not found or unauthorized" });
    }

    await camp.deleteOne();

    await Facility.findByIdAndUpdate(labId, {
      $push: {
        history: {
          eventType: "Blood Camp",
          description: `Deleted camp: ${camp.title}`,
          date: new Date(),
        },
      },
    });

    return res.status(200).json({ success: true, message: "Camp deleted successfully", data: {} });
  } catch (error) {
    console.error("Delete Camp Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to delete camp" });
  }
};

/* ==============================================================
   BLOOD STOCK MANAGEMENT
   ============================================================== */

export const addBloodStock = async (req, res) => {
  try {
    const { bloodType, bloodGroup, quantity, expiryDate: customExpiry, collectionDate } = req.body;
    const group = bloodType || bloodGroup;
    const qty = Number(quantity);
    const bloodLab = req.user._id;

    if (!group || !BLOOD_GROUPS.includes(group)) {
      return res.status(400).json({ success: false, message: "Valid blood group is required" });
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: "Quantity must be greater than 0" });
    }

    const now = collectionDate ? new Date(collectionDate) : new Date();
    const expiryDate = customExpiry ? new Date(customExpiry) : new Date(now.getTime() + 42 * 24 * 60 * 60 * 1000);
    if (isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
      return res.status(400).json({ success: false, message: "Expiry date must be in the future" });
    }

    const stock = await Blood.create({
      bloodGroup: group,
      quantity: qty,
      collectionDate: now,
      expiryDate,
      bloodLab,
    });

    await Facility.findByIdAndUpdate(bloodLab, {
      $push: {
        history: {
          eventType: "Stock Update",
          description: `Added ${qty} units of ${group}`,
          date: new Date(),
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Blood stock added successfully",
      data: stock,
    });
  } catch (error) {
    console.error("Add Blood Stock Error:", error.message);
    return res.status(500).json({ success: false, message: error.message || "Server Error" });
  }
};

export const removeBloodStock = async (req, res) => {
  try {
    const { bloodType, bloodGroup, quantity } = req.body;
    const group = bloodType || bloodGroup;
    const qty = Number(quantity);
    const bloodLab = req.user._id;

    if (!group || !BLOOD_GROUPS.includes(group)) {
      return res.status(400).json({ success: false, message: "Valid blood group is required" });
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: "Quantity must be greater than 0" });
    }

    const now = new Date();
    // FEFO (First Expired, First Out) across non-expired batches
    const batches = await Blood.find({
      bloodLab,
      bloodGroup: group,
      expiryDate: { $gt: now },
      quantity: { $gt: 0 },
    }).sort({ expiryDate: 1 });

    const totalAvailable = batches.reduce(
      (sum, b) => sum + Math.max(b.quantity - (b.reservedQuantity || 0), 0),
      0
    );

    if (totalAvailable < qty) {
      return res.status(400).json({
        success: false,
        message: `Insufficient non-expired available stock. Available: ${totalAvailable} units`,
      });
    }

    let remaining = qty;
    for (const batch of batches) {
      if (remaining <= 0) break;
      const avail = Math.max(batch.quantity - (batch.reservedQuantity || 0), 0);
      if (avail <= 0) continue;
      const deduct = Math.min(avail, remaining);
      batch.quantity -= deduct;
      remaining -= deduct;
      if (batch.quantity <= 0 && (batch.reservedQuantity || 0) <= 0) {
        await Blood.findByIdAndDelete(batch._id);
      } else {
        await batch.save();
      }
    }

    await Facility.findByIdAndUpdate(bloodLab, {
      $push: {
        history: {
          eventType: "Stock Update",
          description: `Removed ${qty} units of ${group}`,
          date: new Date(),
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: `Removed ${qty} units of ${group} successfully`,
      data: { bloodType: group, remainingQuantity: totalAvailable - qty },
    });
  } catch (error) {
    console.error("Remove Blood Stock Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to remove blood stock" });
  }
};

export const getBloodStock = async (req, res) => {
  try {
    const labId = req.user._id;
    const now = new Date();
    const stock = await Blood.find({ bloodLab: labId }).sort({ bloodGroup: 1, expiryDate: 1 }).lean();

    const enriched = stock.map((s) => ({
      ...s,
      isExpired: new Date(s.expiryDate) <= now,
      availableQuantity: Math.max((s.quantity || 0) - (s.reservedQuantity || 0), 0),
    }));

    return res.status(200).json({ success: true, data: enriched });
  } catch (error) {
    console.error("Get Blood Stock Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch stock" });
  }
};

/* ==============================================================
   BLOOD REQUEST MANAGEMENT FOR BLOOD LABS
   ============================================================== */

export const getLabBloodRequests = async (req, res) => {
  try {
    const labId = req.user._id;
    const requests = await BloodRequest.find({ labId })
      .populate("hospitalId", "name email phone address")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, data: { requests } });
  } catch (err) {
    console.error("Get Lab Requests Error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch blood requests" });
  }
};

export const updateBloodRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, rejectionReason = "" } = req.body;
    const labId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid request ID" });
    }
    if (!["accept", "reject", "fulfill"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid action. Must be 'accept', 'reject', or 'fulfill'",
      });
    }

    const request = await BloodRequest.findOne({ _id: id, labId }).populate("hospitalId", "name");
    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    // Valid status transitions enforced server-side
    if (action === "reject") {
      if (request.status !== "pending") {
        return res.status(400).json({
          success: false,
          message: `Cannot reject a request that is already ${request.status}.`,
        });
      }
      request.status = "rejected";
      request.rejectionReason = rejectionReason.trim() || "Rejected by blood lab";
      request.processedAt = new Date();
      await request.save();

      await Facility.findByIdAndUpdate(labId, {
        $push: {
          history: {
            eventType: "Stock Update",
            description: `Rejected request for ${request.units} units of ${request.bloodType} from ${request.hospitalId?.name || "Hospital"}`,
            date: new Date(),
          },
        },
      });

      Notification.create({
        recipientId: request.hospitalId._id,
        recipientRole: "hospital",
        type: "blood_request_rejected",
        title: "Blood Request Rejected",
        message: `Your request for ${request.units} unit(s) of ${request.bloodType} was rejected. Reason: ${request.rejectionReason}`,
        link: "/hospital/request-history",
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        message: "Request rejected successfully",
        data: { request },
      });
    }

    // For 'accept' or 'fulfill': verify stock & transfer atomically (FEFO, non-expired only)
    if (action === "accept" && request.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot accept a request that is already ${request.status}.`,
      });
    }
    if (action === "fulfill" && !["pending", "accepted", "reserved"].includes(request.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot fulfill a request that is already ${request.status}.`,
      });
    }

    // If pending -> accept & transfer (single-step fulfillment supported for existing UI)
    // If accepted/reserved -> fulfill
    const now = new Date();
    if (request.status === "pending" || request.status === "reserved" || (action === "fulfill" && request.status === "accepted")) {
      const batches = await Blood.find({
        bloodLab: labId,
        bloodGroup: request.bloodType,
        expiryDate: { $gt: now },
        quantity: { $gt: 0 },
      }).sort({ expiryDate: 1 });

      const available = batches.reduce((sum, b) => sum + b.quantity, 0);
      if (available < request.units) {
        return res.status(400).json({
          success: false,
          message: `Insufficient non-expired stock. Available: ${available} units, Requested: ${request.units} units`,
        });
      }

      // Deduct from lab batches (FEFO)
      let remaining = request.units;
      let transferredExpiry = batches[0].expiryDate;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const deduct = Math.min(batch.quantity, remaining);
        batch.quantity -= deduct;
        if (batch.reservedQuantity > 0) {
          batch.reservedQuantity = Math.max(batch.reservedQuantity - deduct, 0);
        }
        remaining -= deduct;
        transferredExpiry = batch.expiryDate;
        if (batch.quantity <= 0) {
          await Blood.findByIdAndDelete(batch._id);
        } else {
          await batch.save();
        }
      }

      // Add to hospital stock
      await Blood.create({
        bloodGroup: request.bloodType,
        quantity: request.units,
        collectionDate: now,
        expiryDate: transferredExpiry,
        hospital: request.hospitalId._id,
      });

      const newStatus = action === "fulfill" ? "fulfilled" : "accepted";
      request.status = newStatus;
      request.processedAt = now;
      if (newStatus === "fulfilled") request.fulfilledAt = now;
      await request.save();

      await Promise.all([
        Facility.findByIdAndUpdate(labId, {
          $push: {
            history: {
              eventType: "Stock Update",
              description: `Transferred ${request.units} units of ${request.bloodType} to ${request.hospitalId?.name || "Hospital"}`,
              date: now,
            },
          },
        }),
        Facility.findByIdAndUpdate(request.hospitalId._id, {
          $push: {
            history: {
              eventType: "Stock Update",
              description: `Received ${request.units} units of ${request.bloodType} from blood lab`,
              date: now,
            },
          },
        }),
      ]);

      Notification.create({
        recipientId: request.hospitalId._id,
        recipientRole: "hospital",
        type: newStatus === "fulfilled" ? "blood_request_fulfilled" : "blood_request_accepted",
        title: `Blood Request ${newStatus === "fulfilled" ? "Fulfilled" : "Accepted"}`,
        message: `${request.units} unit(s) of ${request.bloodType} have been transferred to your hospital inventory.`,
        link: "/hospital/inventory",
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        message: `Request ${newStatus} and stock transferred successfully`,
        data: { request },
      });
    }

    return res.status(400).json({ success: false, message: "Invalid request status transition." });
  } catch (err) {
    console.error("Update Request Status Error:", err.message);
    return res.status(500).json({ success: false, message: err.message || "Failed to process request" });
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
