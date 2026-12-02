
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const Roll = require("../models/Roll");
const Movement = require("../models/Movement");

// GET: View all products
router.get("/", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Add product
router.post("/", async (req, res) => {
  try {
    const { name, sku, category, description, lowStockThreshold } = req.body;

    if (!name || !sku || !category) {
      return res.status(400).json({
        message: "Product name, SKU and category are required."
      });
    }

    const product = await Product.create({
      name,
      sku,
      category,
      description,
      lowStockThreshold
    });

    res.status(201).json({
      message: "Product added successfully",
      product
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update product and its related stock records
router.put("/:id", async (req, res) => {
  try {
    const { name, sku, category, description, lowStockThreshold } = req.body;

    if (!name || !sku || !category) {
      return res.status(400).json({
        message: "Product name, SKU and category are required."
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found."
      });
    }

    const oldSku = product.sku;
    const newSku = sku.trim();

    // Check whether another product already uses this SKU
    const duplicate = await Product.findOne({
      sku: newSku,
      _id: { $ne: product._id }
    });

    if (duplicate) {
      return res.status(400).json({
        message: "Another product already uses this SKU."
      });
    }

    product.name = name.trim();
    product.sku = newSku;
    product.category = category.trim();
    product.description = description || "";
    product.lowStockThreshold = Number(lowStockThreshold);

    await product.save();

    // Keep existing rolls connected to the updated product
    if (oldSku !== newSku) {
      await Roll.updateMany(
        { sku: oldSku },
        { $set: { sku: newSku } }
      );

      // Update historical movement SKU records too
      await Movement.updateMany(
        { sku: oldSku },
        { $set: { sku: newSku } }
      );
    }

    res.json({
      message: "Product updated successfully",
      product
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PATCH: Deactivate product
router.patch("/:id/deactivate", async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found."
      });
    }

    res.json({
      message: "Product deactivated successfully",
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Product inventory summary
router.get("/:id/stock", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found."
      });
    }

    const rolls = await Roll.find({
      sku: product.sku,
      status: { $ne: "Damaged" }
    });

    const totalRolls = rolls.length;

    const totalMetres = rolls.reduce(
      (sum, roll) => sum + roll.remainingLength,
      0
    );

    res.json({
      product,
      totalRolls,
      totalMetres
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
