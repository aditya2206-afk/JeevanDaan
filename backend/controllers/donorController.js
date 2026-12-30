import mongoose from "mongoose";
import Donor from "../models/donorModel.js";
import Facility from "../models/facilityModel.js";
import BloodCamp from "../models/bloodCampModel.js";
import Blood from "../models/bloodModel.js";
import Notification from "../models/notificationModel.js";
import { computeDonorEligibility } from "./adminController.js";
import {
  computeCampStatus,
  decorateCamp,
  computeCampStats,
  syncCampStatusesInDB,
  getCampRegistrationEligibility,
} from "../utils/campStatus.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

/* 👤 Get Donor Profile */
export const getDonorProfile = async (req, res) => {
  try {
    const donorId = req.donor._id;

    const donor = await Donor.findById(donorId)
      .populate({
        path: "donationHistory.facility",
        select: "name address.city address.state",
      })
      .populate({
        path: "donationHistory.campId",
        select: "title date status",
      })
      .select("-password -__v");

    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    const elig = computeDonorEligibility(donor);
    const confirmedDonations = (donor.donationHistory || []).filter((don) => don.verified === true);
    const totalDonations = confirmedDonations.length;

    const donorProfile = {
      _id: donor._id,
      fullName: donor.fullName,
      email: donor.email,
      phone: donor.phone,
      bloodGroup: donor.bloodGroup,
      age: donor.age,
      gender: donor.gender,
      weight: donor.weight,
      address: donor.address,
      isActive: donor.isActive !== false,
      isAvailable: donor.isAvailable !== false,
      totalDonations,
      lastDonationDate: elig.lastDonationDate || null,
      nextEligibleDate: elig.nextEligibleDate,
      nextEligibleDateFormatted: elig.nextEligibleDateFormatted,
      remainingCooldownDays: elig.remainingCooldownDays,
      cooldownPassed: elig.cooldownPassed,
      cooldownMessage: elig.cooldownMessage,
      eligibilityMessage: elig.eligibilityMessage,
      isEligible: elig.isEligible,
      eligibleToDonate: elig.isEligible,
      manualEligible: elig.manualEligible,
      donationHistory: confirmedDonations.map((don) => ({
        _id: don._id,
        id: don._id,
        donationDate: don.donationDate,
        facility: don.facility?.name || "Authorized Facility",
        campId: don.campId?._id || null,
        campTitle: don.campId?.title || null,
        city: don.facility?.address?.city,
        state: don.facility?.address?.state,
        bloodGroup: don.bloodGroup || donor.bloodGroup,
        quantity: don.quantity || 1,
        remarks: don.remarks,
        verified: true,
      })),
      createdAt: donor.createdAt,
      updatedAt: donor.updatedAt,
    };

    return res.status(200).json({
      success: true,
      data: { donor: donorProfile },
    });
  } catch (error) {
    console.error("❌ Error fetching donor profile:", error.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching donor profile",
    });
  }
};

