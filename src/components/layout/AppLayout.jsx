import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Truck,
  Users,
  Route,
  MapPinned,
  Wrench,
  BarChart3,
  Menu,
  X,
  ArrowLeft,
  Radio,
  LogIn,
  LogOut,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import Badge from "../ui/Badge";

const NAV_GROUPS = [
  {
    label: "Operations",
    items: [
      { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/app/vehicles", label: "Vehicles", icon: Truck },
      { to: "/app/drivers", label: "Drivers", icon: Users },
      { to: "/app/trips", label: "Trips & Dispatch", icon: Route },
      { to: "/app/tracking", label: "Live Tracking", icon: MapPinned },
    ],
  },
  {
    label: "Compliance & Analytics",
    items: [
      { to: "/app/maintenance", label: "Maintenance", icon: Wrench },
      { to: "/app/reports", label: "Reports", icon: BarChart3 },
      { to: "/app/account", label: "Operator Session", icon: UserCheck },
    ],
  },
];

const PAGE_TITLES = {
  "/app": {
    title: "Operations Dashboard",
    subtitle: "Fleet status metrics, active dispatches, and service intervals",
  },
  "/app/vehicles": {
    title: "Vehicle Registry",
    subtitle: "Specifications, odometer records, driver assignments, and status",
  },
  "/app/drivers": {
    title: "Driver Roster",
    subtitle: "Availability, commercial license compliance, and vehicle pairing",
  },
  "/app/trips": {
    title: "Trip Dispatch",
    subtitle: "Schedule dispatches, enforce overlap rules, and track completion",
  },
  "/app/tracking": {
    title: "Live Fleet Tracking",
    subtitle: "OpenStreetMap fleet map powered by backend-simulated GPS telemetry",
  },
  "/app/maintenance": {
    title: "Maintenance & Service",
    subtitle: "Preventive service schedules, overdue alerts, and cost ledger",
  },
  "/app/reports": {
    title: "Reports & Analytics",
    subtitle: "Asset utilization, trip completion metrics, and maintenance expenses",
  },
  "/app/account": {
    title: "Operator Session",
    subtitle: "Session access mode and authenticated workspace status",
  },
};

export default function AppLayout() {
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/app";
  const meta = PAGE_TITLES[normalizedPath] || PAGE_TITLES["/app"];

  return (
    <div className="flex min-h-screen bg-slate-100/70">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Enterprise Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-800 bg-[#0B192C] text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-blue-500/30 bg-[#1D4ED8] text-white">
              <Truck className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <span className="block text-xs font-semibold tracking-tight text-white">
                Fleet Management
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                Operations Console
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 px-2.5 py-4" aria-label="Console Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-md border-l-2 px-2.5 py-2 text-[13px] font-medium transition-colors ${
                          isActive
                            ? "border-[#3B82F6] bg-[#112240] text-white"
                            : "border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white"
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-800/80 p-3 space-y-2.5">
          <div className="rounded-md border border-slate-800 bg-[#112240]/70 px-3 py-2.5 text-[11px] text-slate-300">
            <div className="flex items-center gap-1.5 font-medium text-white">
              <Radio className="h-3.5 w-3.5 text-emerald-400" />
              Simulated GPS Active
            </div>
            <p className="mt-1 leading-relaxed text-slate-400">
              All records persist in the relational SQL database.
            </p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800/70 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Overview
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-900">
                {meta.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <>
                <Link
                  to="/app/account"
                  className="hidden items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 sm:inline-flex"
                >
                  <Badge status="Available" label="Authenticated" />
                  <span className="max-w-[160px] truncate font-medium">
                    {user?.email}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Badge
                  status="neutral"
                  label="Guest Demo"
                  className="hidden sm:inline-flex"
                />
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#112240]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </Link>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
