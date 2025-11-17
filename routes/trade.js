import express from "express";
import { executeTrade } from "../services/simulator.js";
import { Portfolio, Asset, Trade } from "../models/database.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const result = await executeTrade(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/history", async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne();
    const trades = await Trade.findAll({
      where: { portfolioId: portfolio.id },
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    res.json(trades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
