
const express = require("express");
const router = express.Router();

const Roll = require("../models/Roll");
const Movement = require("../models/Movement");

// GET ALL ROLLS
router.get("/", async (req, res) => {
  try {
    const rolls = await Roll.find().sort({ createdAt: -1 });
    res.json(rolls);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// SEARCH ROLLS
router.get("/search", async (req, res) => {
  try {
    const q = req.query.q || "";

    const rolls = await Roll.find({
      $or: [
        { productName: { $regex: q, $options: "i" } },
        { sku: { $regex: q, $options: "i" } },
        { rollId: { $regex: q, $options: "i" } }
      ]
    });

    res.json(rolls);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD NEW ROLL
router.post("/add", async (req, res) => {
  try {
    const {
      productName,
      sku,
      rollId,
      totalLength,
      vendor,
      purchasePrice
    } = req.body;

    const length = Number(totalLength);
    const price = Number(purchasePrice || 0);

    if (!productName || !sku || !rollId) {
      return res.status(400).json({
        message: "Product name, SKU and roll ID are required."
      });
    }

    if (!Number.isFinite(length) || length <= 0) {
      return res.status(400).json({
        message: "Enter a valid roll length."
      });
    }

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        message: "Enter a valid purchase price."
      });
    }

    const existing = await Roll.findOne({ rollId: rollId.trim() });

    if (existing) {
      return res.status(400).json({
        message: "This roll ID already exists."
      });
    }

    const roll = await Roll.create({
      productName: productName.trim(),
      sku: sku.trim(),
      rollId: rollId.trim(),
      totalLength: length,
      remainingLength: length,
      vendor: vendor || "",
      purchasePrice: price,
      status: "Available"
    });

    await Movement.create({
      movementType: "Stock Added",
      rollId: roll.rollId,
      productName: roll.productName,
      sku: roll.sku,
      quantity: length,
      previousLength: 0,
      remainingLength: length,
      vendor: roll.vendor,
      notes: `Purchase price: ${price}`
    });

    res.status(201).json({
      message: "Stock added successfully.",
      roll
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// CUT TAPE
router.post("/cut", async (req, res) => {
  try {
    const { rollId, cutLength } = req.body;
    const amount = Number(cutLength);

    if (!rollId || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        message: "Enter a valid roll ID and cutting length."
      });
    }

    const roll = await Roll.findOne({ rollId });

    if (!roll) {
      return res.status(404).json({
        message: "Roll not found."
      });
    }

    if (roll.status === "Damaged") {
      return res.status(400).json({
        message: "Damaged rolls cannot be cut."
      });
    }

    if (amount > roll.remainingLength) {
      return res.status(400).json({
        message: `Only ${roll.remainingLength} metres are available.`
      });
    }

    const previousLength = roll.remainingLength;
    const updatedLength = Number(
      (previousLength - amount).toFixed(2)
    );

    roll.remainingLength = updatedLength;
    roll.status = updatedLength === 0 ? "Empty" : "Available";

    await roll.save();

    await Movement.create({
      movementType: "Tape Cut",
      rollId: roll.rollId,
      productName: roll.productName,
      sku: roll.sku,
      quantity: amount,
      previousLength,
      remainingLength: updatedLength,
      vendor: roll.vendor,
      notes: `Cut ${amount} metres from roll`
    });

    res.json({
      message: "Tape cut successfully.",
      roll
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
