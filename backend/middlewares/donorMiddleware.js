import jwt from "jsonwebtoken";
import Donor from "../models/donorModel.js";

export const protectDonor = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (decoded.role !== "donor") {
        return res.status(403).json({
          success: false,
          message: "Access denied: Donor only",
        });
      }

      const donor = await Donor.findById(decoded.id).select("-password");
      if (!donor) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Donor account not found",
        });
      }

      if (donor.isActive === false) {
        return res.status(403).json({
          success: false,
          message: "Your donor account has been deactivated. Contact administration.",
        });
      }

      req.donor = donor;
      req.user = { id: donor._id, _id: donor._id, role: "donor", email: donor.email };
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
