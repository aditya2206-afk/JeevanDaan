import jwt from "jsonwebtoken";
import Facility from "../models/facilityModel.js";

export const protectFacility = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, no token provided",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "hospital" && decoded.role !== "blood-lab") {
      return res.status(403).json({
        success: false,
        message: "Access denied: Facility account required",
      });
    }

    const facility = await Facility.findById(decoded.id).select("-password");
    if (!facility) {
      return res.status(401).json({
        success: false,
        message: "Facility account not found",
      });
    }

    if (facility.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your facility account has been deactivated. Contact administration.",
      });
    }

    if (facility.status !== "approved") {
      return res.status(403).json({
        success: false,
        message:
          facility.status === "pending"
            ? "Your facility account is awaiting admin approval."
            : "Your facility registration was rejected.",
      });
    }

    req.user = facility;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, token invalid or expired",
    });
  }
};

export const hospitalOnly = (req, res, next) => {
  if (req.user && (req.user.facilityType === "hospital" || req.user.role === "hospital")) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Access denied: Hospital accounts only",
  });
};

export const bloodLabOnly = (req, res, next) => {
  if (req.user && (req.user.facilityType === "blood-lab" || req.user.role === "blood-lab")) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Access denied: Blood Lab accounts only",
  });
};
