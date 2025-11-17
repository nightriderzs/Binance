import { WebSocketServer } from 'ws';
import { getPrice } from './binance.js';

const connections = new Set();

export function setupWebSocket(server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    console.log('New WebSocket connection');
    connections.add(ws);

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'subscribe') {
          ws.symbol = data.symbol;
          console.log(`Client subscribed to ${data.symbol}`);
          
          // Start sending price updates
          startPriceUpdates(ws, data.symbol);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      connections.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      connections.delete(ws);
    });
  });

  return wss;
}

async function startPriceUpdates(ws, symbol) {
  const interval = setInterval(async () => {
    if (ws.readyState !== ws.OPEN) {
      clearInterval(interval);
      return;
    }

    try {
      const price = await getPrice(symbol);
      const message = JSON.stringify({
        type: 'priceUpdate',
        symbol,
        price,
        timestamp: new Date().toISOString()
      });
      
      ws.send(message);
    } catch (error) {
      console.error(`Error fetching price for ${symbol}:`, error);
      ws.send(JSON.stringify({
        type: 'error',
        message: `Failed to fetch price for ${symbol}`
      }));
    }
  }, 2000); // Update every 2 seconds

  // Store interval ID for cleanup
  ws.intervalId = interval;
}

export function broadcastToAll(message) {
  connections.forEach(ws => {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(message));
    }
  });
}
