import axios from "axios";

export async function getHistoricalData(symbol, period = '1h', limit = 100) {
  try {
    // Convert period to Binance interval
    const interval = mapPeriodToInterval(period);
    
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    const response = await axios.get(url);
    
    return response.data.map(candle => ({
      timestamp: candle[0],
      open: parseFloat(candle[1]),
      high: parseFloat(candle[2]),
      low: parseFloat(candle[3]),
      close: parseFloat(candle[4]),
      volume: parseFloat(candle[5]),
      closeTime: candle[6],
      quoteVolume: parseFloat(candle[7]),
      trades: candle[8]
    }));
  } catch (error) {
    throw new Error(`Failed to fetch historical data for ${symbol}: ${error.message}`);
  }
}

function mapPeriodToInterval(period) {
  const intervals = {
    '1m': '1m',
    '5m': '5m',
    '15m': '15m',
    '30m': '30m',
    '1h': '1h',
    '2h': '2h',
    '4h': '4h',
    '1d': '1d',
    '1w': '1w'
  };
  
  return intervals[period] || '1h';
}

export async function getMultipleSymbolsData(symbols, period = '1h', limit = 50) {
  const promises = symbols.map(symbol => getHistoricalData(symbol, period, limit));
  const results = await Promise.allSettled(promises);
  
  return results
    .filter((result, index) => result.status === 'fulfilled')
    .map((result, index) => ({
      symbol: symbols[index],
      data: result.value
    }));
}
