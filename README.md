# 🏥 CloudCare - Cloud-Based Hospital Management System

A modern, responsive, and clinical-grade Hospital Management System dashboard built with **HTML5, CSS3, and JavaScript (ES6+)**, featuring a **Medical Blue & Pure White** theme.

**CloudCare** is architected to seamlessly connect with **Supabase PostgreSQL Cloud Database** for authentication, real-time database subscriptions, and relational clinical records.

---

## 📁 Project Architecture & Folder Structure

```
CLOUD CARE/
├── index.html                   # Main Hospital Management System Dashboard
├── README.md                    # Project documentation & Supabase connection guide
├── env/
│   └── supabase-config.js       # Browser-visible Supabase URL and public key
├── css/
│   ├── variables.css            # Medical blue & white design tokens, shadows, typography
│   ├── base.css                 # CSS reset, utilities, badges, scrollbars, pulsing animations
│   ├── layout.css               # App shell, responsive collapsible sidebar, sticky topbar
│   ├── components.css           # Cards, buttons, medical tables, forms, modals, toasts
│   └── dashboard.css            # Charts layout, ward meters, telemetry widgets, timeline
├── js/
│   ├── config.js                # App settings & Supabase credentials manager
│   ├── data.js                  # Initial clinical seed dataset & schemas
│   ├── db-service.js            # Data Access Layer (Supabase Ready + Local Persistence fallback)
│   ├── charts.js                # Chart.js visualizations (Admission trends & Dept breakdown)
│   ├── modals.js                # Patient registration, appointment scheduling, Supabase modal
│   └── app.js                   # Application lifecycle, real-time clock, search, view renderers
└── assets/
    ├── icons/                   # Custom medical icons
    └── images/                  # Media & graphics
```

---

## 🎨 Design Theme: Medical Blue & Pure White

The design system incorporates clinical psychology color standards:
- **Primary Brand Blues**: `#0284c7` (Clinical Blue), `#0ea5e9` (Sky Blue), `#0f2744` (Navy Sidebar)
- **Surfaces**: Pure White `#ffffff`, Cool Clinical Background `#f4f7fb`, Border `#e2e8f0`
- **Clinical Triage Status**:
  - 🟢 **Stable / Available / Success**: Emerald `#10b981` (light bg `#ecfdf5`)
  - 🟡 **Observation / In Consultation**: Amber `#f59e0b` (light bg `#fffbeb`)
  - 🔴 **Critical / Emergency Alert**: Crimson `#ef4444` (light bg `#fef2f2`)
  - 🟣 **Specialist / OT Surgery**: Violet `#8b5cf6`

---

## ✨ Features Included

### 1. Clinical Command Dashboard
- **5 High-Priority KPI Stat Cards**:
  - **Admitted Patients**: Total inpatients currently assigned to beds with weekly growth rate.
  - **Available Beds**: Real-time bed counter (e.g. 56 / 240 Available) with occupancy percentage.
  - **Today's Consultations**: Scheduled appointments counter with finished vs remaining tracking.
  - **Doctors on Duty**: On-shift physicians, surgeons in operation theaters, and ER specialists.
  - **Critical / ER Cases**: Red-flagged patients requiring continuous telemetry observation.

### 2. Interactive Medical Visualizations (Chart.js)
- **Patient Inflow & Outflow Trends**: Smooth spline area chart tracking admissions vs discharges with **7 Days** and **Monthly** toggle views.
- **Department Patient Distribution**: Doughnut visualization showing load distribution across Cardiology, Neurology, Pediatrics, Orthopedics, and Emergency.

### 3. Patient & Consultation Management
- **Consultation Schedule Table**: Live filter tabs (`All`, `Upcoming`, `Active`, `Done`) with 1-click status update to "Completed".
- **Patient Queue**: Today's appointments are numbered by scheduled time; staff can call the next patient, mark consultations attended, see waiting/attended counts, and look up a queue position by appointment ID. When there are no appointments today, clearly labeled demo examples appear in the frontend only and are never saved to Supabase.
- **Inpatient Ward Roster Table**: Shows patient blood groups, bed numbers, diagnoses, attending physicians, and quick medical chart view.
- **Global Instant Search (`Ctrl + K`)**: Real-time search across patients, doctors, and medical departments.

### 4. Ward Occupancy & Telemetry Widgets
- **Bed Occupancy by Ward**: Visual progress meters for ICU, General Ward A, General Ward B, Pediatrics, and Surgical Recovery.
- **Critical Patient Telemetry**: Live vital signs telemetry monitor displaying **Heart Rate (bpm)**, **Blood Pressure (mmHg)**, and **Oxygen SpO2 (%)** with animated alert pulses.
- **Hospital Audit Log & Timeline**: Chronological trail of admissions, concluded surgeries, and lab results.

### 5. Patient Registration Module (Connected to Supabase)
- **Patient Registration Form**: Clinical registration with fields:
  - **Patient Name**
  - **Age**
  - **Gender** (Male / Female / Other)
  - **Phone Number**
  - **Blood Group** (A+, A-, B+, B-, AB+, AB-, O+, O-)
