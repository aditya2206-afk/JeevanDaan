import jwt from "jsonwebtoken";
import Admin from "../models/adminModel.js";

export const protectAdmin = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (decoded.role !== "admin" && decoded.role !== "superadmin") {
        return res.status(403).json({
          success: false,
          message: "Access denied: Admin only",
        });
      }

      const admin = await Admin.findById(decoded.id).select("-password");
      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Admin account not found",
        });
      }
      if (admin.isActive === false) {
        return res.status(403).json({
          success: false,
          message: "Admin account is deactivated",
        });
      }

      req.user = {
        id: admin._id,
        _id: admin._id,
        role: admin.role,
        email: admin.email,
        name: admin.name,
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
