// middlewares/authMiddleware.js
import jwt from "jsonwebtoken";
import Donor from "../models/donorModel.js";
import Admin from "../models/adminModel.js";
import Facility from "../models/facilityModel.js";

export const protect = async (req, res, next) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      let user = null;
      if (decoded.role === "donor") {
        user = await Donor.findById(decoded.id).select("-password");
      } else if (decoded.role === "admin" || decoded.role === "superadmin") {
        user = await Admin.findById(decoded.id).select("-password");
      } else if (decoded.role === "hospital" || decoded.role === "blood-lab") {
        user = await Facility.findById(decoded.id).select("-password");
      }

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User not found or unauthorized",
        });
      }

      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message: "Your account has been deactivated. Please contact administration.",
        });
      }

      if (
        (user.role === "hospital" || user.role === "blood-lab") &&
        user.status !== "approved"
      ) {
        return res.status(403).json({
          success: false,
          message:
            user.status === "pending"
              ? "Your account is awaiting admin approval."
              : "Your registration has been rejected.",
        });
      }

      req.user = {
        id: user._id,
        _id: user._id,
        role: user.role,
        email: user.email,
        name: user.name || user.fullName,
      };
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Token invalid or expired",
      });
    }
  } else {
    return res.status(401).json({
      success: false,
      message: "No token provided",
    });
  }
};

// Admin-only middleware
export const adminOnly = (req, res, next) => {
  if (req.user && (req.user.role === "admin" || req.user.role === "superadmin")) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Access denied: Admin only",
  });
};

// Facility role middleware (hospital or blood-lab)
export const facilityOnly = (req, res, next) => {
  if (req.user && (req.user.role === "hospital" || req.user.role === "blood-lab")) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Access denied: Facility only",
  });
};

// Donor-only middleware
export const donorOnly = (req, res, next) => {
  if (req.user && req.user.role === "donor") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Access denied: Donor only",
  });
};
