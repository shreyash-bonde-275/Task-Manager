const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

function cleanText(value) {
  return typeof value === "string" ? value : "";
}

async function register(req, res, next) {
  try {
    const body = req.body || {};
    const name = cleanText(body.name).trim();
    const email = cleanText(body.email).trim().toLowerCase();
    const password = cleanText(body.password);
    const confirmPassword = cleanText(body.confirmPassword);

    const errors = [];
    if (name.length < 2 || name.length > 60) {
      errors.push("Name must be 2 to 60 characters.");
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      errors.push("Enter a valid email address.");
    }
    if (password.length < PASSWORD_MIN) {
      errors.push(`Password must be at least ${PASSWORD_MIN} characters.`);
    } else if (password.length > PASSWORD_MAX) {
      errors.push(`Password can be at most ${PASSWORD_MAX} characters.`);
    }
    if (password !== confirmPassword) {
      errors.push("Passwords do not match.");
    }

    if (errors.length === 0) {
      const existingUser = await User.findOne({ email }).select("_id").lean();
      if (existingUser) {
        errors.push("An account with this email already exists.");
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({ name, email, password: hashedPassword });

    res.status(201).json({ message: "Account created." });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists.",
        errors: ["An account with this email already exists."]
      });
    }
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const body = req.body || {};
    const email = cleanText(body.email).trim().toLowerCase();
    const password = cleanText(body.password);

    if (!email || !password || password.length > PASSWORD_MAX) {
      return res.status(401).json({
        message: "Email or password is incorrect.",
        errors: ["Email or password is incorrect."]
      });
    }

    const user = await User.findOne({ email });
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

    if (!user || !passwordMatches) {
      return res.status(401).json({
        message: "Email or password is incorrect.",
        errors: ["Email or password is incorrect."]
      });
    }

    const token = jwt.sign(
      { sub: user._id.toString(), name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: { id: user._id.toString(), name: user.name, email: user.email }
    });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select("name email").lean();
    if (!user) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    res.json({
      user: { id: user._id.toString(), name: user.name, email: user.email }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, getMe };
