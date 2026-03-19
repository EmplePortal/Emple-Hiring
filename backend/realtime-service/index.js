const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const Redis = require("ioredis");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379/0", {
  maxRetriesPerRequest: 1,
  retryStrategy(times) {
    if (times > 3) {
      console.warn("Redis connection failed. Realtime notifications are disabled.");
      return null; // Stop retrying
    }
    return Math.min(times * 100, 2000);
  },
});

redis.on("error", (err) => {
  if (err.code === "ECONNREFUSED") {
    // Silently handle the connection error to avoid log flooding
  } else {
    console.error("Redis Error:", err);
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error("Authentication token missing"));
  }

  try {
    const decoded = jwt.decode(token);
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.user?.sub;
  if (userId) {
    socket.join(`user:${userId}`);
  }

  socket.on("disconnect", () => {});
});

redis.subscribe("notifications", (err) => {
  if (err) {
    console.error("Failed to subscribe to Redis notifications channel", err);
  }
});

redis.on("message", (channel, message) => {
  if (channel === "notifications") {
    try {
      const payload = JSON.parse(message);
      const { user_id, data } = payload;
      if (user_id) {
        io.to(`user:${user_id}`).emit("notification", data);
      }
    } catch (err) {
      console.error("Failed to process notification message", err);
    }
  }
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Realtime service listening on port ${PORT}`);
});

