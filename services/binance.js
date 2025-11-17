import axios from "axios";

export async function getPrice(symbol) {
  try {
    const url = `https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`;
    const response = await axios.get(url);
    
    if (!response.data.price) {
      throw new Error(`Invalid symbol: ${symbol}`);
    }
    
    return parseFloat(response.data.price);
  } catch (error) {
    if (error.response?.status === 400) {
      throw new Error(`Invalid trading symbol: ${symbol}`);
    }
    throw new Error(`Binance API error: ${error.message}`);
  }
}

export async function getMultiplePrices(symbols) {
  try {
    const promises = symbols.map(symbol => getPrice(symbol));
    const prices = await Promise.allSettled(promises);
    
    return prices
      .filter((result, index) => result.status === 'fulfilled')
      .map((result, index) => ({
        symbol: symbols[index],
        price: result.value
      }));
  } catch (error) {
    throw new Error(`Failed to fetch multiple prices: ${error.message}`);
  }
}

export async function get24hrStats(symbol) {
  try {
    const url = `https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`;
    const response = await axios.get(url);
    const data = response.data;
    
    return {
      symbol: data.symbol,
      priceChange: parseFloat(data.priceChange),
      priceChangePercent: parseFloat(data.priceChangePercent),
      weightedAvgPrice: parseFloat(data.weightedAvgPrice),
      prevClosePrice: parseFloat(data.prevClosePrice),
      lastPrice: parseFloat(data.lastPrice),
      lastQty: parseFloat(data.lastQty),
      bidPrice: parseFloat(data.bidPrice),
      askPrice: parseFloat(data.askPrice),
      openPrice: parseFloat(data.openPrice),
      highPrice: parseFloat(data.highPrice),
      lowPrice: parseFloat(data.lowPrice),
      volume: parseFloat(data.volume),
      quoteVolume: parseFloat(data.quoteVolume),
      openTime: data.openTime,
      closeTime: data.closeTime,
      firstId: data.firstId,
      lastId: data.lastId,
      count: data.count
    };
  } catch (error) {
    throw new Error(`Failed to fetch 24hr stats for ${symbol}: ${error.message}`);
  }
}
