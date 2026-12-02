
const mongoose = require("mongoose");

const movementSchema = new mongoose.Schema({
  movementType: {
    type: String,
    enum: ["Stock Added", "Tape Cut", "Adjustment", "Damaged"],
    required: true
  },
  rollId: { type: String, required: true },
  productName: { type: String, required: true },
  sku: { type: String, default: "" },
  quantity: { type: Number, required: true, min: 0 },
  previousLength: { type: Number, default: 0 },
  remainingLength: { type: Number, default: 0 },
  vendor: { type: String, default: "" },
  notes: { type: String, default: "" },
  performedBy: {
    type: String,
    default: "Motobond Industries"
  }
}, { timestamps: true });

module.exports = mongoose.model("Movement", movementSchema);
