# JeevanDaan (जीवनदान)

**Every Drop Can Save a Life.**

JeevanDaan is a full-stack blood bank management platform connecting voluntary donors, verified blood banks (blood labs), hospitals, and administrators through real-time MongoDB-backed inventory, donation tracking, camp management, and blood request workflows.

---

## Features

- **Public Website**
  - Live Landing page powered by `/api/public/stats`, `/api/public/blood-availability`, and `/api/public/camps` (no hardcoded statistics)
  - Public **Blood Availability** directory (`/availability`) with blood group and city filters (zero private donor PII exposed)
  - Public **Upcoming Donation Camps** listing (`/camps`) excluding expired and cancelled camps
  - Validated **Contact Form** (`/contact`) persisted to MongoDB (`ContactMessage`)
  - **About** page (`/about`) with mission and role overview
- **Authentication & Role-Based Access Control**
  - Unified JWT authentication (`Donor`, `Hospital`, `Blood Lab`, `Admin`)
  - Facility registration enters `pending` state until verified by an administrator
  - Mass-assignment protection on registration, account activation checks, strict role middleware on backend and `ProtectedRoute` on frontend
  - Bcrypt password hashing with no double-hashing on password updates
- **Admin Portal (`/admin`)**
  - Real MongoDB overview KPIs (donors, hospitals, blood banks, available non-expired units, critical groups, pending approvals, request counts, recent activity)
  - Facility Verification queue (approve / reject with reason)
  - Full Facility & Donor directories with search, filters, pagination, and activate/deactivate controls
  - Donation Logs audit across facilities
  - Blood Camp monitoring with status management
  - Blood Inventory overview separating available vs. expired units across all 8 blood groups
- **Donor Portal (`/donor`)**
  - Personal dashboard, 90-day cooldown eligibility tracking (`isEligible`, `nextEligibleDate`, `remainingCooldownDays`), and donation history
  - Profile management with availability toggle and password update
  - Donation camp discovery, registration, and cancellation (duplicate registration prevented)
- **Hospital Portal (`/hospital`)**
  - Real-time hospital blood stock overview, low-stock and expiry alerts
  - Blood request creation (lab, blood group, units, urgency, required date, notes)
  - Request history with search, status filter, and cancel option for pending requests
  - Verified Donor directory and facility profile management
- **Blood Lab Portal (`/lab`)**
  - Dashboard with non-expired, reserved, expired units and request metrics
  - Expiry-tracked Blood Inventory add/remove with FEFO (First-Expired-First-Out) deduction
  - Incoming hospital blood request management (`accept` with atomic stock check & transfer, `reject` with reason)
  - Donor search & donation recording (enforces 90-day cooldown, updates stock and donor history)
  - Camp creation, editing, deletion, and status management (notifies registered donors on cancellation)
- **In-App Notifications**
  - Persisted in MongoDB (`/api/notifications`), accessible from the notification bell across all dashboards

---

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS 4, React Router 7, Axios, Lucide Icons, React Hot Toast
- **Backend:** Node.js (ESM), Express 5, MongoDB, Mongoose 8, JWT, bcryptjs, Swagger/OpenAPI

---

## Project Structure

```
JeevanDaan/
├── backend/
│   ├── config/          # Database config
│   ├── controllers/     # Auth, Admin, Donor, Hospital, Blood Lab, Facility, Public, Notifications
│   ├── middleware/      # Response wrapper helper
│   ├── middlewares/     # JWT auth & role-based access control
│   ├── models/          # Mongoose schemas (Donor, Facility, Admin, Blood, BloodRequest, BloodCamp, Notification, ContactMessage)
│   ├── openapi/         # Swagger docs (/api/doc)
│   ├── routes/          # Express route definitions
│   ├── tests/           # End-to-end API verification suite
│   ├── .env.example     # Safe environment variable template
│   └── server.js        # Express entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # Header, Footer, ProtectedRoute, DashboardLayout, UI components
│   │   ├── pages/       # Public, Auth, Admin, Donor, Hospital, Blood Lab pages
│   │   ├── utils/       # Centralized Axios client (api.js), auth helpers
│   │   └── App.jsx      # Router & Toaster setup
│   ├── .env.example
│   └── vite.config.js   # Dev proxy /api -> http://localhost:5000
└── package.json         # Root scripts (npm run dev)
```

---

## Prerequisites

- **Node.js** 18+
- **MongoDB** (Local MongoDB Community Server or MongoDB Atlas)

---

## Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:

```env
MONGO_URI=mongodb://127.0.0.1:27017/JeevanDaan
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5174
```

For **MongoDB Atlas**, set `MONGO_URI` to your Atlas connection string (`mongodb+srv://...`).

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`. Leave `VITE_API_URL` blank in local development to use Vite's `/api` proxy to `http://localhost:5000`.

---

## Running Locally (Windows PowerShell)

1. **Install dependencies** (from project root):
   ```powershell
   npm run install-all
   ```

2. **Start MongoDB** (if using local MongoDB and not running as a Windows service):
   ```powershell
   & "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath backend\data --port 27017 --bind_ip 127.0.0.1
   ```

3. **Seed Demo Accounts** (development only — safe to run once):
   ```powershell
   cd backend
   npm run seed-demo
   cd ..
   ```
   Optional realistic demo dataset (donors, facilities, camps, stock, requests, donations):
   ```powershell
   cd backend
   npm run seed-data
   cd ..
   ```

4. **Start Frontend + Backend together**:
   ```powershell
   npm run dev
   ```
   - **Frontend:** `http://localhost:5174`
   - **Backend API:** `http://localhost:5000`
   - **Health Check:** `http://localhost:5000/api/health`
   - **API Docs (Swagger):** `http://localhost:5000/api/doc`

### Demo Login Credentials (Local Development Only)

| Role | Email | Password | Dashboard |
|------|-------|----------|-----------|
| Admin | `admin@jeevandaan.demo` | `Admin@123456` | `/admin` |
| Donor | `donor@jeevandaan.demo` | `Donor@123456` | `/donor` |
| Hospital | `hospital@jeevandaan.demo` | `Hospital@123456` | `/hospital` |
| Blood Lab | `bloodlab@jeevandaan.demo` | `BloodLab@123456` | `/lab` |

See [DEMO_CREDENTIALS.md](./DEMO_CREDENTIALS.md) for details.

---

## Testing

- **Frontend production build:**
  ```powershell
  cd frontend
  npm run build
  ```
- **Backend API E2E Integration Suite** (run against a dedicated test server / test database):
  ```powershell
  cd backend
  $env:TEST_API_URL="http://127.0.0.1:5055"
  npm test
  ```

---

## Attribution & License

Originally based on the open-source Blood Bank Management System ([suraj-savle/blood-bank-management-system](https://github.com/suraj-savle/blood-bank-management-system)). Preserves the original [MIT License](./LICENSE).

### JeevanDaan Enhancements
- Rebranded UI and public pages for JeevanDaan (जीवनदान) — *Every Drop Can Save a Life.*
- Fixed HTTP status preservation bug in `responseHelper.js`
- Hardened authentication, role isolation, password update hashing, and mass-assignment protection
- Added real public stats, blood availability, camps, contact persistence, and in-app notifications
- Added FEFO expiry-aware blood inventory, atomic request fulfillment, donor camp registration, and admin status toggles
- Resolved frontend/backend response-shape mismatches across all four portals
