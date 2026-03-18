const mongoose = require("mongoose");

// Authentication record for donor-level login
const donorAuthSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donor",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("DonorAuth", donorAuthSchema);
