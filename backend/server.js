import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import { swaggerUi, swaggerDocs } from "./openapi/index.js";

// Import routes
import authRoutes from "./routes/authRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import facilityRoutes from "./routes/facilityRoutes.js";
import bloodLabRoutes from "./routes/bloodLabRoutes.js";
import hospitalRoutes from "./routes/hospitalRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

// Import response helper
import { responseWrapper } from "./middleware/responseHelper.js";

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not set in environment variables.");
  process.exit(1);
}

const app = express();

app.use(express.json({ limit: "2mb" }));

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5176",
  "http://localhost:5177",
];
if (process.env.CLIENT_URL) {
  allowedOrigins.push(process.env.CLIENT_URL);
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(responseWrapper);

// Health Check Endpoint
app.get("/api/health", (req, res) => {
  const dbState = mongoose.connection.readyState;
  const statusMap = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  return res.status(dbState === 1 ? 200 : 503).json({
    success: dbState === 1,
    data: {
      service: "JeevanDaan API",
      status: dbState === 1 ? "healthy" : "degraded",
      database: statusMap[dbState] || "unknown",
      timestamp: new Date().toISOString(),
    },
  });
});

// Swagger Docs
app.use("/api/doc", swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Routes
app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/donor", donorRoutes);
app.use("/api/facility", facilityRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/blood-lab", bloodLabRoutes);
app.use("/api/hospital", hospitalRoutes);

// 404 Handler for unknown API routes
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.message);
  if (res.headersSent) return next(err);
  return res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "An unexpected server error occurred."
        : err.message || "Internal server error",
  });
});

// DB Connection and Server Start
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/JeevanDaan");
    console.log("MongoDB Connected ✅");

    app.listen(PORT, () => console.log(`JeevanDaan API running on port ${PORT} 🚀`));
  } catch (err) {
    console.error("MongoDB Connection Error ❌", err.message);
    process.exit(1);
  }
}

startServer();
