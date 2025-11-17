import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";
import { createServer } from "http";
import priceRouter from "./routes/price.js";
import tradeRouter from "./routes/trade.js";
import portfolioRouter from "./routes/portfolio.js";
import chartRouter from "./routes/chart.js";
import { initializeDatabase } from "./models/database.js";
import { setupWebSocket } from "./services/websocket.js";

const app = express();
app.use(cors());
app.use(express.json());

// Create HTTP server for WebSocket
const server = createServer(app);

// Initialize database
await initializeDatabase();

// Routes
app.use("/api/price", priceRouter);
app.use("/api/trade", tradeRouter);
app.use("/api/portfolio", portfolioRouter);
app.use("/api/chart", chartRouter);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Setup WebSocket
setupWebSocket(server);

const PORT = 3001;
server.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
