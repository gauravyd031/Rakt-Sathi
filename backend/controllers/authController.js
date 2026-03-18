const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Donor = require("../models/Donor");
const DonorAuth = require("../models/DonorAuth");

function isValidPhone(phone = "") {
  return /^\+?[0-9\s-]{10,15}$/.test(phone.trim());
}

function createToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1d" });
}

// POST /login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const jwtSecret = process.env.JWT_SECRET;

    if (!adminEmail || !adminPassword || !jwtSecret) {
      return res.status(500).json({
        message: "Auth is not configured. Please set ADMIN_EMAIL, ADMIN_PASSWORD and JWT_SECRET in .env",
      });
    }

    if (email !== adminEmail || password !== adminPassword) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = createToken({ email, role: "admin" });

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        email,
        role: "admin",
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Login failed", error: error.message });
  }
};

// POST /donor-signup
exports.donorSignup = async (req, res) => {
  try {
    const { name, email, password, bloodGroup, city, phone, lastDonationDate, availability = "Available" } = req.body;

    if (!name || !email || !password || !bloodGroup || !city || !phone || !lastDonationDate) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: "Please enter a valid phone number" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await DonorAuth.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const donor = await Donor.create({
      name,
      bloodGroup,
      city,
      phone,
      lastDonationDate,
      availability,
    });

    const passwordHash = await bcrypt.hash(password, 10);

    await DonorAuth.create({
      email: normalizedEmail,
      passwordHash,
      donor: donor._id,
    });

    const token = createToken({
      email: normalizedEmail,
      role: "donor",
      donorId: donor._id,
    });

    return res.status(201).json({
      message: "Donor signup successful",
      token,
      donor,
    });
  } catch (error) {
    return res.status(500).json({ message: "Donor signup failed", error: error.message });
  }
};

// POST /donor-login
exports.donorLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const authRecord = await DonorAuth.findOne({ email: normalizedEmail }).populate("donor");

    if (!authRecord) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const ok = await bcrypt.compare(password, authRecord.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = createToken({
      email: normalizedEmail,
      role: "donor",
      donorId: authRecord.donor._id,
    });

    return res.status(200).json({
      message: "Donor login successful",
      token,
      donor: authRecord.donor,
    });
  } catch (error) {
    return res.status(500).json({ message: "Donor login failed", error: error.message });
  }
};

// GET /donor/me
exports.getDonorMe = async (req, res) => {
  try {
    const donorId = req.user?.donorId;

    if (!donorId) {
      return res.status(400).json({ message: "Donor session is invalid" });
    }

    const donor = await Donor.findById(donorId);
    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    return res.status(200).json({ donor });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch donor profile", error: error.message });
  }
};

// GET /verify-token
exports.verifyTokenStatus = async (req, res) => {
  return res.status(200).json({ valid: true, user: req.user });
};
