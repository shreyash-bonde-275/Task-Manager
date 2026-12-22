const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath, quiet: true });
}

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const taskRoutes = require("./routes/taskRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Trust Vercel / reverse-proxy headers so rate limiting uses the real client IP.
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers compatible with our Vite bundle and Bootstrap Icons
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"]
      }
    }
  })
);

// Build allowed CORS origins from CLIENT_URL, Vercel host vars, and local dev origins
const allowedOrigins = new Set(
  (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

for (const envHost of [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
]) {
  if (envHost) {
    allowedOrigins.add(`https://${envHost}`);
  }
}

if (process.env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://localhost:4173");
  allowedOrigins.add("http://localhost:3000");
}

app.use(
  cors((req, callback) => {
    const origin = req.header("Origin");
    const host = req.header("Host");
    const isSameHost =
      origin && host && (origin === `https://${host}` || origin === `http://${host}`);

    if (!origin || isSameHost || allowedOrigins.has(origin)) {
      return callback(null, { origin: true });
    }
    return callback(new Error("Not allowed by CORS"));
  })
);

app.use(express.json({ limit: "20kb" }));

// General API rate limiting and stricter auth rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Please try again later." }
});

// Lightweight health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

// Ensure required env vars and cached DB connection before protected/DB API routes
app.use("/api", apiLimiter, async (req, res, next) => {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Server configuration error: MONGODB_URI and JWT_SECRET must be configured."
    });
  }

  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

// API routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/tasks", taskRoutes);

// Return 404 JSON for unknown API endpoints
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

// Serve the built frontend from dist/ when running outside Vercel serverless (`npm start`)
const distFolder = path.join(__dirname, "..", "dist");
if (!process.env.VERCEL && fs.existsSync(distFolder)) {
  app.use(express.static(distFolder));
  app.use((req, res) => {
    res.sendFile(path.join(distFolder, "index.html"));
  });
}

// Global error handler
app.use(errorHandler);

module.exports = app;
