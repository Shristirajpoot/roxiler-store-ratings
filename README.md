# StoreRate — Store Ratings & Reviews Platform

Full-stack web application built for the **Roxiler Systems FullStack Intern Coding Challenge**.

## Tech Stack

- **Backend**: Node.js + Express.js (modular layered architecture, JWT authentication, bcryptjs password hashing, Helmet, CORS)
- **Database**: PostgreSQL (3NF relational schema with `CHECK` constraints, foreign keys, `UNIQUE (user_id, store_id)`, indexes, and `updated_at` triggers). Also supports embedded PostgreSQL (`@electric-sql/pglite`) for zero-config local demos and automated integration tests.
- **Frontend**: React.js (Vite, React Router v6, Lucide icons, custom responsive CSS design system)

---

## Features by Role

### 1. Single Authentication System
- Unified `/login` page for **System Administrator**, **Normal User**, and **Store Owner**.
- Role-based routing and protected routes on both frontend and backend (JWT + RBAC middleware).
- Public `/signup` registration page for Normal Users.
- Authenticated password update flow with live password rule validation.

### 2. System Administrator (`/admin`)
- **Dashboard Metrics**: Total Users, Total Stores, and Total Submitted Ratings.
- **Manage Stores**: Add new stores (with optional Store Owner assignment), view Name, Email, Address, and Average Rating.
- **Manage Users**: Add new Normal Users, System Administrators, and Store Owners; view Name, Email, Address, and Role.
- **User Details Modal**: Click any user to view full details; for **Store Owners**, displays their overall Store Rating and per-store ratings breakdown.
- **Filtering & Sorting**: Filter all listings by Name, Email, Address, and Role; ascending/descending sorting on all key columns.

### 3. Normal User (`/stores`)
- Sign up, log in, update password, and log out.
- Browse all registered stores with Store Name, Address, Overall Rating, and User's Submitted Rating.
- Search/filter stores by **Name** and **Address**, and sort by Name, Address, Overall Rating, or Your Rating.
- Submit a new rating (1–5 stars) or modify an existing submitted rating.

### 4. Store Owner (`/owner`)
- Log in, update password, and log out.
- View overall **Average Rating**, total ratings received, and 5-star rating distribution.
- View, filter, and sort the list of users who submitted ratings for their store(s).

---

## Form Validations (Client-Side, Server-Side & Database Constraints)

| Field | Rule |
| --- | --- |
| **Name** | 20 to 60 characters |
| **Address** | Max 400 characters |
| **Password** | 8 to 16 characters, at least 1 uppercase letter, at least 1 special character |
| **Email** | Standard RFC email validation, normalized lowercase, unique |
| **Rating** | Integer between 1 and 5 |

---

## Database Schema (PostgreSQL)

```
users (id, name, email [UNIQUE], password_hash, address, role, created_at, updated_at)
  │
  ├──< stores (id, name, email [UNIQUE], address, owner_id [FK -> users.id], created_at, updated_at)
  │       │
  └──< ratings (id, user_id [FK -> users.id], store_id [FK -> stores.id], rating [1..5], created_at, updated_at)
          └── UNIQUE (user_id, store_id)
```

Full DDL is located in [`backend/src/db/schema.sql`](backend/src/db/schema.sql).

---

## Quick Start

### Option A: Standard PostgreSQL (Docker Compose or Local Postgres)

1. **Start PostgreSQL** (via Docker Compose or your local PostgreSQL instance):
   ```bash
   docker compose up -d
   ```

2. **Configure Backend Environment**:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Update `DATABASE_URL` / `PG*` values in `backend/.env` if using a local PostgreSQL server.

3. **Install Dependencies**:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

4. **Initialize Schema & Seed Demo Data**:
   ```bash
   npm --prefix backend run db:init
   npm --prefix backend run db:seed
   ```

5. **Run Backend & Frontend**:
   ```bash
   # Terminal 1 (API on http://localhost:5000)
   npm --prefix backend run dev

   # Terminal 2 (React UI on http://localhost:5173)
   npm --prefix frontend run dev
   ```

### Option B: Zero-Config Local Demo (Embedded PostgreSQL via PGlite)

If you want to run the app immediately without installing PostgreSQL or Docker, set `DB_DRIVER=pglite` and `AUTO_SEED=true` in `backend/.env`:
```env
PORT=5000
JWT_SECRET=local_demo_secret
DB_DRIVER=pglite
AUTO_SEED=true
```
Then run `npm --prefix backend run dev` and `npm --prefix frontend run dev`.

---

## Seeded Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **System Administrator** | `admin@roxiler.com` | `Admin@123` |
| **Store Owner** | `owner.artisan@roxiler.com` | `Owner@123` |
| **Store Owner** | `owner.techhub@roxiler.com` | `Owner@123` |
| **Normal User** | `priya.user@roxiler.com` | `User@1234` |
| **Normal User** | `siddharth.user@roxiler.com` | `User@1234` |

---

## Running Automated Tests

The backend includes an end-to-end integration test suite covering auth, form validations, RBAC, admin CRUD/filters/sorting, store ratings upsert, and store owner dashboard:

```bash
npm --prefix backend test
```

---

## API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Register a new Normal User |
| `POST` | `/api/auth/login` | Public | Single login for all roles |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `PATCH` | `/api/auth/password` | Authenticated | Update password |
| `GET` | `/api/admin/dashboard` | System Admin | Totals for users, stores, ratings |
| `GET` | `/api/admin/users` | System Admin | List/filter/sort users |
| `GET` | `/api/admin/users/:id` | System Admin | User details (+ Store Owner rating) |
| `POST` | `/api/admin/users` | System Admin | Add new user (any role) |
| `GET` | `/api/admin/stores` | System Admin | List/filter/sort stores with ratings |
| `POST` | `/api/admin/stores` | System Admin | Add new store |
| `GET` | `/api/stores` | Authenticated | List/search/sort stores with user's rating |
| `POST` / `PUT` | `/api/stores/:storeId/ratings` | Normal User | Submit or modify rating (1–5) |
| `GET` | `/api/owner/dashboard` | Store Owner | Average rating, distribution, and raters list |