/* 📝 Update Donor Profile */
export const updateDonorProfile = async (req, res) => {
  try {
    const donorId = req.donor._id;
    const { fullName, phone, address, age, gender, weight, isAvailable, password, currentPassword } = req.body;

    const donor = await Donor.findById(donorId).select("+password");
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    if (fullName !== undefined) donor.fullName = fullName.trim();
    if (phone !== undefined) donor.phone = phone.toString().trim();

    if (address && typeof address === "object") {
      donor.address = {
        street: address.street?.trim() || donor.address.street,
        city: address.city?.trim() || donor.address.city,
        state: address.state?.trim() || donor.address.state,
        pincode: address.pincode?.toString().trim() || donor.address.pincode,
      };
    }

    if (age !== undefined && age !== "") donor.age = Number(age);
    if (gender !== undefined && gender !== "") {
      // Normalize capitalization safely
      const normalized = gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
      if (["Male", "Female", "Other"].includes(normalized)) {
        donor.gender = normalized;
      } else {
        return res.status(400).json({ success: false, message: "Gender must be Male, Female, or Other" });
      }
    }
    if (weight !== undefined && weight !== "") donor.weight = Number(weight);
    if (typeof isAvailable === "boolean") donor.isAvailable = isAvailable;

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 6 characters",
        });
      }
      if (currentPassword) {
        const isCurrentValid = await donor.comparePassword(currentPassword);
        if (!isCurrentValid) {
          return res.status(400).json({
            success: false,
            message: "Current password is incorrect",
          });
        }
      }
      // Pre-save hook hashes password once automatically!
      donor.password = password;
    }

    const updatedDonor = await donor.save();
    const elig = computeDonorEligibility(updatedDonor);

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        donor: {
          _id: updatedDonor._id,
          fullName: updatedDonor.fullName,
          email: updatedDonor.email,
          phone: updatedDonor.phone,
          bloodGroup: updatedDonor.bloodGroup,
          address: updatedDonor.address,
          age: updatedDonor.age,
          gender: updatedDonor.gender,
          weight: updatedDonor.weight,
          isActive: updatedDonor.isActive !== false,
          isAvailable: updatedDonor.isAvailable !== false,
          lastDonationDate: updatedDonor.lastDonationDate || null,
          nextEligibleDate: elig.nextEligibleDate,
          isEligible: elig.isEligible,
          eligibleToDonate: elig.isEligible,
        },
      },
    });
  } catch (error) {
    console.error("❌ Error updating donor profile:", error.message);
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Phone number is already registered with another account.",
      });
    }
    if (error.name === "ValidationError") {
      const errors = {};
      for (const [k, v] of Object.entries(error.errors)) {
        errors[k] = v.message;
      }
      return res.status(400).json({
        success: false,
        message: "Validation failed. Please check your input.",
        errors,
      });
    }
    return res.status(500).json({
      success: false,
      message: "Error updating profile",
    });
  }
};

/* 🏥 Get Blood Camps for Donors (with live Asia/Kolkata status & registration eligibility) */
export const getDonorCamps = async (req, res) => {
  try {
    const donorId = req.donor._id.toString();
    const { status, search, registeredOnly, page = 1, limit = 12 } = req.query;
    const now = new Date();

    const baseFilter = {};
    if (search?.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      baseFilter.$or = [{ title: rx }, { "location.venue": rx }, { "location.city": rx }];
    }
    if (registeredOnly === "true") {
      baseFilter.registeredDonors = {
        $elemMatch: { donor: req.donor._id, status: { $ne: "cancelled" } },
      };
    }

    const allRawCamps = await BloodCamp.find(baseFilter)
      .populate("hospital", "name email phone address facilityType")
      .sort({ date: 1 })
      .lean();

    // Non-destructively keep stored MongoDB statuses in sync with actual IST time
    await syncCampStatusesInDB(BloodCamp, allRawCamps, now);

    // Compute live status & donor cooldown eligibility for ALL matching camps
    const donorEligibility = computeDonorEligibility(req.donor, now);
    const allDecorated = allRawCamps.map((camp) => {
      const regs = camp.registeredDonors || [];
      const myReg = regs.find((r) => r.donor?.toString() === donorId && r.status !== "cancelled");
      const decorated = decorateCamp(camp, now, { isRegistered: Boolean(myReg) });
      const blockedByDonor = !donorEligibility.isEligible && !myReg && decorated.canRegister;
      return {
        ...decorated,
        canRegister: decorated.canRegister && donorEligibility.isEligible,
        registrationMessage: blockedByDonor
          ? donorEligibility.eligibilityMessage
          : decorated.registrationMessage,
        registrationStatus: myReg?.status || null,
        registeredDonors: undefined, // Never expose other donors' IDs
      };
    });

    // Global stats across all camps (unfiltered by selected status pill)
    const allForStats = await BloodCamp.find({}).select("date time status").lean();
    const stats = computeCampStats(allForStats, now);

    // Sort: Upcoming first (soonest first), then Ongoing, then Completed (most recent first), then Cancelled
    const rank = { Upcoming: 0, Ongoing: 1, Completed: 2, Cancelled: 3 };
    allDecorated.sort((a, b) => {
      const ra = rank[a.status] ?? 4;
      const rb = rank[b.status] ?? 4;
      if (ra !== rb) return ra - rb;
      const ta = new Date(a.startDateTime || a.date).getTime();
      const tb = new Date(b.startDateTime || b.date).getTime();
      return a.status === "Completed" || a.status === "Cancelled" ? tb - ta : ta - tb;
    });

    const isRegisteredOnlyView = registeredOnly === "true";

    // In the donor's available camps view, only display Upcoming and Ongoing camps available for registration
    // (Completed, Cancelled, and full camps without an existing registration are hidden automatically).
    const visibilityFiltered = isRegisteredOnlyView
      ? allDecorated
      : allDecorated.filter(
          (c) =>
            (c.status === "Upcoming" || c.status === "Ongoing") &&
            (!c.isFull || c.isRegistered)
        );

    const filtered =
      status && status !== "all" && status !== ""
        ? visibilityFiltered.filter((c) => c.status === status)
        : visibilityFiltered;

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
        donorEligibility: {
          isEligible: donorEligibility.isEligible,
          cooldownPassed: donorEligibility.cooldownPassed,
          manualEligible: donorEligibility.manualEligible,
          lastDonationDate: donorEligibility.lastDonationDate,
          nextEligibleDate: donorEligibility.nextEligibleDate,
          nextEligibleDateFormatted: donorEligibility.nextEligibleDateFormatted,
          remainingCooldownDays: donorEligibility.remainingCooldownDays,
          cooldownMessage: donorEligibility.cooldownMessage,
          eligibilityMessage: donorEligibility.eligibilityMessage,
        },
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
        },
      },
    });
  } catch (error) {
    console.error("Get Donor Camps Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch blood camps" });
  }
};

