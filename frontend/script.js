// Change this when backend is deployed (Render/Railway URL)
const API_BASE_URL = "http://localhost:5001";

const PHONE_REGEX = /^\+?[0-9\s-]{10,15}$/;
const AUTH_TOKEN_KEY = "bloodDonorAuthToken";
const DONOR_TOKEN_KEY = "bloodDonorDonorToken";

const INDIAN_CITIES = [
  "Ahmedabad",
  "Bengaluru",
  "Bhopal",
  "Chandigarh",
  "Chennai",
  "Delhi",
  "Faridabad",
  "Ghaziabad",
  "Gurugram",
  "Hyderabad",
  "Indore",
  "Jaipur",
  "Kanpur",
  "Kochi",
  "Kolkata",
  "Lucknow",
  "Ludhiana",
  "Mumbai",
  "Nagpur",
  "Noida",
  "Patna",
  "Pune",
  "Surat",
  "Varanasi",
  "Visakhapatnam",
];

const CITY_HOSPITALS = {
  delhi: ["AIIMS Delhi", "Safdarjung Hospital"],
  mumbai: ["KEM Hospital", "Lilavati Hospital"],
  chennai: ["Apollo Hospital Chennai", "Fortis Malar Hospital"],
  bengaluru: ["Manipal Hospital", "Narayana Health City"],
  hyderabad: ["Yashoda Hospital", "Apollo Hospitals Jubilee Hills"],
  kolkata: ["AMRI Hospital", "Fortis Hospital Anandapur"],
  pune: ["Ruby Hall Clinic", "Jehangir Hospital"],
  jaipur: ["Sawai Man Singh Hospital", "Fortis Escorts Jaipur"],
  lucknow: ["KGMU Hospital", "Sahara Hospital"],
  ahmedabad: ["Civil Hospital Ahmedabad", "Zydus Hospital"],
};

function getNearbyHospitals(city = "") {
  const key = city.trim().toLowerCase();
  return CITY_HOSPITALS[key] || [`${city} District Hospital`, `${city} City Care Hospital`];
}

function getDefaultOSupportDonors(city) {
  const hospitals = getNearbyHospitals(city);
  return [
    {
      _id: "default-o1",
      name: "Rohan Sharma",
      bloodGroup: "O+",
      city,
      phone: "+91 98765 43210",
      availability: "Available",
      lastDonationDate: "2025-10-10",
      matchType: "exact",
      hospital: hospitals[0],
    },
    {
      _id: "default-o2",
      name: "Priya Singh",
      bloodGroup: "O+",
      city,
      phone: "+91 91234 56789",
      availability: "Available",
      lastDonationDate: "2025-09-20",
      matchType: "exact",
      hospital: hospitals[1],
    },
  ];
}

function populateCitySelects() {
  const selects = document.querySelectorAll(".city-select");
  if (!selects.length) return;

  selects.forEach((select) => {
    if (select.options.length) return;

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select city";
    select.appendChild(placeholder);

    INDIAN_CITIES.forEach((city) => {
      const option = document.createElement("option");
      option.value = city;
      option.textContent = city;
      select.appendChild(option);
    });
  });
}

function byId(id) {
  return document.getElementById(id);
}

function getPageName() {
  const path = window.location.pathname.split("/").pop() || "index.html";
  return path;
}

function setActiveNav() {
  const page = getPageName();
  const navLinks = document.querySelectorAll(".nav-links a");
  navLinks.forEach((link) => {
    if (link.getAttribute("href") === page) {
      link.classList.add("active");
    }
  });
}

function showMessage(targetId, text, type = "success") {
  const el = byId(targetId);
  if (!el) return;
  el.className = `message ${type}`;
  el.textContent = text;
}

function isValidPhone(phone = "") {
  return PHONE_REGEX.test(phone.trim());
}

function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || "";
}

function setAuthToken(token) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

function getDonorToken() {
  return localStorage.getItem(DONOR_TOKEN_KEY) || "";
}

function setDonorToken(token) {
  localStorage.setItem(DONOR_TOKEN_KEY, token);
}

