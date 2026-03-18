const Donor = require("../models/Donor");
const EmergencyRequest = require("../models/EmergencyRequest");

const allowedAvailability = ["Available", "Not Available"];

// Recipient blood group -> compatible donor blood groups
// This enables exact + compatible donor suggestion when exact is not available.
const recipientCompatibleDonorGroups = {
  "A+": ["A+", "A-", "O+", "O-"],
  "A-": ["A-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
  "AB-": ["A-", "B-", "AB-", "O-"],
  "O+": ["O+", "O-"],
  "O-": ["O-"],
};

// Optional city coordinates for simple distance calculation (in km using Haversine)
const cityCoordinates = {
  delhi: [28.6139, 77.209],
  mumbai: [19.076, 72.8777],
  bangalore: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  hyderabad: [17.385, 78.4867],
  pune: [18.5204, 73.8567],
  jaipur: [26.9124, 75.7873],
  lucknow: [26.8467, 80.9462],
};

function normalizeCity(city = "") {
  return city.trim().toLowerCase();
}

function isValidPhone(phone = "") {
  return /^\+?[0-9\s-]{10,15}$/.test(phone.trim());
}

function getCompatibleDonorGroups(recipientBloodGroup) {
  return recipientCompatibleDonorGroups[recipientBloodGroup] || [recipientBloodGroup];
}

function buildCommonFilter(city, availability) {
  const filter = {};

  if (city) {
    filter.city = new RegExp(`^${city}$`, "i");
  }

  if (availability && allowedAvailability.includes(availability)) {
    filter.availability = availability;
  }

  return filter;
}

function haversineDistance(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in KM

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function calculateDistance(userCity, donorCity) {
  const u = cityCoordinates[normalizeCity(userCity)];
  const d = cityCoordinates[normalizeCity(donorCity)];

  if (!u || !d) {
    // Fallback simple logic if city not in dictionary
    return normalizeCity(userCity) === normalizeCity(donorCity) ? 0 : 50;
  }

  return haversineDistance(u[0], u[1], d[0], d[1]);
}

function getAvailabilityScore(lastDonationDate) {
  // More days since donation => better availability
  const today = new Date();
  const donationDate = new Date(lastDonationDate);
  const days = Math.floor((today - donationDate) / (1000 * 60 * 60 * 24));

  if (days >= 120) return 40;
  if (days >= 90) return 30;
  if (days >= 60) return 20;
  if (days >= 30) return 10;
  return 0;
}

function calculateDonorScore(donor, requestedBloodGroup, userCity) {
  const bloodMatchScore = donor.bloodGroup === requestedBloodGroup ? 100 : 60;
  const distance = calculateDistance(userCity, donor.city);
  const distanceScore = Math.max(0, 60 - distance); // lower distance => higher score
  const donationAvailabilityScore = getAvailabilityScore(donor.lastDonationDate);
  const statusAvailabilityScore = donor.availability === "Available" ? 20 : 0;

  const score = bloodMatchScore + distanceScore + donationAvailabilityScore + statusAvailabilityScore;

  return {
    donor,
    score,
    distance,
  };
}

// POST /register-donor
exports.registerDonor = async (req, res) => {
  try {
    const { name, bloodGroup, city, phone, lastDonationDate, availability = "Available" } = req.body;

    if (!name || !bloodGroup || !city || !phone || !lastDonationDate) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: "Please enter a valid phone number" });
    }

    if (!allowedAvailability.includes(availability)) {
      return res.status(400).json({ message: "Invalid availability status" });
    }

    const donor = await Donor.create({
      name,
      bloodGroup,
      city,
      phone,
      availability,
      lastDonationDate,
    });

    return res.status(201).json({ message: "Donor registered successfully", donor });
  } catch (error) {
    return res.status(500).json({ message: "Failed to register donor", error: error.message });
  }
};

