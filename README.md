# ApnaCare — Accessible Healthcare & Emergency Response Platform

**ApnaCare** is a full-stack Indian healthcare coordination web application built to help everyday and low-income patients quickly book hospital appointments, coordinate urgent blood donation, dispatch emergency ambulances, and get instant guidance through a free-tier-safe Gemini AI Healthcare Assistant.

---

## Key Features

### 1. Hospital Appointment Booking
- **Pan-India State & Department Filtering:** Filter hospitals by all **28 Indian States & 8 Union Territories**, medical department (`General Medicine`, `Cardiology`, `Orthopedics`, `Pediatrics`, `Neurology`, `Maternity Care`), or live keyword search.
- **Live Slot Availability & Digital Tokens:** View real-time slot counts per department, pick an available time slot, and generate an instant digital appointment token (`OPD-XXXX`).
- **Supabase Persistence:** Submitted appointment bookings are validated server-side and stored in PostgreSQL via Supabase (`public.appointments` table) with Row Level Security (RLS) enabled.

### 2. Urgent Blood Requests & Donation
- **Live Blood Need Board:** Browse active critical and scheduled blood requests by blood group (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) with live pledged vs. needed progress.
- **3-Step Donor Eligibility Check:** Quick pre-pledge screening (90-day donation gap, current health check, 18–65 age range) before recording a donation pledge.
- **Post Urgent Requests:** Patients and attendants can post new urgent blood requirements directly to the live board.

### 3. Emergency Ambulance Dispatch
- **Instant Dispatch Form:** Request an ambulance with pickup landmark, destination hospital, and emergency type (`Cardiac`, `Trauma`, `Maternity`, `General`).
- **Smart Fleet Matching:** Automatically assigns the best available unit (`ICU` / `ALS` / `BLS`) with ETA tracking and status updates (`Available`, `En Route`, `Dispatched`, `Arrived`).

### 4. Free-Tier-Safe AI Healthcare Assistant (`SevaCareChatWidget`)
- Powered by the official `@google/genai` SDK using **`gemini-3.5-flash-lite`** by default (`GEMINI_MODEL`).
- **Quota & Latency Protections:**
  - **Zero-LLM Emergency Bypass:** Emergency clicks or urgent keywords (*chest pain, bleeding, unconscious, accident, breathing trouble, stroke, ambulance*) immediately return `108` / `112` helplines and dispatch cards without spending a Gemini API call.
  - **Direct UI Tool Calls:** Booking doctor slots, applying chatbot filters (Budget, Time Slots, Health Insurance), and reserving blood units bypass unnecessary LLM round-trips.
  - **Token Trimming & Caching:** Concise system prompt, sliding window of the last 6 messages, capped output tokens, client-side request throttling, `429` retry handling, and a 60-second in-memory cache for repeated queries.
- **Built-in Chat Controls:** Clear chat history button and collapsible filter drawer for **Budget / Free Care**, **Time Slots**, and **Health Insurance** (Ayushman Bharat PM-JAY, ESIC, CGHS, State Schemes, Private, Uninsured).

### 5. Verified Authority Portal (`/authority`)
- **Role-Protected Console:** Secured via server-side passcode authentication and in-memory Bearer tokens (never exposed in `localStorage`).
- **Catalog & Donor Management:**
  - Add or deactivate **Hospitals** (with mandatory deactivation reason).
  - Add or take offline **Ambulances** (with mandatory reason).
  - Search and suspend/remove flagged **Blood Donors** (with mandatory reason).
- **Immutable Audit Log:** Records officer name, action, target, reason, and timestamp for every authority mutation.
- **Section-Wise Feedback Review:** Filter and review patient feedback separately across `Hospital & Booking`, `Ambulance`, and `Blood Donation`.

### 6. Accessibility, Multilingual & Dual Theme
- **3 Languages:** Full UI translation in **English**, **Kannada (ಕನ್ನಡ)**, and **Hindi (हिन्दी)**.
- **Bright & Dark Themes:** Persistent light/dark mode switcher in the top navigation bar with high-contrast healthcare color accents (`#0D9488` Medical Teal, `#F43F5E` Warm Ruby, `#E11D48` Electric Crimson, `#10B981` Emerald Green).
- **Separate Section-Wise Feedback Forms:** Dedicated feedback cards inside Hospital Booking, Blood Donation, and Ambulance Dispatch sections (no Gemini quota used).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend:** Express.js (`server.ts` with `tsx` in dev), Node.js
- **AI SDK:** `@google/genai` (`gemini-3.5-flash-lite`)
- **Database:** Supabase (`@supabase/supabase-js`, PostgreSQL with RLS)

---

## Project Structure