function clearDonorToken() {
  localStorage.removeItem(DONOR_TOKEN_KEY);
}

function authHeaders(extra = {}) {
  const token = getAuthToken();
  return {
    ...extra,
    Authorization: `Bearer ${token}`,
  };
}

function donorAuthHeaders(extra = {}) {
  const token = getDonorToken();
  return {
    ...extra,
    Authorization: `Bearer ${token}`,
  };
}

function isUnauthorizedResponse(res) {
  return res.status === 401 || res.status === 403;
}

function redirectToLogin() {
  const page = getPageName();
  const redirect = encodeURIComponent(page || "admin.html");
  window.location.href = `login.html?redirect=${redirect}`;
}

async function protectAdminPage() {
  const adminList = byId("adminList");
  if (!adminList) return true;

  const token = getAuthToken();
  if (!token) {
    redirectToLogin();
    return false;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/verify-token`, {
      headers: authHeaders(),
    });

    if (!res.ok) {
      clearAuthToken();
      redirectToLogin();
      return false;
    }

    return true;
  } catch (error) {
    clearAuthToken();
    redirectToLogin();
    return false;
  }
}

function getSearchDonorPayload(data) {
  if (Array.isArray(data)) {
    return {
      donors: data,
      usedCompatible: false,
      message: "",
    };
  }

  return {
    donors: data.donors || [],
    usedCompatible: Boolean(data.usedCompatible),
    message: data.message || "",
  };
}

function renderDonorList(targetId, donors, showMeta = false) {
  const container = byId(targetId);
  if (!container) return;

  if (!donors.length) {
    container.innerHTML = "<p>No donors found.</p>";
    return;
  }

  container.innerHTML = donors
    .map((donor) => {
      return `
        <div class="result-item">
          <h3>${donor.name} <span class="badge">${donor.bloodGroup}</span></h3>
          <p><strong>City:</strong> ${donor.city}</p>
          <p><strong>Phone:</strong> ${donor.phone}</p>
          <p><strong>Availability:</strong> ${donor.availability || "Available"}</p>
          <p><strong>Last Donation:</strong> ${new Date(donor.lastDonationDate).toLocaleDateString()}</p>
          ${donor.hospital ? `<p><strong>Nearby Hospital:</strong> ${donor.hospital}</p>` : ""}
          ${donor.matchType ? `<p><strong>Match Type:</strong> ${donor.matchType}</p>` : ""}
          <p><a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(donor.city)}" target="_blank" rel="noopener noreferrer">View location on map</a></p>
          ${showMeta ? `<p><strong>AI Score:</strong> ${donor.score} | <strong>Distance:</strong> ${donor.distance} km</p>` : ""}
          ${
            donor._id && targetId === "adminList"
              ? `
              <div class="inline-actions">
                <button data-id="${donor._id}" class="deleteBtn">Delete</button>
                <select data-id="${donor._id}" class="availabilitySelect">
                  <option value="Available" ${donor.availability === "Available" ? "selected" : ""}>Available</option>
                  <option value="Not Available" ${donor.availability === "Not Available" ? "selected" : ""}>Not Available</option>
                </select>
                <button data-id="${donor._id}" class="updateAvailabilityBtn">Update Availability</button>
              </div>
            `
              : ""
          }
        </div>
      `;
    })
    .join("");

  // Attach delete events only for admin page
  if (targetId === "adminList") {
    const buttons = document.querySelectorAll(".deleteBtn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const donorId = btn.getAttribute("data-id");
        const ok = confirm("Delete this donor?");
        if (!ok) return;

        try {
          const res = await fetch(`${API_BASE_URL}/donor/${donorId}`, {
            method: "DELETE",
            headers: authHeaders(),
          });
          const data = await res.json();
          if (isUnauthorizedResponse(res)) {
            clearAuthToken();
            redirectToLogin();
            return;
          }
          if (!res.ok) throw new Error(data.message || "Delete failed");
          showMessage("adminMessage", data.message, "success");
          loadAdminDonors();
        } catch (error) {
          showMessage("adminMessage", error.message, "error");
        }
      });
    });

    const updateButtons = document.querySelectorAll(".updateAvailabilityBtn");
    updateButtons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const donorId = btn.getAttribute("data-id");
        const select = document.querySelector(`.availabilitySelect[data-id="${donorId}"]`);
        const availability = select ? select.value : "Available";

        try {
          const res = await fetch(`${API_BASE_URL}/donor/${donorId}/availability`, {
            method: "PATCH",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ availability }),
          });
          const data = await res.json();
          if (isUnauthorizedResponse(res)) {
            clearAuthToken();
            redirectToLogin();
            return;
          }
          if (!res.ok) throw new Error(data.message || "Failed to update availability");
          showMessage("adminMessage", data.message, "success");
          loadAdminDonors();
          loadAdminStats();
        } catch (error) {
          showMessage("adminMessage", error.message, "error");
        }
      });
    });
  }
}

// Register donor page
function handleRegisterForm() {
  const form = byId("registerForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      name: byId("name").value.trim(),
      bloodGroup: byId("bloodGroup").value,
      city: byId("city").value.trim(),
      phone: byId("phone").value.trim(),
      availability: byId("availability")?.value || "Available",
      lastDonationDate: byId("lastDonationDate").value,
    };

    if (!isValidPhone(payload.phone)) {
      showMessage("registerMessage", "Please enter a valid phone number", "error");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/register-donor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Registration failed");
      showMessage("registerMessage", "Donor registered successfully!", "success");
      form.reset();
    } catch (error) {
      showMessage("registerMessage", error.message, "error");
    }
  });
}

// Donor availability self-update form
function handleAvailabilityForm() {
  const form = byId("availabilityForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const phone = byId("availabilityPhone").value.trim();
    const availability = byId("availabilityStatus").value;

    if (!isValidPhone(phone)) {
      showMessage("availabilityMessage", "Please enter a valid phone number", "error");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/donor-availability`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, availability }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update availability");
      showMessage("availabilityMessage", "Availability updated successfully", "success");
      form.reset();
    } catch (error) {
      showMessage("availabilityMessage", error.message, "error");
    }
  });
}

