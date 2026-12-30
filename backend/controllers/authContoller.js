import bcrypt from "bcryptjs";
import Donor from "../models/donorModel.js";
import Facility from "../models/facilityModel.js";
import Admin from "../models/adminModel.js";
import jwt from "jsonwebtoken";
import Notification from "../models/notificationModel.js";

/**
 * REGISTER (Unified) — strictly whitelists allowed fields to prevent mass assignment
 */
export const register = async (req, res) => {
  try {
    const { role } = req.body; // donor | hospital | blood-lab

    if (!role) {
      return res.status(400).json({
        success: false,
        message: "Role is required",
        data: {},
      });
    }

    let user;
    const email = req.body.email?.toString().trim().toLowerCase();

    if (role === "donor") {
      // Check across collections to prevent ambiguous logins
      const [existingFacility, existingAdmin] = await Promise.all([
        email ? Facility.findOne({ email }).select("_id") : null,
        email ? Admin.findOne({ email }).select("_id") : null,
      ]);
      if (existingFacility || existingAdmin) {
        return res.status(409).json({
          success: false,
          message: "Email already registered. Please use a different email or log in.",
          field: "email",
          data: {},
        });
      }

      const donorPayload = {
        fullName: req.body.fullName,
        email,
        password: req.body.password,
        phone: req.body.phone,
        address: req.body.address,
        bloodGroup: req.body.bloodGroup,
        age: req.body.age,
        gender: req.body.gender,
        weight: req.body.weight,
        role: "donor",
        eligibleToDonate: true,
        isAvailable: true,
        isActive: true,
      };
      user = await Donor.create(donorPayload);
    } else if (role === "hospital" || role === "blood-lab") {
      const [existingDonor, existingAdmin] = await Promise.all([
        email ? Donor.findOne({ email }).select("_id") : null,
        email ? Admin.findOne({ email }).select("_id") : null,
      ]);
      if (existingDonor || existingAdmin) {
        return res.status(409).json({
          success: false,
          message: "Email already registered. Please use a different email or log in.",
          field: "email",
          data: {},
        });
      }

      const facilityPayload = {
        name: req.body.name,
        email,
        password: req.body.password,
        phone: req.body.phone,
        emergencyContact: req.body.emergencyContact,
        address: req.body.address,
        registrationNumber: req.body.registrationNumber,
        facilityType: role,
        role,
        facilityCategory: req.body.facilityCategory || "Private",
        documents: req.body.documents,
        operatingHours: req.body.operatingHours,
        is24x7: Boolean(req.body.is24x7),
        emergencyServices: Boolean(req.body.emergencyServices),
        status: "pending", // Always pending until admin approves
        isActive: true,
      };
      user = await Facility.create(facilityPayload);

      // Notify admins of pending verification (non-blocking)
      Admin.find({ isActive: { $ne: false } })
        .select("_id")
        .then((admins) => {
          if (admins.length > 0) {
            return Notification.insertMany(
              admins.map((a) => ({
                recipientId: a._id,
                recipientRole: "admin",
                type: "system",
                title: "New Facility Pending Approval",
                message: `${user.name} (${user.facilityType}) registered and awaits verification.`,
                link: "/admin/verification",
              }))
            );
          }
        })
        .catch(() => {});
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Allowed roles: donor, hospital, blood-lab.",
        data: {},
      });
    }

    const redirect = role === "donor" ? "/donor" : "/";

    return res.status(201).json({
      success: true,
      message:
        role === "donor"
          ? "Donor registered successfully! You can now log in."
          : "Facility registered successfully! Please wait for admin approval.",
      data: {
        user: {
          id: user._id,
          email: user.email,
          role: user.role,
          name: user.name || user.fullName,
          status: user.status,
        },
        redirect,
      },
    });
  } catch (error) {
    console.error("❌ Registration Error:", error.message);

    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || "field";
      let message = "An account with this information already exists.";
      if (field === "email") message = "Email already registered. Please use a different email or log in.";
      if (field === "phone") message = "Phone number already registered. Please use a different phone number.";
      if (field === "registrationNumber") message = "Registration number already registered.";
      return res.status(409).json({
        success: false,
        message,
        data: {},
        field,
      });
    }

    if (error.name === "ValidationError") {
      const fieldErrors = {};
      for (const [field, err] of Object.entries(error.errors)) {
        fieldErrors[field] = err.message;
      }
      return res.status(400).json({
        success: false,
        message: "Validation failed. Please check the highlighted fields.",
        data: {},
        errors: fieldErrors,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed due to a server error. Please try again later.",
      data: {},
    });
  }
};

/**
 * LOGIN (Unified)
 */
export const login = async (req, res) => {
  try {
    const email = req.body.email?.toString().trim().toLowerCase();
    const password = req.body.password?.toString();

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
        data: {},
      });
    }

    const user =
      (await Donor.findOne({ email }).select("+password")) ||
      (await Admin.findOne({ email }).select("+password")) ||
      (await Facility.findOne({ email }).select("+password"));

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
        data: {},
      });
    }

    const isMatch = await bcrypt.compare(password.trim(), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
        data: {},
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact support for assistance.",
        data: {},
      });
    }

    if (user instanceof Facility) {
      if (user.status === "pending") {
        return res.status(403).json({
          success: false,
          message: "Your account is awaiting admin approval. Please wait before logging in.",
          data: {},
        });
      }
      if (user.status === "rejected") {
        return res.status(403).json({
          success: false,
          message: user.rejectionReason
            ? `Your registration has been rejected by admin. Reason: ${user.rejectionReason}`
            : "Your registration has been rejected by admin. Contact support for details.",
          data: {},
        });
      }
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    user.lastLogin = new Date();
    if (user instanceof Facility) {
      user.history.push({
        eventType: "Login",
        description: "Facility logged in successfully",
        date: new Date(),
      });
      if (user.history.length > 50) user.history = user.history.slice(-50);
    }
    await user.save();

    let redirect = "/";
    if (user.role === "donor") redirect = "/donor";
    else if (user.role === "hospital") redirect = "/hospital";
    else if (user.role === "blood-lab") redirect = "/lab";
    else if (user.role === "admin" || user.role === "superadmin") redirect = "/admin";

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: {
          id: user._id,
          email: user.email,
          name: user.name || user.fullName,
          role: user.role,
          status: user.status,
        },
        redirect,
      },
    });
  } catch (error) {
    console.error("🚨 Login Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Login failed due to a server error.",
      data: {},
    });
  }
};

/**
 * PROFILE FETCH
 */
export const getProfile = async (req, res) => {
  try {
    let user;
    if (req.user.role === "donor") {
      user = await Donor.findById(req.user.id).select("-password");
    } else if (req.user.role === "admin" || req.user.role === "superadmin") {
      user = await Admin.findById(req.user.id).select("-password");
    } else {
      user = await Facility.findById(req.user.id).select("-password");
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: {},
      });
    }

    const userObj = user.toObject ? user.toObject({ virtuals: true }) : user;
    userObj.name = userObj.name || userObj.fullName;

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: { user: userObj },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error fetching profile",
      data: {},
    });
  }
};
