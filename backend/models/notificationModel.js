import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ["admin", "donor", "hospital", "blood-lab"],
      required: true,
    },
    type: {
      type: String,
      enum: [
        "facility_approved",
        "facility_rejected",
        "blood_request_created",
        "blood_request_accepted",
        "blood_request_rejected",
        "blood_request_fulfilled",
        "blood_request_cancelled",
        "camp_registered",
        "camp_cancelled",
        "donation_recorded",
        "low_stock",
        "system",
      ],
      default: "system",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    link: String,
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
