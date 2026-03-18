const express = require("express");
const {
  registerDonor,
  searchDonors,
  getAdminDonors,
  getRecommendedDonors,
  updateDonorAvailabilityById,
  updateDonorAvailability,
  updateMyAvailability,
  createEmergencyRequest,
  getEmergencyRequests,
  getAdminStats,
  deleteDonor,
} = require("../controllers/donorController");
const { login, verifyTokenStatus, donorSignup, donorLogin, getDonorMe } = require("../controllers/authController");
const { verifyToken, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Required endpoints from prompt
router.post("/register-donor", registerDonor);
router.post("/login", login);
router.post("/donor-signup", donorSignup);
router.post("/donor-login", donorLogin);
router.get("/verify-token", verifyToken, verifyTokenStatus);
router.get("/donor/me", verifyToken, requireRole("donor"), getDonorMe);
router.patch("/donor/me/availability", verifyToken, requireRole("donor"), updateMyAvailability);
router.get("/search-donors", searchDonors);
router.get("/recommended-donors", getRecommendedDonors);
router.get("/admin-donors", verifyToken, requireRole("admin"), getAdminDonors);
router.patch("/donor/:id/availability", verifyToken, requireRole("admin"), updateDonorAvailabilityById);
router.patch("/donor-availability", updateDonorAvailability);
router.post("/emergency-request", createEmergencyRequest);
router.get("/emergency-requests", verifyToken, requireRole("admin"), getEmergencyRequests);
router.get("/admin-stats", verifyToken, requireRole("admin"), getAdminStats);
router.delete("/donor/:id", verifyToken, requireRole("admin"), deleteDonor);

module.exports = router;
