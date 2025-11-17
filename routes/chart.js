import express from "express";
import { getHistoricalData } from "../services/chartData.js";

const router = express.Router();

router.get("/historical/:symbol", async (req, res) => {
  const { symbol } = req.params;
  const { period = '1h', limit = 100 } = req.query;

  try {
    const data = await getHistoricalData(symbol, period, parseInt(limit));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/multiple/:symbols", async (req, res) => {
  const symbols = req.params.symbols.split(',');
  const { period = '1h', limit = 50 } = req.query;

  try {
    const promises = symbols.map(symbol => 
      getHistoricalData(symbol, period, parseInt(limit))
    );
    const results = await Promise.allSettled(promises);
    
    const data = results
      .filter((result, index) => result.status === 'fulfilled')
      .map((result, index) => ({
        symbol: symbols[index],
        data: result.value
      }));

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