/* ✅ Register Donor for a Blood Camp (enforces live Asia/Kolkata eligibility) */
export const registerForCamp = async (req, res) => {
  try {
    const donorId = req.donor._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }

    const camp = await BloodCamp.findById(id);
    if (!camp) {
      return res.status(404).json({ success: false, message: "Camp not found" });
    }

    const now = new Date();
    const existing = camp.registeredDonors.find((r) => r.donor.toString() === donorId.toString());
    const alreadyRegistered = Boolean(existing && existing.status !== "cancelled");
    const eligibility = getCampRegistrationEligibility(camp, now, {
      isRegistered: alreadyRegistered,
    });
    const effectiveStatus = eligibility.status;

    // Sync stored status if time moved it forward (never overrides Cancelled)
    if (camp.status !== "Cancelled" && camp.status !== effectiveStatus) {
      camp.status = effectiveStatus;
      await camp.save();
    }

    if (effectiveStatus === "Cancelled" || effectiveStatus === "Completed") {
      return res.status(400).json({
        success: false,
        message: eligibility.registrationMessage,
        data: { status: effectiveStatus, canRegister: false },
      });
    }

    if (alreadyRegistered) {
      return res.status(409).json({
        success: false,
        message: "You are already registered for this camp.",
        data: { status: effectiveStatus, isRegistered: true, canRegister: false },
      });
    }

    const donorEligibility = computeDonorEligibility(req.donor, now);
    if (!donorEligibility.cooldownPassed) {
      return res.status(400).json({
        success: false,
        message: donorEligibility.cooldownMessage,
        data: {
          status: effectiveStatus,
          canRegister: false,
          cooldownActive: true,
          nextEligibleDate: donorEligibility.nextEligibleDate,
          nextEligibleDateFormatted: donorEligibility.nextEligibleDateFormatted,
          remainingCooldownDays: donorEligibility.remainingCooldownDays,
        },
      });
    }

    if (!donorEligibility.manualEligible) {
      return res.status(400).json({
        success: false,
        message: donorEligibility.eligibilityMessage,
        data: { status: effectiveStatus, canRegister: false },
      });
    }

    if (eligibility.isFull) {
      return res.status(400).json({
        success: false,
        message: eligibility.registrationMessage,
        data: {
          status: effectiveStatus,
          isFull: true,
          registeredCount: eligibility.registeredCount,
          capacity: eligibility.capacity,
          canRegister: false,
        },
      });
    }

    if (!eligibility.canRegister) {
      return res.status(400).json({
        success: false,
        message: eligibility.registrationMessage || "Registration is closed for this camp.",
        data: { status: effectiveStatus, canRegister: false },
      });
    }

    if (existing && existing.status === "cancelled") {
      existing.status = "registered";
      existing.registeredAt = now;
    } else {
      camp.registeredDonors.push({ donor: donorId, registeredAt: now, status: "registered" });
    }

    await camp.save();

    Notification.create({
      recipientId: donorId,
      recipientRole: "donor",
      type: "camp_registered",
      title: "Camp Registration Confirmed",
      message: `You are registered for "${camp.title}" on ${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" }).format(new Date(camp.date))}.`,
      link: "/donor/camps",
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Successfully registered for the blood donation camp!",
      data: {
        campId: camp._id,
        status: effectiveStatus,
        registeredCount: camp.registeredDonors.filter((r) => r.status !== "cancelled").length,
        capacity: eligibility.capacity,
        isRegistered: true,
        canRegister: false,
      },
    });
  } catch (error) {
    console.error("Register Camp Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to register for camp" });
  }
};

