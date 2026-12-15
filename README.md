# Replate

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-1f5c3d)

**Surplus food, redirected.** Replate connects food donors — restaurants, bakeries and households — with verified NGOs that pick up surplus food and distribute it to people who need it, usually within hours.

## The problem

A large share of prepared food is discarded at the end of each service, while NGOs struggle to source meals consistently. The missing piece is coordination: surplus food has a safe window of only a few hours, and there is no shared channel where donors can announce it and NGOs can claim it in time.

## How it works

1. A **donor** lists surplus food with quantity, pickup address and a deadline.
2. A verified **NGO** browses open listings and claims one.
3. The NGO picks up the food and marks it **delivered**. Both sides keep a record.

## Features

| Role  | Capabilities |
|-------|--------------|
| Donor | Post and cancel listings, set pickup deadlines, view history |
| NGO   | Browse and filter open listings by city, claim pickups, mark deliveries |
| Admin | Platform stats, approve/revoke NGO accounts, view all activity |

## Tech stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (no frameworks)
- **Backend:** Node.js + Express REST API
- **Database:** MySQL (`mysql2` connection pool)
- **Auth:** JWT sessions, bcrypt password hashing

## Getting started

**Prerequisites:** Node.js 18+, MySQL 8+.

```bash
# 1. Clone the repository
git clone https://github.com/khdxsohee/Replate-Food-Platform.git
cd Replate-Food-Platform
npm install

# 2. Create the database
mysql -u root -p < database/schema.sql

# 3. Configure environment
cp .env.example .env
# Edit .env to add your DB credentials and a secure JWT_SECRET

# 4. (Optional) Load demo data
npm run seed

# 5. Run the application
npm start
# Server will start at http://localhost:5000
```

### Demo accounts (after seeding)

| Email               | Role             | Password    |
|---------------------|------------------|-------------|
| admin@replate.dev   | Admin            | password123 |
| donor@replate.dev   | Donor            | password123 |
| ngo@replate.dev     | NGO (Approved)   | password123 |
| pending@replate.dev | NGO (Unapproved) | password123 |

## API overview

| Method | Endpoint                     | Access | Purpose |
|--------|------------------------------|--------|---------|
| POST   | `/api/auth/register`         | public | Create donor/NGO account |
| POST   | `/api/auth/login`            | public | Sign in |
| GET    | `/api/auth/me`               | any    | Current user |
| GET    | `/api/donations`             | any    | Role-aware listing |
| POST   | `/api/donations`             | donor  | Create listing |
| POST   | `/api/donations/:id/claim`   | ngo    | Claim an open listing |
| POST   | `/api/donations/:id/complete`| ngo    | Mark delivered |
| POST   | `/api/donations/:id/cancel`  | donor  | Cancel own open listing |
| GET    | `/api/admin/stats`           | admin  | Platform statistics |
| GET    | `/api/admin/users`           | admin  | All users |
| PUT    | `/api/admin/users/:id/approve`| admin | Approve/revoke NGO |

## Project structure

```text
Replate-Food-Platform/
├── database/
│   └── schema.sql        # Tables and indexes
├── server/               # Express API
│   ├── server.js         # App entry, static hosting, public stats
│   ├── db.js             # MySQL connection pool
│   ├── auth.js           # JWT middleware
│   ├── seed.js           # Demo data generator
│   └── routes/           # auth, donations, admin
└── public/               # Static frontend
    ├── index.html        # Landing page
    ├── login.html        # Sign in
    ├── register.html     # Sign up (donor / NGO)
    ├── dashboard.html    # Role-aware dashboard
    ├── css/
    │   └── style.css
    └── js/
        ├── home.js
        ├── auth.js
        └── dashboard.js
```

## License

This project is licensed under the MIT License.
```

### GitHub par push karne ka final tarika:

Agar tum ne locally code likhna shuru kar diya hai, toh terminal mein yeh run karna:

```bash
git init
git add .
git commit -m "Initial commit: Replate Food Platform"
git branch -M main
git remote add origin https://github.com/khdxsohee/Replate-Food-Platform.git
git push -u origin main
```
