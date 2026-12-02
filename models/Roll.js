
const mongoose = require("mongoose");

const rollSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: true,
    trim: true
  },
  sku: {
    type: String,
    required: true,
    trim: true
  },
  rollId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  totalLength: {
    type: Number,
    required: true,
    min: 0
  },
  remainingLength: {
    type: Number,
    required: true,
    min: 0
  },
  vendor: {
    type: String,
    default: ""
  },
  purchasePrice: {
    type: Number,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    enum: ["Available", "Low Stock", "Empty", "Damaged"],
    default: "Available"
  }
}, { timestamps: true });

module.exports = mongoose.model("Roll", rollSchema);
