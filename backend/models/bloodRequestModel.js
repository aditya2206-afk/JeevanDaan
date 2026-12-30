// models/bloodRequestModel.js
import mongoose from "mongoose";

const bloodRequestSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      required: true,
    },
    labId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      required: true,
    },
    bloodType: {
      type: String,
      required: true,
      enum: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"],
    },
    units: {
      type: Number,
      required: true,
      min: 1,
    },
    urgency: {
      type: String,
      enum: ["normal", "urgent", "emergency"],
      default: "normal",
    },
    requiredDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "reserved", "fulfilled", "rejected", "cancelled"],
      default: "pending",
    },
    processedAt: Date,
    reservedAt: Date,
    fulfilledAt: Date,
    cancelledAt: Date,
    rejectionReason: String,
    notes: String,
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bloodRequestSchema.index({ hospitalId: 1, createdAt: -1 });
bloodRequestSchema.index({ labId: 1, status: 1, createdAt: -1 });

export default mongoose.model("BloodRequest", bloodRequestSchema);