/* ❌ Cancel Donor Camp Registration */
export const cancelCampRegistration = async (req, res) => {
  try {
    const donorId = req.donor._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }

    const camp = await BloodCamp.findById(id);
    if (!camp) {
      return res.status(404).json({ success: false, message: "Camp not found" });
    }

    const effectiveStatus = computeCampStatus(camp);
    if (effectiveStatus === "Completed" || effectiveStatus === "Ongoing") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel registration for a ${effectiveStatus.toLowerCase()} camp.`,
      });
    }

    const reg = camp.registeredDonors.find(
      (r) => r.donor.toString() === donorId.toString() && r.status !== "cancelled"
    );
    if (!reg) {
      return res.status(404).json({ success: false, message: "Registration not found for this camp" });
    }

    reg.status = "cancelled";
    await camp.save();

    return res.status(200).json({
      success: true,
      message: "Camp registration cancelled.",
      data: { campId: camp._id },
    });
  } catch (error) {
    console.error("Cancel Camp Registration Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to cancel registration" });
  }
};

/* 📊 Get Donor Stats */
export const getDonorStats = async (req, res) => {
  try {
    const donor = await Donor.findById(req.donor._id).select("donationHistory lastDonationDate eligibleToDonate age weight").lean();
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor profile not found." });
    }

    const history = (donor.donationHistory || []).filter((d) => d.verified === true);
    const totalDonations = history.length;
    const totalUnits = history.reduce((sum, d) => sum + (d.quantity || 1), 0);
    const elig = computeDonorEligibility(donor);

    let eligibilityStatus = "Eligible";
    if (!elig.manualEligible) {
      eligibilityStatus = "Ineligible (Manual hold)";
    } else if (donor.age < 18 || donor.age > 65) {
      eligibilityStatus = "Ineligible (Age constraint: 18–65 years)";
    } else if (donor.weight && donor.weight < 45) {
      eligibilityStatus = "Ineligible (Weight constraint: min 45 kg)";
    } else if (!elig.cooldownPassed) {
      eligibilityStatus = `Cooldown (${elig.remainingCooldownDays} days remaining)`;
    }

    return res.status(200).json({
      success: true,
      data: {
        totalDonations,
        totalUnits,
        lastDonationDate: elig.lastDonationDate || null,
        nextEligibleDonationDate: elig.nextEligibleDate,
        nextEligibleDate: elig.nextEligibleDate,
        nextEligibleDateFormatted: elig.nextEligibleDateFormatted,
        remainingCooldownDays: elig.remainingCooldownDays,
        cooldownPassed: elig.cooldownPassed,
        cooldownMessage: elig.cooldownMessage,
        isEligible: elig.isEligible,
        eligibilityStatus,
      },
    });
  } catch (error) {
    console.error("Get Donor Stats Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch donor statistics." });
  }
};

/* 📜 Get Paginated Donation History */
export const getDonorHistory = async (req, res) => {
  try {
    const donorId = req.donor._id;
    const { page = 1, limit = 10, search = "", status = "" } = req.query;

    const donor = await Donor.findById(donorId)
      .populate("donationHistory.facility", "name address.city address.state")
      .populate("donationHistory.campId", "title date status")
      .select("donationHistory bloodGroup")
      .lean();

    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    // Only genuine, Blood-Lab-confirmed donation records appear in Donation History
    const confirmedHistory = (donor.donationHistory || []).filter((d) => d.verified === true);

    let items = confirmedHistory.map((d) => ({
      _id: d._id,
      id: d._id,
      donationDate: d.donationDate,
      bloodGroup: d.bloodGroup || donor.bloodGroup,
      quantity: d.quantity || 1,
      remarks: d.remarks || "",
      verified: true,
      facility: d.facility?.name || "Authorized Facility",
      campId: d.campId?._id || null,
      campTitle: d.campId?.title || null,
      city: d.facility?.address?.city || "",
      state: d.facility?.address?.state || "",
    }));

    items.sort((a, b) => new Date(b.donationDate) - new Date(a.donationDate));

    const totalAllUnits = items.reduce((sum, d) => sum + d.quantity, 0);
    const uniqueFacilities = new Set(items.map((d) => d.facility).filter((f) => f && f !== "Authorized Facility")).size;

    if (search.trim()) {
      const s = search.trim().toLowerCase();
      items = items.filter(
        (d) =>
          d.facility.toLowerCase().includes(s) ||
          (d.campTitle && d.campTitle.toLowerCase().includes(s)) ||
          d.bloodGroup.toLowerCase().includes(s) ||
          d.remarks.toLowerCase().includes(s)
      );
    }
    if (status === "verified") items = items.filter((d) => d.verified);
    if (status === "unverified") items = items.filter((d) => !d.verified);

    const total = items.length;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNum - 1) * limitNum;
    const paged = items.slice(skip, skip + limitNum);

    return res.status(200).json({
      success: true,
      data: {
        history: paged,
        pagination: {
          total,
          currentPage: pageNum,
          totalPages: Math.max(Math.ceil(total / limitNum), 1),
        },
        stats: {
          totalDonations: confirmedHistory.length,
          totalUnits: totalAllUnits,
          uniqueFacilities,
        },
      },
    });
  } catch (error) {
    console.error("Get Donor History Error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch donation history." });
  }
};

/* 🔍 Search Donors (Blood Lab) */
export const searchDonor = async (req, res) => {
  try {
    const { term } = req.query;
    if (!term?.trim()) {
      return res.status(400).json({ success: false, message: "Search term required" });
    }

    const rx = { $regex: term.trim(), $options: "i" };
    const donors = await Donor.find({
      isActive: { $ne: false },
      $or: [{ fullName: rx }, { email: rx }, { phone: rx }],
    })
      .select("fullName email phone bloodGroup lastDonationDate eligibleToDonate donationHistory")
      .limit(20)
      .sort({ lastDonationDate: -1 })
      .lean();

    const enriched = donors.map((d) => {
      const elig = computeDonorEligibility(d);
      return {
        ...d,
        isEligible: elig.isEligible,
        nextEligibleDate: elig.nextEligibleDate,
        remainingCooldownDays: elig.remainingCooldownDays,
      };
    });

    return res.status(200).json({ success: true, data: { donors: enriched } });
  } catch (err) {
    console.error("Search donor error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to search donors" });
  }
};

/* 💉 Mark Donation (Blood Lab) */
export const markDonation = async (req, res) => {
  try {
    const donorId = req.params.id;
    const labId = req.user._id;
    const { quantity = 1, remarks = "", bloodGroup, campId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(donorId)) {
      return res.status(400).json({ success: false, message: "Invalid donor ID" });
    }
    if (campId && !mongoose.Types.ObjectId.isValid(campId)) {
      return res.status(400).json({ success: false, message: "Invalid camp ID" });
    }

    const units = Number(quantity);
    if (!Number.isFinite(units) || units < 1 || units > 5) {
      return res.status(400).json({ success: false, message: "Quantity must be between 1 and 5 units." });
    }

    const donor = await Donor.findById(donorId);
    if (!donor) {
      return res.status(404).json({ success: false, message: "Donor not found" });
    }

    const elig = computeDonorEligibility(donor);
    if (!elig.cooldownPassed) {
      return res.status(400).json({
        success: false,
        message: `Donor is in the 90-day cooldown period (${elig.remainingCooldownDays} days remaining).`,
      });
    }
    if (!elig.manualEligible) {
      return res.status(400).json({
        success: false,
        message: "Donor is currently marked ineligible to donate.",
      });
    }

    const bloodType = bloodGroup || donor.bloodGroup;
    if (!BLOOD_GROUPS.includes(bloodType)) {
      return res.status(400).json({ success: false, message: "Invalid blood group." });
    }

    const now = new Date();
    donor.lastDonationDate = now;
    donor.donationHistory.push({
      donationDate: now,
      facility: labId,
      ...(campId ? { campId } : {}),
      bloodGroup: bloodType,
      quantity: units,
      remarks: remarks.trim(),
      verified: true,
    });
    await donor.save();

    // Update facility history
    await Facility.findByIdAndUpdate(labId, {
      $push: {
        history: {
          eventType: "Donation",
          description: `Recorded donation from ${donor.fullName} - ${units} unit(s) of ${bloodType}`,
          date: now,
        },
      },
    });

    // Add a fresh stock batch with 42-day expiry (never overwrites existing batch's expiry)
    const expiryDate = new Date(now);
    expiryDate.setDate(expiryDate.getDate() + 42);
    await Blood.create({
      bloodGroup: bloodType,
      quantity: units,
      collectionDate: now,
      expiryDate,
      bloodLab: labId,
    });

    Notification.create({
      recipientId: donor._id,
      recipientRole: "donor",
      type: "donation_recorded",
      title: "Donation Recorded — Thank You!",
      message: `Your donation of ${units} unit(s) of ${bloodType} has been verified. You will be eligible again in 90 days.`,
      link: "/donor/history",
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: "Donation recorded and blood inventory updated successfully",
      data: {
        donor: {
          _id: donor._id,
          fullName: donor.fullName,
          bloodGroup: donor.bloodGroup,
          lastDonationDate: donor.lastDonationDate,
        },
      },
    });
  } catch (err) {
    console.error("Mark donation error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to record donation" });
  }
};

/* 🕒 Get Recent Donations (Blood Lab) */
export const getRecentDonations = async (req, res) => {
  try {
    const labId = new mongoose.Types.ObjectId(req.user._id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const pipeline = [
      { $unwind: "$donationHistory" },
      { $match: { "donationHistory.facility": labId } },
      {
        $project: {
          _id: "$donationHistory._id",
          donorName: "$fullName",
          bloodGroup: "$donationHistory.bloodGroup",
          quantity: "$donationHistory.quantity",
          date: "$donationHistory.donationDate",
          remarks: "$donationHistory.remarks",
        },
      },
      { $sort: { date: -1 } },
    ];

    const allLabDonations = await Donor.aggregate(pipeline);
    const todayCount = allLabDonations.filter((d) => d.date >= today && d.date < tomorrow).length;
    const weekCount = allLabDonations.filter((d) => d.date >= weekStart).length;

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          today: todayCount,
          thisWeek: weekCount,
          total: allLabDonations.length,
        },
        donations: allLabDonations.slice(0, 10),
      },
    });
  } catch (err) {
    console.error("Get recent donations error:", err.message);
    return res.status(500).json({ success: false, message: "Failed to fetch recent donations" });
  }
};
