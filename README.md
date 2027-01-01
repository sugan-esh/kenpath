# Sweety – Blood Glucose Tracker

A full-stack healthcare web application for tracking daily blood glucose readings (`mg/dL`), viewing ADA-aligned dashboard analytics, generating PDF/CSV reports, managing user profiles, and chatting with a Gemini-powered AI Insights assistant.

---

## Features

- **Authentication**: Register, Login, JWT Bearer authentication, bcrypt password hashing, and protected routes.
- **Dashboard (`/`)**: `7d` / `14d` / `30d` window overview with deterministic safety alerts (`< 54`, `54–69`, `> 250 mg/dL`), Time in Range (70–180 mg/dL), average glucose, GMI estimate, variability (`CV%`), AGP-style time-of-day slot chart, today's 4-slot check-in, and recent readings.
- **Readings**: Add, view, edit, delete, filter (by date and time slot), and paginate daily readings across 4 structured slots (`MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`, integer `40–600 mg/dL`, max 4/day).
- **Reports (`/reports`)**: **Daily**, **Current Month** (month-to-date), **Monthly**, and **Custom Range** summaries with trend chart, slot breakdown, readings table, and **Export** menu for formatted **PDF Report** and Excel-ready **CSV Readings** (strictly matching the selected date range).
- **AI Insights (`/ai-insights`)**: Gemini-powered chatbot grounded in your real PostgreSQL readings and Sweety app instructions, with non-diagnostic guardrails, automatic local rules fallback, detected patterns sidebar, and copyable doctor-visit summary.
- **Profile (`/profile`)**: Editable personal information (name, email with duplicate check, optional phone & DOB), bcrypt-verified password change, persisted preferences (`mg/dL`, notification & reminder toggles), and logout confirmation modal.

---

## Tech Stack

- **Frontend (`sweety-frontend`)**: React 19, Vite 8, React Router 7, Axios, Lucide React
- **Backend (`sweety-backend`)**: Node.js, Express 5, PostgreSQL (`pg`), JWT, bcrypt, PDFKit, dotenv, CORS
- **AI Integration**: Google Gemini REST API (`gemini-3.5-flash-lite` default, with automatic fallback)

---

## Prerequisites

- **Node.js** v18+ (v22 recommended) and **npm**
- **PostgreSQL** v14+ running locally (or an accessible hosted Postgres instance)
- *(Optional)* A **Google Gemini API key** for live AI Insights chatbot responses

---

## Project Structure

```text
kenpath/
├── sweety-backend/
│   ├── src/
│   │   ├── config/          # PostgreSQL pool configuration
│   │   ├── controllers/     # Auth, readings, users, reports, analytics controllers
│   │   ├── db/
│   │   │   ├── migrate.js   # Runs SQL migrations in order
│   │   │   └── migrations/  # Idempotent schema migrations
│   │   ├── middleware/      # JWT auth & error handlers
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic, analytics, PDF/CSV export, Gemini AI
│   │   ├── validators/      # Request validation helpers
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Server entrypoint
│   ├── tests/               # Node built-in integration test suites
│   └── .env.example
└── sweety-frontend/
    └── src/
        ├── api/             # Shared Axios client (`apiClient`) & auth/readings calls
        ├── components/      # Home shell, auth screens, readings, dashboard, reports, insights, profile
        ├── constants/       # Shared slot definitions & date helpers
        ├── context/         # AuthContext & useAuth hook
        ├── pages/           # Dashboard, Reports, AiInsights, Profile pages
        └── services/        # Profile, report, and analytics API helpers
```

---

## 1. How to Install

Clone the repository and install dependencies for both backend and frontend:

```bash
git clone <your-repo-url>
cd kenpath

# Install backend dependencies
cd sweety-backend
npm install

# Install frontend dependencies
cd ../sweety-frontend
npm install
```

---

## 2. How to Set Up the Database & Environment

### Step 1: Create the PostgreSQL database and base `users` table

Open `psql` (or pgAdmin / DBeaver) and run:

```sql
CREATE DATABASE sweety_db;
```

Connect to `sweety_db` (`\c sweety_db` in `psql`) and create the base `users` table (if it does not already exist):

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Step 2: Configure backend environment variables

Copy the example env file inside `sweety-backend/`:

```bash
cd sweety-backend
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item sweety-backend\.env.example sweety-backend\.env
```

Edit `sweety-backend/.env` with your local values:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sweety_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=optional_your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

> **Note:** `sweety-backend/.env` is ignored by Git. Never commit real credentials or API keys. If `GEMINI_API_KEY` is left empty, the AI Insights chatbot automatically falls back to local deterministic summaries.

*(Optional)* For the frontend, `VITE_API_URL` defaults to `http://localhost:5000/api`. To override it, create `sweety-frontend/.env` with:

```env
VITE_API_URL=http://localhost:5000/api
```

### Step 3: Run database migrations

From `sweety-backend/`, run:

```bash
node src/db/migrate.js
```

This idempotently applies:
- `001_create_glucose_readings.sql` — Creates the `glucose_readings` table, slot/value constraints, unique daily-slot constraint, and user/date index.
- `002_add_user_profile_fields.sql` — Adds optional profile and preference columns (`phone_number`, `date_of_birth`, `glucose_unit`, `email_notifications`, `daily_reading_reminder`, `updated_at`) and case-insensitive unique email index on `users`.

