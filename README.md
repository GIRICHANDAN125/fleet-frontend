# Fleet Management System (Frontend)

A modernized, full-stack Fleet Management System frontend built with **React 19**, **Vite 7**, **Tailwind CSS v4**, and **Leaflet / OpenStreetMap**. Features an enterprise-styled public overview homepage (`/`) and a zero-login operational console (`/app`) connected directly to a relational SQL REST API and Socket.IO telemetry engine.

---

## Key Features

- **Public Overview Homepage (`/`)** — Clean B2B fleet-operations website covering services, operational benefits, live platform preview, company overview, placeholder contact section, and clear **Explore the Platform** (guest) and **Log In** entry points.
- **Technical Architecture (`/architecture`)** — Dedicated system design page documenting the relational database schema, verified stack, and GitHub repository links.
- **Authorized Sign In (`/login`)** — Email/password login for administrator-provisioned accounts with show/hide password toggle, **Request Access** link to the inquiry form, and **Explore as Guest** access to `/app` (public self-registration is disabled).
- **Operations Dashboard (`/app`)** — Real-time KPIs, vehicle/trip status distributions, overdue/upcoming service alerts, and recent operational activity computed from database records.
- **Vehicle Registry (`/app/vehicles`)** — Search, filter by status/type, paginate, create/edit/delete vehicles with unique registration validation, inspect trip & maintenance history.
- **Driver Roster (`/app/drivers`)** — Search, filter by availability, track license expiry warnings, view assigned vehicles and trip history.
- **Trip Dispatch & Lifecycle (`/app/trips`)** — Schedule trips with vehicle & driver assignment, overlap conflict prevention, lifecycle transitions (`Scheduled → In Progress → Completed` / `Cancelled`), and actual distance/duration recording.
- **Live Fleet Tracking (`/app/tracking`)** — Interactive Leaflet + OpenStreetMap view showing all fleet vehicles, active route polylines, click-to-inspect details, and controls for the **backend-controlled simulated GPS telemetry**.
- **Maintenance Management (`/app/maintenance`)** — Track preventive services, repairs, vendor costs, overdue/upcoming service alerts, and automatic vehicle status synchronization.
- **Reports & Analytics (`/app/reports`)** — Vehicle utilization, trip completion rates, maintenance spend breakdowns, distance travelled, driver performance, and CSV export.

---

## Tech Stack

- **Framework:** React 19 + Vite 7
- **Routing:** React Router v7
- **Styling:** Tailwind CSS v4
- **Mapping:** Leaflet + React-Leaflet + OpenStreetMap
- **HTTP & Real-Time:** Axios + Socket.IO Client
- **Icons:** Lucide React
- **Testing:** Vitest + React Testing Library + jsdom

---

## Project Structure

```text
fleet-frontend/
├── public/
├── src/
│   ├── api/
│   │   ├── client.js           # Axios instance & error normalizer
│   │   └── fleetApi.js         # Typed REST endpoint wrappers
│   ├── components/
│   │   ├── charts/             # SVG donut & horizontal bar charts
│   │   ├── layout/             # Responsive sidebar & header shell
│   │   └── ui/                 # Reusable Button, Card, Modal, Badge, FormFields, Toast, etc.
│   ├── pages/
│   │   ├── DashboardPage.jsx
│   │   ├── VehiclesPage.jsx
│   │   ├── DriversPage.jsx
│   │   ├── TripsPage.jsx
│   │   ├── TrackingPage.jsx
│   │   ├── MaintenancePage.jsx
│   │   └── ReportsPage.jsx
│   ├── router/
│   │   └── AppRouter.jsx
│   ├── tests/
│   │   ├── setup.js
│   │   └── app.test.jsx
│   ├── utils/
│   │   └── formatters.js
│   ├── App.jsx
│   ├── index.css
│   ├── main.jsx
│   └── socket.js
├── .env.example
├── vercel.json                 # SPA rewrite rule for Vercel
└── package.json
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+ and npm 10+
- Running instance of the [Fleet Management Backend](https://github.com/GIRICHANDAN125/Fleet-Management-)

### 2. Install & Configure

```bash
git clone https://github.com/GIRICHANDAN125/fleet-frontend.git
cd fleet-frontend
npm install
cp .env.example .env
```

Edit `.env` if your backend runs on a non-default port:

```env
VITE_API_URL=http://localhost:5001
VITE_SOCKET_URL=http://localhost:5001
```

### 3. Run Locally

```bash
npm run dev
```

Open `http://localhost:5173`.

### 4. Test, Lint & Build

```bash
npm test
npm run lint
npm run build
```

---

## Deployment (Vercel)

1. Import `GIRICHANDAN125/fleet-frontend` into Vercel.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Set Environment Variables in Vercel:
   - `VITE_API_URL` → Your deployed backend URL (e.g., `https://your-fleet-api.onrender.com`)
   - `VITE_SOCKET_URL` → Same backend URL
4. `vercel.json` is already included to rewrite client-side routes to `/index.html`.
5. Ensure the backend `CORS_ORIGINS` environment variable includes your Vercel deployment URL.

---

## Troubleshooting

- **Network / CORS errors:** Verify `VITE_API_URL` does not end with `/api` or a trailing slash, and confirm the backend's `CORS_ORIGINS` includes your frontend origin.
- **404 on page refresh:** Confirm `vercel.json` is present in the root of `fleet-frontend`.
- **Map markers missing:** Confirm the backend is running and `/api/tracking` returns seeded vehicles with `location` coordinates.
