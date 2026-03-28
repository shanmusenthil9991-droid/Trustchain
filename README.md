# 🔗 TrustChain — NGO Transparency Platform

Blockchain-powered donation platform with AI fraud detection, real-time tracking and community governance for NGOs across India.

---

## ⚡ Quick Start (5 minutes)

### Prerequisites
- [Node.js 18+](https://nodejs.org)
- [MongoDB Community](https://www.mongodb.com/try/download/community) — free local install

---

### Step 1 — Install MongoDB (if not installed)

**Windows:** Download from https://www.mongodb.com/try/download/community and install  
**Mac:**     `brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community`  
**Ubuntu:**  `sudo apt-get install -y mongodb && sudo systemctl start mongod`

---

### Step 2 — Install Backend

```bash
cd backend
npm install
```

The `.env` file is already configured for local development. No changes needed.

---

### Step 3 — Seed Demo Data

```bash
node utils/seedData.js
```

Creates: Admin + 6 NGOs (4 approved, 2 pending) + 6 donors + 12 donations + votes.

---

### Step 4 — Start Server

```bash
npm start
```

Then open **http://localhost:5000** — the backend serves the frontend automatically.

---

## 🔑 Login Credentials

| Role    | Email                          | Password     |
|---------|--------------------------------|--------------|
| Admin   | admin@trustchain.org           | Admin@123456 |
| Donor   | ravi@donor.com                 | Donor@123    |
| Donor   | karthik@donor.com              | Donor@123    |
| NGO     | educare@ngo.trustchain.org     | NGO@123456   |
| NGO     | anna@ngo.trustchain.org        | NGO@123456   |

---

## 🛠️ API Endpoints

| Feature              | Endpoint                            | Auth        |
|----------------------|-------------------------------------|-------------|
| Login                | POST /api/auth/login                | Public      |
| Register user        | POST /api/auth/register             | Public      |
| Register NGO         | POST /api/ngos/register             | NGO role    |
| Donate               | POST /api/donations                 | Logged in   |
| Admin dashboard      | GET  /api/admin/dashboard           | Admin only  |
| Approve/Reject NGO   | PUT  /api/admin/ngos/:id/verify     | Admin only  |
| All NGOs (admin)     | GET  /api/admin/ngos                | Admin only  |
| All users (admin)    | GET  /api/admin/users               | Admin only  |
| Flagged donations    | GET  /api/admin/donations?flagged=true | Admin    |
| Trust score          | GET  /api/ai/trust-score/:ngoId     | Public      |
| Voting               | GET/POST /api/voting                | Public/Auth |
| Live donation feed   | GET  /api/donations/live            | Public      |

---

## 🗂️ Structure

```
backend/
  server.js               Express + Socket.io
  .env                    Config (MONGO_URI, JWT_SECRET, etc.)
  package.json            Dependencies
  controllers/            Business logic per feature
  models/                 MongoDB schemas (User, NGO, Donation, Vote)
  routes/                 API routing
  middleware/             JWT auth, file upload
  services/               AI fraud engine, blockchain service
  utils/
    seedAdmin.js          Auto-creates admin on startup
    seedData.js           Full demo data seeder
frontend/public/
  index.html              Single-page app shell
  js/app.js               All UI logic + demo fallbacks
  js/api.js               API client (auto-detects backend URL)
  css/style.css           Styles
blockchain/
  contracts/TrustChain.sol  Solidity smart contract
```

---

## 🧪 Demo Mode (No MongoDB)

Open `frontend/public/index.html` directly — all pages show demo data automatically.
Real operations (approve NGOs, real donations, login) require the backend running.

---

## 🐳 Docker

```bash
docker-compose up --build
```

---

*Built with Node.js · Express · MongoDB · Socket.io · Solidity · Ethers.js*