// GET /search-donors?bloodGroup=A+&city=Delhi
exports.searchDonors = async (req, res) => {
  try {
    const { bloodGroup, city, availability } = req.query;
    const commonFilter = buildCommonFilter(city, availability);

    // Admin listing / full list mode
    if (!bloodGroup) {
      const allDonors = await Donor.find(commonFilter).sort({ createdAt: -1 });
      return res.status(200).json(allDonors);
    }

    const exactFilter = { ...commonFilter, bloodGroup };
    const exactDonors = await Donor.find(exactFilter).sort({ createdAt: -1 });

    if (exactDonors.length > 0) {
      return res.status(200).json({
        usedCompatible: false,
        message: "Exact blood group donors found",
        donors: exactDonors.map((donor) => ({
          ...donor.toObject(),
          matchType: "exact",
        })),
      });
    }

    const compatibleGroups = getCompatibleDonorGroups(bloodGroup).filter((group) => group !== bloodGroup);
    const compatibleFilter = {
      ...commonFilter,
      bloodGroup: { $in: compatibleGroups },
    };

    const compatibleDonors = await Donor.find(compatibleFilter).sort({ createdAt: -1 });

    return res.status(200).json({
      usedCompatible: true,
      message: compatibleDonors.length
        ? "Exact donors unavailable. Showing compatible blood group donors."
        : "No exact or compatible donors found for selected filters.",
      donors: compatibleDonors.map((donor) => ({
        ...donor.toObject(),
        matchType: "compatible",
      })),
      compatibleGroups,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to search donors", error: error.message });
  }
};

// GET /admin-donors
exports.getAdminDonors = async (req, res) => {
  try {
    const donors = await Donor.find().sort({ createdAt: -1 });
    return res.status(200).json(donors);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch donors", error: error.message });
  }
};

// GET /recommended-donors?bloodGroup=A+&city=Delhi
exports.getRecommendedDonors = async (req, res) => {
  try {
    const { bloodGroup, city, availability = "Available" } = req.query;

    if (!bloodGroup || !city) {
      return res.status(400).json({ message: "bloodGroup and city are required" });
    }

    // First try exact matches with selected availability
    const exactDonors = await Donor.find({ bloodGroup, availability });
    let donors = exactDonors;
    let usedCompatible = false;

    // If exact not available, fallback to compatible blood groups
    if (!exactDonors.length) {
      usedCompatible = true;
      const compatibleGroups = getCompatibleDonorGroups(bloodGroup).filter((group) => group !== bloodGroup);
      donors = await Donor.find({
        bloodGroup: { $in: compatibleGroups },
        availability,
      });
    }

    const ranked = donors
      .map((donor) => calculateDonorScore(donor, bloodGroup, city))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry) => ({
        _id: entry.donor._id,
        name: entry.donor.name,
        bloodGroup: entry.donor.bloodGroup,
        city: entry.donor.city,
        phone: entry.donor.phone,
        availability: entry.donor.availability,
        lastDonationDate: entry.donor.lastDonationDate,
        score: entry.score,
        distance: entry.distance,
        matchType: entry.donor.bloodGroup === bloodGroup ? "exact" : "compatible",
      }));

    return res.status(200).json({
      usedCompatible,
      message: usedCompatible
        ? "Exact donors unavailable. Top compatible donors are shown."
        : "Top exact donors are shown.",
      donors: ranked,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch recommended donors", error: error.message });
  }
};

// PATCH /donor/:id/availability
exports.updateDonorAvailabilityById = async (req, res) => {
  try {
    const { id } = req.params;
    const { availability } = req.body;

    if (!allowedAvailability.includes(availability)) {
      return res.status(400).json({ message: "Invalid availability status" });
    }

    const donor = await Donor.findByIdAndUpdate(id, { availability }, { new: true });

    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    return res.status(200).json({ message: "Availability updated", donor });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update availability", error: error.message });
  }
};

// PATCH /donor-availability
exports.updateDonorAvailability = async (req, res) => {
  try {
    const { phone, availability } = req.body;

    if (!phone || !availability) {
      return res.status(400).json({ message: "phone and availability are required" });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ message: "Please enter a valid phone number" });
    }

    if (!allowedAvailability.includes(availability)) {
      return res.status(400).json({ message: "Invalid availability status" });
    }

    const donor = await Donor.findOneAndUpdate(
      { phone: phone.trim() },
      { availability },
      { new: true, sort: { createdAt: -1 } }
    );

    if (!donor) {
      return res.status(404).json({ message: "No donor found with this phone number" });
    }

    return res.status(200).json({ message: "Availability updated", donor });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update availability", error: error.message });
  }
};

// PATCH /donor/me/availability
exports.updateMyAvailability = async (req, res) => {
  try {
    const donorId = req.user?.donorId;
    const { availability } = req.body;

    if (!donorId) {
      return res.status(400).json({ message: "Donor session is invalid" });
    }

    if (!allowedAvailability.includes(availability)) {
      return res.status(400).json({ message: "Invalid availability status" });
    }

    const donor = await Donor.findByIdAndUpdate(donorId, { availability }, { new: true });

    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    return res.status(200).json({ message: "Your availability has been updated", donor });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update availability", error: error.message });
  }
};

// POST /emergency-request
exports.createEmergencyRequest = async (req, res) => {
  try {
    const { patientName, bloodGroup, hospital, city, contactNumber } = req.body;

    if (!patientName || !bloodGroup || !hospital || !city || !contactNumber) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!isValidPhone(contactNumber)) {
      return res.status(400).json({ message: "Please enter a valid contact number" });
    }

    const request = await EmergencyRequest.create({
      patientName,
      bloodGroup,
      hospital,
      city,
      contactNumber,
    });

    return res.status(201).json({ message: "Emergency request posted successfully", request });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create emergency request", error: error.message });
  }
};

// GET /emergency-requests
exports.getEmergencyRequests = async (req, res) => {
  try {
    const requests = await EmergencyRequest.find().sort({ createdAt: -1 });
    return res.status(200).json(requests);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch emergency requests", error: error.message });
  }
};

// GET /admin-stats
exports.getAdminStats = async (req, res) => {
  try {
    const totalDonors = await Donor.countDocuments();
    const emergencyRequestCount = await EmergencyRequest.countDocuments();

    const bloodGroupDistribution = await Donor.aggregate([
      { $group: { _id: "$bloodGroup", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const availabilityDistribution = await Donor.aggregate([
      { $group: { _id: "$availability", count: { $sum: 1 } } },
    ]);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentRegistrationsCount = await Donor.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
    });

    const recentRegistrations = await Donor.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name bloodGroup city availability createdAt");

    return res.status(200).json({
      totalDonors,
      emergencyRequestCount,
      recentRegistrationsCount,
      bloodGroupDistribution,
      availabilityDistribution,
      recentRegistrations,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load admin stats", error: error.message });
  }
};

// DELETE /donor/:id
exports.deleteDonor = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Donor.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Donor not found" });
    }

    return res.status(200).json({ message: "Donor deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete donor", error: error.message });
  }
};
