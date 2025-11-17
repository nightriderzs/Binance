import express from "express";
import { Portfolio, Asset, Trade } from "../models/database.js";
import { getMultiplePrices } from "../services/binance.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({
      include: [Asset, Trade]
    });

    if (!portfolio) {
      return res.status(404).json({ error: "Portfolio not found" });
    }

    // Calculate current values
    const assets = portfolio.Assets;
    const symbols = assets.map(asset => asset.symbol);
    
    let currentPrices = {};
    if (symbols.length > 0) {
      const prices = await getMultiplePrices(symbols);
      currentPrices = prices.reduce((acc, item) => {
        acc[item.symbol] = item.price;
        return acc;
      }, {});
    }

    const assetsWithValue = assets.map(asset => {
      const currentPrice = currentPrices[asset.symbol] || 0;
      const currentValue = asset.quantity * currentPrice;
      const unrealizedPnl = currentValue - asset.investedAmount;
      const unrealizedPnlPercent = asset.investedAmount > 0 ? 
        (unrealizedPnl / asset.investedAmount) * 100 : 0;

      return {
        ...asset.toJSON(),
        currentPrice,
        currentValue,
        unrealizedPnl,
        unrealizedPnlPercent
      };
    });

    const totalAssetsValue = assetsWithValue.reduce((sum, asset) => sum + asset.currentValue, 0);
    const totalInvested = assetsWithValue.reduce((sum, asset) => sum + asset.investedAmount, 0);
    const totalUnrealizedPnl = totalAssetsValue - totalInvested;
    const netWorth = portfolio.availableCapital + totalAssetsValue;

    res.json({
      portfolio: {
        id: portfolio.id,
        totalCapital: portfolio.totalCapital,
        availableCapital: portfolio.availableCapital,
        netWorth,
        totalAssetsValue,
        totalInvested,
        totalUnrealizedPnl
      },
      assets: assetsWithValue,
      recentTrades: portfolio.Trades.slice(0, 10)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/reset", async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne();
    
    await Asset.destroy({ where: { portfolioId: portfolio.id } });
    await Trade.destroy({ where: { portfolioId: portfolio.id } });
    
    await portfolio.update({
      totalCapital: 10000,
      availableCapital: 10000
    });

    res.json({ message: "Portfolio reset successfully", portfolio });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