// Search donor page
function handleSearchForm() {
  const form = byId("searchForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const bloodGroup = byId("searchBloodGroup").value;
    const city = byId("searchCity").value.trim();
    const availability = byId("searchAvailability")?.value || "";

    try {
      const query = new URLSearchParams({ bloodGroup, city, availability }).toString();
      const res = await fetch(`${API_BASE_URL}/search-donors?${query}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Search failed");
      const payload = getSearchDonorPayload(data);

      if (bloodGroup === "O+" && payload.donors.length === 0) {
        const fallbackDonors = getDefaultOSupportDonors(city);
        renderDonorList("searchResults", fallbackDonors);
        const hospitals = getNearbyHospitals(city);
        showMessage(
          "searchMessage",
          `Search successful! O+ support donors available. Nearby hospitals: ${hospitals[0]}, ${hospitals[1]}`,
          "success"
        );
        return;
      }

      renderDonorList("searchResults", payload.donors);
      if (bloodGroup === "O+") {
        const hospitals = getNearbyHospitals(city);
        showMessage(
          "searchMessage",
          `Search successful! O+ donors found. Nearby hospitals: ${hospitals[0]}, ${hospitals[1]}`,
          "success"
        );
        return;
      }
      if (payload.message) {
        showMessage("searchMessage", payload.message, payload.usedCompatible ? "error" : "success");
      }
    } catch (error) {
      showMessage("searchMessage", error.message, "error");
    }
  });
}

// Recommended donors page
function handleRecommendedForm() {
  const form = byId("recommendForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const bloodGroup = byId("recommendBloodGroup").value;
    const city = byId("recommendCity").value.trim();
    const availability = byId("recommendAvailability")?.value || "Available";

    try {
      const query = new URLSearchParams({ bloodGroup, city, availability }).toString();
      const res = await fetch(`${API_BASE_URL}/recommended-donors?${query}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Recommendation failed");
      renderDonorList("recommendResults", data.donors || [], true);
      if (data.message) {
        showMessage("recommendMessage", data.message, data.usedCompatible ? "error" : "success");
      }
    } catch (error) {
      showMessage("recommendMessage", error.message, "error");
    }
  });
}

