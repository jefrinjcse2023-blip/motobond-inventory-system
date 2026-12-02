
const mongoose = require("mongoose");

const vendorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  supplierCode: { type: String, unique: true, sparse: true },
  contactPerson: { type: String, default: "" },
  phone: { type: String, default: "" },
  email: { type: String, default: "" },
  address: { type: String, default: "" },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Vendor", vendorSchema);
