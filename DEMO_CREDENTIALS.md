# Demo Login Credentials

This document contains demo account credentials for testing all user roles in JeevanDaan.

## 📋 Available Roles

| Role | Email | Password | Dashboard URL |
|------|-------|----------|---------------|
| **Admin** | admin@jeevandaan.demo | Admin@123456 | `/admin` |
| **Donor** | donor@jeevandaan.demo | Donor@123456 | `/donor` |
| **Hospital** | hospital@jeevandaan.demo | Hospital@123456 | `/hospital` |
| **Blood Lab** | bloodlab@jeevandaan.demo | BloodLab@123456 | `/lab` |

## 🌐 Access URLs

After starting the development server, access the application at:

```
http://localhost:5174
```

### Role-specific URLs:
- **Admin**: `http://localhost:5174/login` → Admin Dashboard (`/admin`)
- **Donor**: `http://localhost:5174/login` → Donor Dashboard (`/donor`)
- **Hospital**: `http://localhost:5174/login` → Hospital Dashboard (`/hospital`)
- **Blood Lab**: `http://localhost:5174/login` → Blood Lab Dashboard (`/lab`)

## 🚀 Quick Setup

### 1. Seed Demo Accounts
Run the seed script to create all demo accounts:

```bash
cd backend
npm run seed-demo
```

### 2. Start Development Server
Start both frontend and backend with a single command:

```bash
# From project root
npm run dev
```

The server will be available at `http://localhost:5174`

### 3. Login
Navigate to the login page and enter your demo credentials.

## 💡 Features to Test

### Admin Dashboard
- View all users (donors, hospitals, blood labs)
- Approve/reject facility registrations
- View donation statistics
- Manage blood stock levels
- Generate reports

### Donor Features
- View personal profile
- Check donation history
- See donation eligibility status
- Request blood from hospitals

### Hospital Features
- View available blood stocks
- Request blood by type
- View donation records
- Track supply levels

### Blood Lab Features
- Register new donations
- Verify donor eligibility
- Update blood stock
- Manage inventory

## ⚠️ Note

These are demo accounts with intentionally simple passwords for local development only. Passwords are hashed with bcrypt before being saved to MongoDB (never stored in plaintext in the database). These credentials must be changed or disabled before production deployment. Do not commit demo credentials to public configuration.