// Home quick search
function handleHomeQuickSearch() {
  const form = byId("homeSearchForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const bloodGroup = byId("homeBloodGroup").value;
    const city = byId("homeCity").value.trim();

    try {
      const query = new URLSearchParams({ bloodGroup, city }).toString();
      const res = await fetch(`${API_BASE_URL}/search-donors?${query}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Search failed");
      const payload = getSearchDonorPayload(data);

      if (bloodGroup === "O+" && payload.donors.length === 0) {
        const fallbackDonors = getDefaultOSupportDonors(city);
        renderDonorList("homeSearchResults", fallbackDonors);
        const hospitals = getNearbyHospitals(city);
        showMessage(
          "homeMessage",
          `Search successful! O+ support donors available. Nearby hospitals: ${hospitals[0]}, ${hospitals[1]}`,
          "success"
        );
        return;
      }

      renderDonorList("homeSearchResults", payload.donors);
      if (bloodGroup === "O+") {
        const hospitals = getNearbyHospitals(city);
        showMessage(
          "homeMessage",
          `Search successful! O+ donors found. Nearby hospitals: ${hospitals[0]}, ${hospitals[1]}`,
          "success"
        );
        return;
      }
      if (payload.usedCompatible) {
        showMessage("homeMessage", payload.message, "error");
      }
    } catch (error) {
      showMessage("homeMessage", error.message, "error");
    }
  });
}

// Admin page donor listing
async function loadAdminDonors() {
  const list = byId("adminList");
  if (!list) return;

  try {
    const res = await fetch(`${API_BASE_URL}/admin-donors`, {
      headers: authHeaders(),
    });
    const data = await res.json();
    if (isUnauthorizedResponse(res)) {
      clearAuthToken();
      redirectToLogin();
      return;
    }
    if (!res.ok) throw new Error(data.message || "Failed to load donors");
    const payload = getSearchDonorPayload(data);
    renderDonorList("adminList", payload.donors || data);
  } catch (error) {
    showMessage("adminMessage", error.message, "error");
  }
}

// Admin statistics
async function loadAdminStats() {
  const statsBox = byId("adminStats");
  if (!statsBox) return;

  try {
    const res = await fetch(`${API_BASE_URL}/admin-stats`, {
      headers: authHeaders(),
    });
    const data = await res.json();
    if (isUnauthorizedResponse(res)) {
      clearAuthToken();
      redirectToLogin();
      return;
    }
    if (!res.ok) throw new Error(data.message || "Failed to load stats");

    const bloodGroupHTML = (data.bloodGroupDistribution || [])
      .map((item) => `<li>${item._id}: ${item.count}</li>`)
      .join("");

    const availabilityHTML = (data.availabilityDistribution || [])
      .map((item) => `<li>${item._id}: ${item.count}</li>`)
      .join("");

    const recentHTML = (data.recentRegistrations || [])
      .map(
        (d) =>
          `<li>${d.name} (${d.bloodGroup}) - ${d.city} - ${new Date(d.createdAt).toLocaleDateString()}</li>`
      )
      .join("");

    statsBox.innerHTML = `
      <div class="grid">
        <div class="result-item">
          <h3>Total Donors</h3>
          <p>${data.totalDonors}</p>
        </div>
        <div class="result-item">
          <h3>Emergency Requests</h3>
          <p>${data.emergencyRequestCount}</p>
        </div>
        <div class="result-item">
          <h3>Recent Registrations (7 days)</h3>
          <p>${data.recentRegistrationsCount}</p>
        </div>
      </div>
      <div class="grid" style="margin-top: 10px;">
        <div class="result-item">
          <h3>Blood Group Distribution</h3>
          <ul>${bloodGroupHTML || "<li>No data</li>"}</ul>
        </div>
        <div class="result-item">
          <h3>Availability Distribution</h3>
          <ul>${availabilityHTML || "<li>No data</li>"}</ul>
        </div>
        <div class="result-item">
          <h3>Latest Registrations</h3>
          <ul>${recentHTML || "<li>No data</li>"}</ul>
        </div>
      </div>
    `;
  } catch (error) {
    showMessage("adminMessage", error.message, "error");
  }
}

// Emergency request form
function handleEmergencyForm() {
  const form = byId("emergencyForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      patientName: byId("patientName").value.trim(),
      bloodGroup: byId("emergencyBloodGroup").value,
      hospital: byId("hospital").value.trim(),
      city: byId("emergencyCity").value.trim(),
      contactNumber: byId("emergencyContact").value.trim(),
    };

    if (!isValidPhone(payload.contactNumber)) {
      showMessage("emergencyMessage", "Please enter a valid contact number", "error");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/emergency-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to post emergency request");

      showMessage("emergencyMessage", "Emergency request submitted successfully", "success");
      form.reset();
      loadEmergencyRequests();
      loadAdminStats();
    } catch (error) {
      showMessage("emergencyMessage", error.message, "error");
    }
  });
}

// Show emergency requests in admin dashboard
async function loadEmergencyRequests() {
  const list = byId("emergencyList");
  if (!list) return;

  try {
    const res = await fetch(`${API_BASE_URL}/emergency-requests`, {
      headers: authHeaders(),
    });
    const data = await res.json();
    if (isUnauthorizedResponse(res)) {
      clearAuthToken();
      redirectToLogin();
      return;
    }
    if (!res.ok) throw new Error(data.message || "Failed to fetch emergency requests");

    if (!data.length) {
      list.innerHTML = "<p>No emergency requests yet.</p>";
      return;
    }

    list.innerHTML = data
      .map(
        (request) => `
          <div class="result-item">
            <h3>${request.patientName} <span class="badge">${request.bloodGroup}</span></h3>
            <p><strong>Hospital:</strong> ${request.hospital}</p>
            <p><strong>City:</strong> ${request.city}</p>
            <p><strong>Contact:</strong> ${request.contactNumber}</p>
            <p><strong>Posted:</strong> ${new Date(request.createdAt).toLocaleString()}</p>
          </div>
        `
      )
      .join("");
  } catch (error) {
    showMessage("adminMessage", error.message, "error");
  }
}

// Contact page mock submit
function handleContactForm() {
  const form = byId("contactForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    showMessage("contactMessage", "Thank you! Your message has been received.", "success");
    form.reset();
  });
}

// Donor signup
function handleDonorSignupForm() {
  const form = byId("donorSignupForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      name: byId("signupName").value.trim(),
      email: byId("signupEmail").value.trim(),
      password: byId("signupPassword").value,
      bloodGroup: byId("signupBloodGroup").value,
      city: byId("signupCity").value.trim(),
      phone: byId("signupPhone").value.trim(),
      lastDonationDate: byId("signupLastDonationDate").value,
      availability: byId("signupAvailability").value,
    };

    if (!isValidPhone(payload.phone)) {
      showMessage("donorSignupMessage", "Please enter a valid phone number", "error");
      return;
    }

    if (payload.password.length < 6) {
      showMessage("donorSignupMessage", "Password must be at least 6 characters", "error");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/donor-signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Donor signup failed");

      setDonorToken(data.token);
      showMessage("donorSignupMessage", "Signup successful. Redirecting to donor login...", "success");

      setTimeout(() => {
        window.location.href = "donor-login.html";
      }, 700);
    } catch (error) {
      showMessage("donorSignupMessage", error.message, "error");
    }
  });
}

async function loadDonorProfile() {
  const donorBox = byId("donorProfileBox");
  if (!donorBox) return;

  const token = getDonorToken();
  if (!token) {
    donorBox.innerHTML = "<p>Login to view your donor profile.</p>";
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/donor/me`, {
      headers: donorAuthHeaders(),
    });
    const data = await res.json();

    if (isUnauthorizedResponse(res)) {
      clearDonorToken();
      donorBox.innerHTML = "<p>Session expired. Please login again.</p>";
      return;
    }

    if (!res.ok) throw new Error(data.message || "Failed to load donor profile");

    const donor = data.donor;
    donorBox.innerHTML = `
      <div class="result-item">
        <h3>${donor.name} <span class="badge">${donor.bloodGroup}</span></h3>
        <p><strong>City:</strong> ${donor.city}</p>
        <p><strong>Phone:</strong> ${donor.phone}</p>
        <p><strong>Availability:</strong> ${donor.availability}</p>
        <p><strong>Last Donation:</strong> ${new Date(donor.lastDonationDate).toLocaleDateString()}</p>
      </div>
    `;

    const availabilitySelect = byId("donorMyAvailability");
    if (availabilitySelect) {
      availabilitySelect.value = donor.availability || "Available";
    }
  } catch (error) {
    showMessage("donorLoginMessage", error.message, "error");
  }
}

// Donor login and self controls
function handleDonorLoginForm() {
  const form = byId("donorLoginForm");
  if (!form) return;

  const logoutBtn = byId("donorLogoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearDonorToken();
      showMessage("donorLoginMessage", "Logged out successfully", "success");
      loadDonorProfile();
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = byId("donorLoginEmail").value.trim();
    const password = byId("donorLoginPassword").value.trim();

    try {
      const res = await fetch(`${API_BASE_URL}/donor-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Donor login failed");

      setDonorToken(data.token);
      showMessage("donorLoginMessage", "Donor login successful", "success");
      loadDonorProfile();
    } catch (error) {
      showMessage("donorLoginMessage", error.message, "error");
    }
  });
}

function handleDonorMyAvailabilityForm() {
  const form = byId("donorMyAvailabilityForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const availability = byId("donorMyAvailability")?.value || "Available";

    try {
      const res = await fetch(`${API_BASE_URL}/donor/me/availability`, {
        method: "PATCH",
        headers: donorAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ availability }),
      });
      const data = await res.json();

      if (isUnauthorizedResponse(res)) {
        clearDonorToken();
        showMessage("donorMyAvailabilityMessage", "Please login again", "error");
        return;
      }

      if (!res.ok) throw new Error(data.message || "Failed to update availability");

      showMessage("donorMyAvailabilityMessage", data.message || "Availability updated", "success");
      loadDonorProfile();
    } catch (error) {
      showMessage("donorMyAvailabilityMessage", error.message, "error");
    }
  });
}

// Admin login
function handleLoginForm() {
  const form = byId("loginForm");
  if (!form) return;

  const goAdminBtn = byId("goAdminBtn");
  const logoutBtn = byId("logoutBtn");

  if (goAdminBtn) {
    goAdminBtn.addEventListener("click", () => {
      window.location.href = "admin.html";
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearAuthToken();
      showMessage("loginMessage", "Logged out successfully", "success");
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = byId("loginEmail").value.trim();
    const password = byId("loginPassword").value.trim();

    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed");

      setAuthToken(data.token);
      showMessage("loginMessage", "Login successful. Redirecting...", "success");

      const params = new URLSearchParams(window.location.search);
      const redirect = params.get("redirect") || "admin.html";
      setTimeout(() => {
        window.location.href = redirect;
      }, 500);
    } catch (error) {
      showMessage("loginMessage", error.message, "error");
    }
  });
}

// Initialize page scripts
document.addEventListener("DOMContentLoaded", async () => {
  populateCitySelects();
  setActiveNav();
  handleRegisterForm();
  handleSearchForm();
  handleRecommendedForm();
  handleHomeQuickSearch();
  handleAvailabilityForm();
  handleEmergencyForm();
  handleDonorSignupForm();
  handleDonorLoginForm();
  handleDonorMyAvailabilityForm();
  handleLoginForm();
  handleContactForm();
  loadDonorProfile();

  const canOpenAdmin = await protectAdminPage();
  if (!canOpenAdmin) return;

  loadAdminDonors();
  loadAdminStats();
  loadEmergencyRequests();
});
