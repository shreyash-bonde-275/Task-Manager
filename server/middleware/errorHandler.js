function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON request body." });
  }

  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "Origin not allowed by CORS policy." });
  }

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ message: errors[0] || "Validation failed.", errors });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier." });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: "A record with this value already exists." });
  }

  if (err.name === "MongooseServerSelectionError" || err.name === "MongoNetworkError") {
    console.error("Database connection error:", err.message);
    return res.status(503).json({ message: "Database temporarily unavailable. Please try again." });
  }

  console.error(err);
  res.status(500).json({ message: "Internal server error." });
}

module.exports = errorHandler;
