const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !mongoose.isValidObjectId(decoded.sub)) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }
    req.user = { id: decoded.sub, name: decoded.name || "" };
    next();
  } catch {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }
}

module.exports = { requireAuth };
