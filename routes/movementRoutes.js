
const express = require("express");
const router = express.Router();

const Movement = require("../models/Movement");

// GET: View all stock movements
router.get("/", async (req, res) => {
  try {
    const movements = await Movement.find().sort({
      createdAt: -1
    });

    res.json(movements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Filter movements by type
router.get("/filter", async (req, res) => {
  try {
    const { type } = req.query;

    const filter = type ? { movementType: type } : {};

    const movements = await Movement.find(filter).sort({
      createdAt: -1
    });

    res.json(movements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: View history for a particular roll
router.get("/roll/:rollId", async (req, res) => {
  try {
    const movements = await Movement.find({
      rollId: req.params.rollId
    }).sort({ createdAt: -1 });

    res.json(movements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
