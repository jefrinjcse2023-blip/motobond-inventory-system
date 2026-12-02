
const express = require("express");
const router = express.Router();

const Vendor = require("../models/Vendor");
const Roll = require("../models/Roll");

// GET ALL VENDORS
router.get("/", async (req, res) => {
  try {
    const vendors = await Vendor.find().sort({ createdAt: -1 });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD VENDOR
router.post("/", async (req, res) => {
  try {
    const {
      name,
      supplierCode,
      contactPerson,
      phone,
      email,
      address
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Supplier name is required."
      });
    }

    const vendor = await Vendor.create({
      name: name.trim(),
      supplierCode: supplierCode?.trim() || undefined,
      contactPerson: contactPerson || "",
      phone: phone || "",
      email: email || "",
      address: address || ""
    });

    res.status(201).json({
      message: "Supplier added successfully.",
      vendor
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE VENDOR
router.put("/:id", async (req, res) => {
  try {
    const {
      name,
      supplierCode,
      contactPerson,
      phone,
      email,
      address
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Supplier name is required."
      });
    }

    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    const oldName = vendor.name;
    const newName = name.trim();

    if (supplierCode) {
      const duplicate = await Vendor.findOne({
        supplierCode: supplierCode.trim(),
        _id: { $ne: vendor._id }
      });

      if (duplicate) {
        return res.status(400).json({
          message: "Supplier code already exists."
        });
      }
    }

    vendor.name = newName;
    vendor.supplierCode = supplierCode?.trim() || undefined;
    vendor.contactPerson = contactPerson || "";
    vendor.phone = phone || "";
    vendor.email = email || "";
    vendor.address = address || "";

    await vendor.save();

    if (oldName !== newName) {
      await Roll.updateMany(
        { vendor: oldName },
        { $set: { vendor: newName } }
      );
    }

    res.json({
      message: "Supplier updated successfully.",
      vendor
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DEACTIVATE VENDOR
router.patch("/:id/deactivate", async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!vendor) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    res.json({
      message: "Supplier deactivated successfully.",
      vendor
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// REACTIVATE VENDOR
router.patch("/:id/activate", async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );

    if (!vendor) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    res.json({
      message: "Supplier reactivated successfully.",
      vendor
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// SUPPLIER PURCHASE HISTORY
router.get("/:id/purchases", async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    const rolls = await Roll.find({ vendor: vendor.name })
      .sort({ createdAt: -1 });

    const totalRolls = rolls.length;

    const totalMetres = rolls.reduce(
      (sum, roll) => sum + roll.totalLength,
      0
    );

    const totalPurchaseValue = rolls.reduce(
      (sum, roll) => sum + roll.purchasePrice,
      0
    );

    res.json({
      vendor,
      totalRolls,
      totalMetres,
      totalPurchaseValue,
      purchases: rolls
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
