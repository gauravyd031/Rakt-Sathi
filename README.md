# AI-Based Blood Donor Finder System

A simple full-stack web application to help users quickly find suitable blood donors in emergency situations.

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js + Express.js
- Database: MongoDB
- Browser support: Chrome, Edge, Firefox

## Project Structure

```text
blood-donor-finder
 ├── frontend
 │   ├── index.html
 │   ├── register.html
 │   ├── search.html
 │   ├── recommended.html
 │   ├── admin.html
 │   ├── about.html
 │   ├── contact.html
 │   ├── style.css
 │   └── script.js
 │
 ├── backend
 │   ├── server.js
 │   ├── routes
 │   │   └── donorRoutes.js
 │   ├── models
 │   │   └── Donor.js
 │   └── controllers
 │       └── donorController.js
```

## Core Features

1. Donor registration with fields:
   - Name
   - Blood Group
   - City
   - Phone Number
   - Availability Status
   - Last Donation Date
2. Search blood donors by blood group and city
3. Blood compatibility fallback when exact blood group is not available
4. AI-based donor recommendation (Top 3)
5. Emergency blood request feature
6. Admin dashboard to view/delete donors, availability update, and statistics
7. Multi-page frontend with navigation bar and responsive mobile UI
8. Admin login page with JWT authentication
9. Donor signup/login with authenticated profile and self availability update

## AI Recommendation Logic (Rule-Based)

The app uses a simple scoring formula:

```js
score = bloodMatchScore + distanceScore + availabilityScore;
```

- Blood match score: Exact blood group match gets high score
- Distance score: Lower distance gives higher score
- Availability score: More days since last donation gives better score

## Backend API Endpoints

- `POST /register-donor`
- `GET /search-donors?bloodGroup=A+&city=Delhi&availability=Available`
- `GET /recommended-donors?bloodGroup=A+&city=Delhi&availability=Available`
- `PATCH /donor/:id/availability`
- `PATCH /donor-availability`
- `POST /login`
- `GET /verify-token`
- `POST /donor-signup`
- `POST /donor-login`
- `GET /donor/me`
- `PATCH /donor/me/availability`
- `POST /emergency-request`
- `GET /emergency-requests`
- `GET /admin-stats`
- `DELETE /donor/:id`

## Authentication Setup

Set these in backend `.env`:

```env
ADMIN_EMAIL=admin@blood.com
ADMIN_PASSWORD=Admin@123
JWT_SECRET=replace_with_long_random_secret
```

Use [frontend/login.html](frontend/login.html) to sign in.

## MongoDB Schema

```js
Donor {
  name: String,
  bloodGroup: String,
  city: String,
  phone: String,
  lastDonationDate: Date
}
```

## Run Locally

### 1) Backend setup

1. Go to backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` file (copy from `.env.example`) and add your MongoDB Atlas URL:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   ```
4. Start backend:
   ```bash
   npm start
   ```

### 2) Frontend setup

Open the `frontend/index.html` file in browser (or run with a simple local static server).

> Note: In `frontend/script.js`, `API_BASE_URL` is set to `http://localhost:5000`.

## Deployment Guide (Step-by-Step)

## A) Database Deployment (MongoDB Atlas)

1. Create account on MongoDB Atlas.
2. Create a new cluster.
3. Create database user and password.
4. Add IP access (`0.0.0.0/0` for quick testing, or secure IP list).
5. Get connection string from Atlas and use it as `MONGO_URI` in backend environment variables.

## B) Backend Deployment (Render or Railway)

### Option 1: Render

1. Push project to GitHub.
2. Go to Render and create **New Web Service**.
3. Connect GitHub repository.
4. Set root directory to `backend`.
5. Build command: `npm install`
6. Start command: `npm start`
7. Add environment variable:
   - `MONGO_URI` = your Atlas connection string
   - `PORT` = `5000` (optional on Render)
8. Deploy and copy generated backend URL.

### Option 2: Railway

1. Push project to GitHub.
2. Create new project in Railway from GitHub repo.
3. Select `backend` folder as service root.
4. Add environment variable `MONGO_URI`.
5. Deploy and copy generated backend URL.

## C) Frontend Deployment (Netlify or Vercel)

Before deploying frontend, update `API_BASE_URL` in `frontend/script.js` to deployed backend URL.

### Option 1: Netlify

1. Create a new site from GitHub.
2. Set publish directory to `frontend`.
3. Deploy site.

### Option 2: Vercel

1. Import GitHub repository.
2. Set root/output directory to `frontend`.
3. Deploy site.

## Notes

- Keep frontend and backend URLs in sync.
- Enable CORS in backend (already added).
- This project uses beginner-friendly code with comments and simple UI.