- **Save Patient**: Instantly persists data into the live Supabase `patients` cloud database table.
- **Registered Patients Table**: Displays all live registered patients with ID badges, age, gender, phone, blood group, and quick action buttons.
- **Edit & Delete Functionality**: Pre-populates edit modal and confirms deletion with permanent database removal.

### 6. Doctors Management Module (Connected to Supabase)
- **Add Doctor Form**: Specialist onboarding with fields:
  - **Doctor Name** (e.g. Dr. Jennifer Adams, MD)
  - **Specialization** (Cardiology, Neurology, Pediatrics, Orthopedics, etc.)
  - **Phone Number**
- **Save Doctor**: Saves doctor details into the existing Supabase `doctors` cloud table.
- **Doctors Directory Table**: Displays active physicians with ID badges, specialization badge, phone link, and status.
- **Search Functionality**: Real-time multi-field search across Doctor Name, Specialization, and Phone.
- **Edit & Delete Functionality**:
  - **Edit Doctor**: Pre-populates Doctor details modal and updates Supabase record with validation.
  - **Delete Doctor**: Safety confirmation dialog removing the doctor record permanently from Supabase.
- **Feedback & Notifications**: Non-intrusive toast alerts for all actions and database communication states.
- **Zero Fake Data Guarantee**: Doctors count and directory strictly reflect authentic database records.

---

## ⚡ Connecting Supabase Cloud Database

The data layer in `js/db-service.js` utilizes the **@supabase/supabase-js** client library to communicate directly with your Supabase PostgreSQL cloud database.

### Step 1: Create Supabase Project
1. Log in to [Supabase](https://supabase.com/) and open your existing project (or create a new one).
2. In your Supabase Project Dashboard, navigate to **Project Settings > API**.
3. Copy your **Project URL** and **Project API Key (`anon` / `public`)**.
   > **⚠️ Security Warning:** Always use the public `anon` key. **NEVER** expose your `service_role` secret key in browser code or client configurations.

### Step 2: Ensure Tables & Secure Row Level Security (RLS) Policies
Run the following SQL in your **Supabase SQL Editor**:

> **Important:** The example policies below grant unauthenticated visitors access to patient and doctor data. They are for local testing only and are **not safe for real clinical or personal data**. Before using real data, add Supabase Auth and restrictive RLS policies that enforce your organization's access rules.

```sql
-- ============================================================================
-- 1. PATIENTS TABLE & RLS POLICIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INT,
  gender TEXT,
  phone TEXT,
  contact TEXT,
  bloodGroup TEXT,
  blood_group TEXT,
  status TEXT DEFAULT 'Registered',
  ward TEXT DEFAULT 'General Ward',
  bed TEXT DEFAULT 'Assigned in Ward',
  doctor TEXT DEFAULT 'Attending Physician',
  condition TEXT DEFAULT 'General Evaluation',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on patients" ON patients FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert on patients" ON patients FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update on patients" ON patients FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete on patients" ON patients FOR DELETE TO anon, authenticated USING (true);

-- ============================================================================
-- 2. DOCTORS TABLE & RLS POLICIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  specialization TEXT,
  specialty TEXT,
  phone TEXT,
  contact TEXT,
  department TEXT,
  room TEXT,
  status TEXT DEFAULT 'On Duty',
  appointmentsCount INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on doctors" ON doctors FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert on doctors" ON doctors FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update on doctors" ON doctors FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete on doctors" ON doctors FOR DELETE TO anon, authenticated USING (true);

-- ============================================================================
-- 3. APPOINTMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  patientName TEXT NOT NULL,
  patientAge INT,
  patientGender TEXT,
  doctor TEXT NOT NULL,
  department TEXT,
  time TEXT,
  date TEXT DEFAULT 'Today',
  status TEXT DEFAULT 'Upcoming',
  type TEXT DEFAULT 'General',
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

For the doctor, prescription, and alert table definitions, run [`supabase/create-doctors-alerts-prescriptions.sql`](./supabase/create-doctors-alerts-prescriptions.sql) in the SQL Editor. It enables RLS without adding public access policies. The browser app does not yet include prescription or alert data operations, and authenticated access requires Supabase Auth plus role-specific policies. If a `doctors` table already exists, `CREATE TABLE IF NOT EXISTS` does not change its columns or existing policies.

### Step 3: Connect Credentials in CloudCare
1. **Via the environment config file**: Open `env/supabase-config.js` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to your project URL and public anon/publishable key. This project is a static browser app, so it cannot load a `.env` file directly; the `env/` file is a browser-visible config and must contain public values only.
2. **Via the UI**: In CloudCare, open **Supabase Cloud Settings**, enter your **Project URL** and **Anon Key**, then click **Test Connection** and **Save & Connect**. UI values are saved in that browser's local storage and override the file values.

The Supabase JavaScript client is loaded from a CDN. Do not place a Supabase `service_role` or other secret key in `env/`, `js/`, or any file deployed to the browser.

---

## 🚀 Running the Project

You can run CloudCare directly without needing any build tools:
- Simply double click `index.html` in your file explorer to open it in any modern web browser (Chrome, Edge, Firefox, Safari).
- Or run any lightweight static server:
  ```bash
  # Using Python
  python -m http.server 3000
  
  # Or using Node.js / npx
  npx serve .
  ```
- Access `http://localhost:3000` in your browser.