```text
├── index.html                      # Entry HTML with no-flash dark mode script
├── server.ts                       # Express API server + Vite middleware
├── server/
│   ├── sevacareService.ts          # Healthcare catalog, Gemini tools, Authority CRUD, feedback & caching
│   └── supabaseClient.ts           # Server-side Supabase client & appointment persistence
├── supabase/
│   └── appointments_schema.sql     # SQL schema & RLS policy for public.appointments
└── src/
    ├── App.tsx                     # App shell, navigation modes, theme & state management
    ├── index.css                   # Tailwind CSS v4 & dark mode custom variant
    ├── components/
    │   ├── Navbar.tsx              # Header, mode navigation, language & Bright/Dark toggle
    │   ├── AppointmentBooking.tsx  # Pan-India state/department hospital booking & token modal
    │   ├── BloodDonation.tsx       # Urgent blood requests, post form & eligibility modal
    │   ├── AmbulanceDispatch.tsx   # Emergency ambulance dispatch & fleet status
    │   ├── SevaCareChatWidget.tsx  # Floating Gemini AI assistant with filters & rich cards
    │   ├── AuthorityPortal.tsx     # Protected Authority Console, audit log & feedback review
    │   └── SectionFeedbackCard.tsx # Section-specific patient feedback form
    ├── data/
    │   ├── indianStates.ts         # All 28 Indian States, 8 Union Territories & city mapping
    │   └── mockData.ts             # Baseline UI fallback healthcare data
    ├── i18n/
    │   └── translations.ts         # English, Kannada, and Hindi dictionaries
    └── types/
        ├── healthcare.ts           # Core hospital, blood, and ambulance types
        ├── chat.ts                 # AI chat request, response & rich card types
        └── authority.ts            # Authority console, audit log & feedback types
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** v20+
- **npm** (or Bun)
- A **Gemini API Key** (Free Tier works out of the box)
- A **Supabase** project (for persisting booked appointments)

### 2. Clone & Install Dependencies
```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your server-side secrets:

```bash
cp .env.example .env
```

```env
# Required for Gemini AI Healthcare Assistant
GEMINI_API_KEY="your_gemini_api_key"
GEMINI_MODEL="gemini-3.5-flash-lite"

# Optional: Fixed passcode for the Verified Authority Console
# Leave blank to let the first officer claim/set a passcode in the UI
AUTHORITY_PASSCODE=""

# Supabase (server-side only — never expose SUPABASE_SECRET_KEY in frontend code)
SUPABASE_URL="https://<your-project-id>.supabase.co"
SUPABASE_SECRET_KEY="your_supabase_secret_key"

# Optional public app URL
APP_URL="http://localhost:3000"
```

### 4. Set Up Supabase Database
Open your **Supabase Dashboard → SQL Editor** and run the SQL script in [`supabase/appointments_schema.sql`](supabase/appointments_schema.sql):

```sql
create table if not exists public.appointments (
  id bigint generated by default as identity primary key,
  token_id text not null unique,
  hospital_id text not null,
  hospital_name text not null,
  hospital_area text not null default '',
  department_id text not null,
  patient_name text not null,
  age integer not null check (age >= 1 and age <= 120),
  phone text not null,
  time_slot text not null,
  booked_at text not null,
  source text not null default 'web_form',
  created_at timestamptz not null default now()
);

create index if not exists idx_appointments_created_at
  on public.appointments (created_at desc);

create index if not exists idx_appointments_hospital_id
  on public.appointments (hospital_id);

alter table public.appointments enable row level security;
```

### 5. Run the Application
```bash
# Development server (Express + Vite on http://localhost:3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build production frontend bundle
npm run build

# Start production server
npm start
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check endpoint |
| `GET` | `/api/public/catalog` | Active hospitals & ambulances synced to the frontend |
| `POST` | `/api/appointments` | Validates and saves a hospital appointment into Supabase |
| `POST` | `/api/sevacare-chat` | Free-tier-safe Gemini AI Healthcare Assistant & direct actions |
| `POST` | `/api/feedback/:section` | Submit feedback (`hospital`, `ambulance`, or `blood`) |
| `GET` | `/api/authority/status` | Check whether the Authority Portal passcode is configured |
| `POST` | `/api/authority/setup` | First-time authority passcode setup (when `AUTHORITY_PASSCODE` is unset) |
| `POST` | `/api/authority/login` | Authenticate an authority officer and receive a Bearer token |
| `POST` | `/api/authority/logout` | Revoke the active authority session |
| `GET` | `/api/authority/overview` | Protected overview of hospitals, ambulances, donors & audit logs |
| `POST` | `/api/authority/hospitals` | Add a verified hospital |
| `POST` | `/api/authority/hospitals/:hospitalId/deactivate` | Deactivate a hospital with a mandatory audit reason |
| `POST` | `/api/authority/ambulances` | Add an ambulance unit |
| `POST` | `/api/authority/ambulances/:ambulanceId/remove` | Take an ambulance offline with a mandatory audit reason |
| `POST` | `/api/authority/donors/:donorId/flag` | Suspend or remove a flagged blood donor with a mandatory reason |
| `GET` | `/api/authority/feedback` | Review section-wise feedback (`?section=all\|hospital\|ambulance\|blood`) |

---

## Security Notes
- Never commit `.env` or secret keys (`GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, `AUTHORITY_PASSCODE`) to GitHub.
- All Gemini API and Supabase writes execute strictly on the Express backend.
- `public.appointments` has Row Level Security (RLS) enabled so unauthenticated browser clients cannot read or modify patient booking records.

---

## License
This project is provided for educational and community healthcare initiatives.
