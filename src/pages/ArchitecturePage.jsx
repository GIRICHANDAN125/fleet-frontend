import { Link } from "react-router-dom";
import {
  Truck,
  ArrowLeft,
  ArrowRight,
  Database,
  Code2,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

const VERIFIED_STACK = [
  {
    layer: "Frontend Application",
    technologies:
      "React 19, Vite 7, Tailwind CSS v4, React Router v7, Axios, Lucide React",
  },
  {
    layer: "Mapping & Live Updates",
    technologies: "Leaflet, React-Leaflet, OpenStreetMap tiles, Socket.IO Client",
  },
  {
    layer: "Backend REST API",
    technologies:
      "Node.js, Express 5, Zod validation, bcryptjs + JWT auth, Socket.IO server",
  },
  {
    layer: "Relational Database",
    technologies:
      "Knex.js migrations & seeds — PostgreSQL (production) / SQLite via better-sqlite3 (local)",
  },
  {
    layer: "Automated Testing",
    technologies: "Vitest, Supertest (API & SQL integration), React Testing Library",
  },
];

const SCHEMA_TABLES = [
  {
    name: "vehicles",
    keys: "PK id · UNIQUE registration_number · FK assigned_driver_id → drivers.id (SET NULL)",
    purpose:
      "Stores specifications, odometer, service dates, and operational availability.",
  },
  {
    name: "drivers",
    keys: "PK id · UNIQUE license_number",
    purpose:
      "Stores driver contact info, license expiry compliance, experience, and duty status.",
  },
  {
    name: "trips",
    keys: "PK id · UNIQUE trip_code · FK vehicle_id, driver_id (ON DELETE RESTRICT)",
    purpose:
      "Manages dispatch schedules, route polylines, overlap checks, and lifecycle transitions.",
  },
  {
    name: "maintenance_records",
    keys: "PK id · FK vehicle_id → vehicles.id (CASCADE)",
    purpose:
      "Tracks service type, vendor, cost, odometer at service, and overdue/upcoming intervals.",
  },
  {
    name: "vehicle_locations",
    keys: "PK id · FK vehicle_id (CASCADE) · FK trip_id (SET NULL)",
    purpose:
      "Persists backend-simulated GPS coordinates, speed, heading, and route progress.",
  },
  {
    name: "activity_logs",
    keys: "PK id · Indexed entity_type, created_at",
    purpose:
      "Records operational events across vehicles, drivers, trips, and maintenance.",
  },
  {
    name: "users",
    keys: "PK id · UNIQUE email · password_hash (bcrypt)",
    purpose:
      "Supports optional email/password operator login separate from guest demo access.",
  },
];

export default function ArchitecturePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#0B192C] text-white">
              <Truck className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              Fleet Management System
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Homepage
            </Link>
            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              Explore as Guest
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono-code text-[11px] font-semibold uppercase tracking-widest text-[#1D4ED8]">
            Technical Architecture
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            System Design, Relational Schema & Repositories
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Overview of the layered Node.js REST API, normalized relational
            database schema, and two-repository full-stack structure.
          </p>
        </div>

        {/* Integrity Highlights */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Foreign Key Integrity
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Vehicles and drivers with historical trips are protected with{" "}
              <code className="font-mono-code rounded bg-slate-100 px-1">
                ON DELETE RESTRICT
              </code>{" "}
              and conflict responses.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Transactional Dispatch Rules
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Overlapping active trip schedules for the same vehicle or driver are
              rejected atomically inside database transactions.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <Database className="h-5 w-5 text-[#1D4ED8]" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Simulated GPS Persistence
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Backend route-interpolation ticks persist coordinates to{" "}
              <code className="font-mono-code rounded bg-slate-100 px-1">
                vehicle_locations
              </code>{" "}
              and broadcast updates via Socket.IO.
            </p>
          </div>
        </div>

        {/* Schema Table */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Normalized Relational Schema (7 Tables)
          </div>
          <div className="divide-y divide-slate-200">
            {SCHEMA_TABLES.map((table) => (
              <div key={table.name} className="px-5 py-3.5 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono-code font-semibold text-slate-900">
                    {table.name}
                  </span>
                  <span className="font-mono-code text-[11px] text-slate-500">
                    {table.keys}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{table.purpose}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Verified Stack */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Verified Implementation Stack
          </div>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100">
              {VERIFIED_STACK.map((row) => (
                <tr key={row.layer}>
                  <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                    {row.layer}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {row.technologies}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* GitHub Repositories */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <a
            href="https://github.com/GIRICHANDAN125/fleet-frontend"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 hover:border-blue-300"
          >
            <div className="flex items-center gap-3">
              <Code2 className="h-5 w-5 text-[#1D4ED8]" />
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Frontend Repository (GitHub)
                </p>
                <p className="font-mono-code text-[11px] text-slate-500">
                  GIRICHANDAN125/fleet-frontend
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>

          <a
            href="https://github.com/GIRICHANDAN125/Fleet-Management-"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 hover:border-blue-300"
          >
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-[#1D4ED8]" />
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Backend Repository (GitHub)
                </p>
                <p className="font-mono-code text-[11px] text-slate-500">
                  GIRICHANDAN125/Fleet-Management-
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>
        </section>
      </main>
    </div>
  );
}