---

## 3. How to Run the Server (Backend)

From `sweety-backend/`:

```bash
# Development mode (auto-restart with nodemon)
npm run dev

# Production mode
npm start
```

The backend API runs at `http://localhost:5000`. Health check:

```text
GET http://localhost:5000/api/health
```

> **Tip:** Restart the server after changing `.env` values so `dotenv` reloads them.

---

## 4. How to Run the Client (Frontend)

In a separate terminal, from `sweety-frontend/`:

```bash
# Start Vite dev server
npm run dev
```

Open `http://localhost:5173` in your browser.

To build and preview the production bundle:

```bash
npm run build
npm run preview
```

---

## 5. How to Run Tests & Checks

### Backend API integration tests

The backend uses Node's built-in test runner (`node:test`) against your configured PostgreSQL database (tests create temporary users and clean them up afterward).

From `sweety-backend/`:

```bash
# Run all API test suites (readings, users/profile, reports/export, dashboard/insights)
npm test
```

You can also run individual suites directly:

```bash
node --test tests/readings.api.test.js
node --test tests/users.api.test.js
node --test tests/reports.api.test.js
node --test tests/analytics.api.test.js
```

### Frontend lint & build verification

From `sweety-frontend/`:

```bash
npm run lint
npm run build
```

---

## API Overview

All routes except `/api/health`, `/api/auth/register`, and `/api/auth/login` require an `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/auth/register` | Register a new account |
| `POST` | `/api/auth/login` | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Fetch current authenticated user |
| `GET` | `/api/readings` | List readings (supports `date`, `timeSlot`, `page`, `limit`) |
| `GET` | `/api/readings/:id` | Get a single reading |
| `POST` | `/api/readings` | Create a reading (`40–600 mg/dL`, max 4/day) |
| `PUT` | `/api/readings/:id` | Update a reading |
| `DELETE` | `/api/readings/:id` | Delete a reading |
| `GET` | `/api/dashboard?days=14` | ADA dashboard metrics, TIR, AGP slots, alerts & check-in |
| `GET` | `/api/insights?days=14` | Insights summary, confidence, Q&A & clinician note |
| `POST` | `/api/insights/chat` | Gemini-powered AI chatbot grounded in user data |
| `GET` | `/api/reports` | Report data (`period=daily\|mtd\|monthly\|custom`) |
| `GET` | `/api/reports/export/pdf` | Download formatted PDF for selected period |
| `GET` | `/api/reports/export/csv` | Download raw CSV for selected period |
| `GET` | `/api/users/profile` | Get user profile & preferences |
| `PUT` | `/api/users/profile` | Update allowed profile fields & preferences |
| `PUT` | `/api/users/change-password` | Verify current password and update bcrypt hash |

---

## Notes

### Assumptions
- **Single standard unit**: All blood glucose values are stored and displayed in **`mg/dL`** as integers between `40` and `600`.
- **Structured daily slots**: Each user logs at most **4 readings per day** (`MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`), with one entry per slot per calendar date and no future dates allowed.
- **Clinical reference thresholds**: Dashboard and AI Insights use standard ADA reference ranges (`70–180 mg/dL` Time in Range, `< 54` / `< 70` lows, `> 180` / `> 250` highs, `CV% < 36%`) for informational tracking only — not as medical diagnosis or treatment advice.
- **Base `users` table**: The initial `users` table is created once during database setup before running `src/db/migrate.js`, which safely applies incremental migrations (`001` and `002`).
- **Date handling & local timezone**: Reading dates are stored as SQL `DATE` and returned as `YYYY-MM-DD` strings to avoid timezone shift bugs between client and server.
- **Notification preferences**: Email notification and daily reminder toggles are persisted in PostgreSQL, but outbound email/push delivery is intentionally out of scope.
- **Optional Gemini API**: AI Insights works without an API key by falling back to deterministic local summaries; live conversational replies require `GEMINI_API_KEY`.

### What I'd Improve With More Time
- **Docker Compose setup**: Add Dockerfiles and a `docker-compose.yml` to spin up PostgreSQL, backend, and frontend in a single command.
- **Automated frontend & CI tests**: Add React Testing Library tests for the reading form, auth flows, and report exports, plus a GitHub Actions workflow running tests, lint, and builds on every PR.
- **Refresh tokens & rate limiting**: Move JWTs to `HttpOnly` cookies with short-lived access tokens + refresh rotation, and add rate limiting on auth and AI chat endpoints.
- **Full database bootstrapping**: Add a `000_create_users.sql` migration so `node src/db/migrate.js` initializes a completely blank database in one step.
- **Performance & background jobs**: Cache report aggregations in Redis (invalidated on reading writes) and schedule daily reminder jobs with BullMQ for users with fewer than 4 logged readings.
- **Role-based access & richer context**: Add a **Doctor** role to view assigned patients' reports, plus optional meal/activity/medication notes alongside readings for deeper AI trend analysis.
- **Persistent AI chat history**: Optionally store chat threads per user and stream Gemini responses for faster perceived latency.

