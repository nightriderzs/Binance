import express from "express";
import { getPrice, getMultiplePrices } from "../services/binance.js";

const router = express.Router();

router.get("/:symbol", async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    const price = await getPrice(symbol);
    res.json({ symbol, price });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const symbols = req.query.symbols;
    if (symbols) {
      const symbolArray = symbols.split(',').map(s => s.trim().toUpperCase());
      const prices = await getMultiplePrices(symbolArray);
      res.json(prices);
    } else {
      res.status(400).json({ error: "Symbols parameter required" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
