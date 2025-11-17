import { Portfolio, Asset, Trade } from '../models/database.js';
import { getPrice } from './binance.js';

// Binance-like fee structure
const MAKER_FEE = 0.0002;   // 0.02%
const TAKER_FEE = 0.0004;   // 0.04%

export async function executeTrade({ 
  symbol,
  capital, 
  price, 
  quantity, 
  leverage = 1, 
  side = "BUY",
  feeType = "TAKER"
}) {
  // Input validation
  if (!symbol) throw new Error("Symbol is required");
  if (!capital || capital <= 0) throw new Error("Capital must be positive");
  if (!price || price <= 0) throw new Error("Price must be positive");
  if (!quantity || quantity <= 0) throw new Error("Quantity must be positive");
  if (leverage < 1 || leverage > 125) throw new Error("Leverage must be between 1-125");
  if (!['BUY', 'SELL'].includes(side)) throw new Error("Side must be BUY or SELL");

  const feeRate = feeType === "MAKER" ? MAKER_FEE : TAKER_FEE;
  const portfolio = await Portfolio.findOne();
  
  if (!portfolio) {
    throw new Error("Portfolio not found");
  }

  // Calculate trade costs
  const cost = price * quantity;
  const leveragedCost = cost / leverage;
  const fee = leveragedCost * feeRate;
  const totalCost = leveragedCost + fee;

  if (side === "BUY") {
    if (totalCost > portfolio.availableCapital) {
      throw new Error(`Insufficient capital. Needed: ${totalCost.toFixed(2)}, Available: ${portfolio.availableCapital.toFixed(2)}`);
    }
  } else {
    // SELL validation - check if we have the asset
    const existingAsset = await Asset.findOne({ 
      where: { portfolioId: portfolio.id, symbol } 
    });
    
    if (!existingAsset || existingAsset.quantity < quantity) {
      throw new Error(`Insufficient ${symbol} balance. Available: ${existingAsset?.quantity || 0}, Trying to sell: ${quantity}`);
    }
  }

  // Execute the trade
  let remainingCapital = portfolio.availableCapital;
  let pnl = 0;

  if (side === "BUY") {
    remainingCapital -= totalCost;
    
    // Update or create asset
    const existingAsset = await Asset.findOne({ 
      where: { portfolioId: portfolio.id, symbol } 
    });

    if (existingAsset) {
      const totalQuantity = existingAsset.quantity + quantity;
      const totalInvested = existingAsset.investedAmount + cost;
      const newAveragePrice = totalInvested / totalQuantity;

      await existingAsset.update({
        quantity: totalQuantity,
        averagePrice: newAveragePrice,
        investedAmount: totalInvested
      });
    } else {
      await Asset.create({
        portfolioId: portfolio.id,
        symbol,
        quantity,
        averagePrice: price,
        investedAmount: cost
      });
    }
  } else {
    // SELL logic
    const existingAsset = await Asset.findOne({ 
      where: { portfolioId: portfolio.id, symbol } 
    });

    const saleValue = cost - fee;
    remainingCapital += saleValue;
    
    // Calculate PnL
    const costBasis = existingAsset.averagePrice * quantity;
    pnl = saleValue - costBasis;

    // Update asset
    const newQuantity = existingAsset.quantity - quantity;
    if (newQuantity === 0) {
      await existingAsset.destroy();
    } else {
      const newInvestedAmount = existingAsset.investedAmount - costBasis;
      await existingAsset.update({
        quantity: newQuantity,
        investedAmount: newInvestedAmount
      });
    }
  }

  // Update portfolio capital
  await portfolio.update({ availableCapital: remainingCapital });

  // Record trade
  const trade = await Trade.create({
    portfolioId: portfolio.id,
    symbol,
    side,
    quantity,
    price,
    leverage,
    fee,
    totalCost: side === 'BUY' ? totalCost : cost,
    pnl
  });

  return {
    tradeId: trade.id,
    side,
    symbol,
    leverage,
    quantity,
    price,
    cost: side === 'BUY' ? totalCost : cost,
    fee,
    remainingCapital,
    pnl,
    timestamp: trade.createdAt
  };
}
