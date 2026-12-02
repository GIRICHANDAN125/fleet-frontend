import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Truck,
  ArrowRight,
  Route,
  Wrench,
  MapPinned,
  BarChart3,
  Menu,
  X,
  Radio,
  AlertCircle,
  Loader2,
  LogIn,
  LogOut,
  Check,
  CheckCircle2,
} from "lucide-react";
import fleetTerminalImg from "../assets/fleet-terminal.jpg";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/useAuth";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Reveal from "../components/ui/Reveal";
import { Input, Select, Textarea } from "../components/ui/FormFields";
import { formatDate, formatDateTime, formatNumber } from "../utils/formatters";

const INQUIRY_INTEREST_OPTIONS = [
  "Fleet Management Services",
  "Platform Access",
  "Product Demonstration",
  "General Inquiry",
];

const EMPTY_INQUIRY_FORM = {
  fullName: "",
  workEmail: "",
  company: "",
  phone: "",
  interest: "",
  message: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SERVICES = [
  {
    number: "01",
    title: "Fleet Operations & Vehicle Management",
    description:
      "Maintain a centralized registry of trucks, vans, buses, and utility vehicles with registration details, fuel types, payload capacities, odometer logs, and driver pairings.",
    icon: Truck,
  },
  {
    number: "02",
    title: "Trip Planning, Dispatch & Driver Coordination",
    description:
      "Schedule trips across corridors, assign available vehicles and licensed drivers, prevent overlapping active bookings, and track dispatches from scheduled departure to completion.",
    icon: Route,
  },
  {
    number: "03",
    title: "Preventive Maintenance & Service Tracking",
    description:
      "Record service histories, workshop vendors, and maintenance expenses while monitoring upcoming and overdue service dates and updating vehicle availability during repairs.",
    icon: Wrench,
  },
  {
    number: "04",
    title: "Route & Location Visibility (Simulated Telemetry)",
    description:
      "View vehicle positions and planned trip routes on an interactive map powered by clearly labeled, backend-simulated GPS telemetry for operational demonstration.",
    icon: MapPinned,
  },
  {
    number: "05",
    title: "Operational Reporting & Cost Visibility",
    description:
      "Review vehicle utilization rates, trip completion counts, distance travelled, driver activity, and maintenance spending breakdowns with CSV export.",
    icon: BarChart3,
  },
];

const BENEFITS = [
  {
    title: "Better Visibility Across Vehicles and Trips",
    description:
      "See which assets are available, actively dispatched, or scheduled for maintenance from a single operational dashboard.",
  },
  {
    title: "More Organized Dispatching",
    description:
      "Coordinate drivers and vehicles cleanly with scheduling checks that prevent conflicting assignments on overlapping dates.",
  },
  {
    title: "Easier Maintenance Planning",
    description:
      "Identify upcoming and overdue service intervals early so workshops and dispatch teams stay aligned on vehicle readiness.",
  },
  {
    title: "Clearer Operational Records",
    description:
      "Keep consistent records of trip distances, completion durations, odometer readings, and maintenance expenses in one place.",
  },
];

const PREVIEW_TABS = [
  { id: "dashboard", label: "Fleet Overview", to: "/app" },
  { id: "vehicles", label: "Vehicles", to: "/app/vehicles" },
  { id: "trips", label: "Trip Dispatch", to: "/app/trips" },
  { id: "tracking", label: "Route Map (Simulated)", to: "/app/tracking" },
];

function createPreviewMarkerIcon(status) {
  const color =
    status === "On Trip"
      ? "#1D4ED8"
      : status === "Maintenance"
      ? "#B45309"
      : "#047857";
  return new L.DivIcon({
    className: "",
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    html: `<div style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #ffffff;box-shadow:0 1px 4px rgba(15,23,42,0.45);"></div>`,
  });
}

export default function HomePage() {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [inquiryForm, setInquiryForm] = useState(EMPTY_INQUIRY_FORM);
  const [inquiryErrors, setInquiryErrors] = useState({});
  const [inquiryServerError, setInquiryServerError] = useState("");
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryReceipt, setInquiryReceipt] = useState(null);

  const validateInquiry = () => {
    const errs = {};
    if (inquiryForm.fullName.trim().length < 2) {
      errs.fullName = "Enter your full name.";
    }
    if (!EMAIL_REGEX.test(inquiryForm.workEmail.trim())) {
      errs.workEmail = "Enter a valid work email address.";
    }
    if (
      inquiryForm.phone.trim() &&
      !/^[+0-9\s()-]{6,32}$/.test(inquiryForm.phone.trim())
    ) {
      errs.phone = "Enter a valid phone number.";
    }
    if (!inquiryForm.interest) {
      errs.interest = "Select what you are interested in.";
    }
    setInquiryErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setInquiryServerError("");
    if (!validateInquiry()) return;

    setInquirySubmitting(true);
    try {
      const receipt = await fleetApi.submitInquiry({
        fullName: inquiryForm.fullName.trim(),
        workEmail: inquiryForm.workEmail.trim(),
        company: inquiryForm.company.trim() || null,
        phone: inquiryForm.phone.trim() || null,
        interest: inquiryForm.interest,
        message: inquiryForm.message.trim() || null,
      });
      setInquiryReceipt(receipt);
      setInquiryForm(EMPTY_INQUIRY_FORM);
      setInquiryErrors({});
    } catch (err) {
      setInquiryServerError(
        getErrorMessage(err, "Unable to send inquiry. Please try again.")
      );
    } finally {
      setInquirySubmitting(false);
    }
  };

  const [liveData, setLiveData] = useState({
    dashboard: null,
    vehicles: [],
    trips: [],
    tracking: null,
    loading: true,
    error: "",
  });

  const loadPreview = useCallback(async () => {
    try {
      setLiveData((prev) => ({ ...prev, loading: true, error: "" }));
      const [dashboard, vehiclesRes, tripsRes, tracking] = await Promise.all([
        fleetApi.getDashboard(),
        fleetApi.getVehicles({ limit: 5 }),
        fleetApi.getTrips({ limit: 5 }),
        fleetApi.getTracking(),
      ]);
      setLiveData({
        dashboard,
        vehicles: vehiclesRes.items || [],
        trips: tripsRes.items || [],
        tracking,
        loading: false,
        error: "",
      });
    } catch (err) {
      setLiveData((prev) => ({
        ...prev,
        loading: false,
        error: getErrorMessage(
          err,
          "Live fleet records are currently unavailable."
        ),
      }));
    }
  }, []);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const kpis = liveData.dashboard?.kpis;
  const activeTabMeta =
    PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Main Corporate Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#0B192C] text-white">
              <Truck className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
              Fleet Management System
            </span>
          </Link>

          <nav
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 lg:flex"
            aria-label="Primary Navigation"
          >
            <a href="#what-we-do" className="hover:text-slate-900">
              Overview
            </a>
            <a href="#services" className="hover:text-slate-900">
              Services
            </a>
            <a href="#benefits" className="hover:text-slate-900">
              Benefits
            </a>
            <a href="#preview" className="hover:text-slate-900">
              Platform
            </a>
            <a href="#about" className="hover:text-slate-900">
              About Us
            </a>
            <a href="#contact" className="hover:text-slate-900">
              Contact
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex shrink-0">
            {isAuthenticated ? (
              <>
                <span className="text-xs font-medium text-slate-600">
                  {user?.email}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
                <Link
                  to="/app"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#112240]"
                >
                  Open Platform
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Log In
                </Link>
                <Link
                  to="/app"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#112240]"
                >
                  Explore the Platform
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-md border border-slate-300 p-2 text-slate-700 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium text-slate-700">
              <a href="#what-we-do" onClick={() => setMobileMenuOpen(false)}>
                Overview
              </a>
              <a href="#services" onClick={() => setMobileMenuOpen(false)}>
                Services
              </a>
              <a href="#benefits" onClick={() => setMobileMenuOpen(false)}>
                Benefits
              </a>
              <a href="#preview" onClick={() => setMobileMenuOpen(false)}>
                Platform
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>
                About Us
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)}>
                Contact
              </a>
              <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
                {!isAuthenticated ? (
                  <>
                    <Link
                      to="/app"
                      className="rounded-md bg-[#0B192C] px-4 py-2 text-center text-xs font-semibold text-white"
                    >
                      Explore the Platform (Guest)
                    </Link>
                    <Link
                      to="/login"
                      className="rounded-md border border-slate-300 px-4 py-2 text-center text-xs font-medium text-slate-700"
                    >
                      Log In
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/app"
                    className="rounded-md bg-[#0B192C] px-4 py-2 text-center text-xs font-semibold text-white"
                  >
                    Open Platform
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 1. HERO SECTION */}
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <p className="animate-hero-1 text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
              Commercial Fleet Operations Software
            </p>
            <h1 className="animate-hero-1 mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[44px] lg:leading-[1.14]">
              Organized fleet operations from dispatch to maintenance.
            </h1>
            <p className="animate-hero-2 mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Fleet Management System helps transport and operations teams
              coordinate vehicles, drivers, trip schedules, preventive service
              records, and cost reporting within one structured platform.
            </p>

            <div className="animate-hero-3 mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/app"
                className="group inline-flex items-center gap-2 rounded-md bg-[#0B192C] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#112240]"
              >
                Explore the Platform
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:border-slate-400"
              >
                Contact Us
              </a>
            </div>

            <div className="animate-hero-3 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
              <Link
                to="/app"
                className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900"
              >
                Explore as Guest
              </Link>
              {!isAuthenticated && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    to="/login"
                    className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900"
                  >
                    Log In with Email & Password
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="animate-hero-4 lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="overflow-hidden">
                <img
                  src={fleetTerminalImg}
                  alt="Commercial cargo trucks and delivery vans staged at a distribution terminal"
                  className="h-64 w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.015] sm:h-72 lg:h-[320px]"
                />
              </div>

              {/* Illustrative Route Corridor Visual */}
              <div className="border-t border-slate-200 bg-[#0B192C] px-4 py-3 text-white">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-200">
                    Dispatch Corridor Visual
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-400">
                    Illustrative · Simulated Telemetry
                  </span>
                </div>
                <svg
                  viewBox="0 0 364 68"
                  className="mt-1.5 h-14 w-full overflow-visible"
                  role="img"
                  aria-label="Illustrative route corridor with simulated vehicle movement"
                >
                  <path
                    d="M 22 52 C 95 16, 155 68, 225 32 S 300 44, 342 22"
                    fill="none"
                    stroke="#1E3A5F"
                    strokeWidth="2.5"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M 22 52 C 95 16, 155 68, 225 32 S 300 44, 342 22"
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="animate-route-draw"
                  />
                  {/* Origin, Waypoint, Destination Nodes */}
                  <circle cx="22" cy="52" r="4.5" fill="#10B981" stroke="#0B192C" strokeWidth="1.5" />
                  <circle cx="155" cy="46" r="3.5" fill="#94A3B8" stroke="#0B192C" strokeWidth="1.5" />
                  <circle cx="342" cy="22" r="4.5" fill="#60A5FA" stroke="#0B192C" strokeWidth="1.5" />
                  {/* Moving simulated vehicle indicator */}
                  <circle
                    cx="0"
                    cy="0"
                    r="5"
                    fill="#FFFFFF"
                    stroke="#1D4ED8"
                    strokeWidth="2.5"
                    className="simulated-route-dot"
                  />
                </svg>
              </div>

              {kpis && (
                <div className="grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-200 bg-white px-4 py-3.5 text-xs">
                  <div className="pr-3">
                    <span className="block text-[11px] text-slate-500">
                      Managed Vehicles
                    </span>
                    <span className="mt-0.5 block text-base font-semibold text-slate-900 tabular-nums">
                      {kpis.totalVehicles}
                    </span>
                  </div>
                  <div className="px-3">
                    <span className="block text-[11px] text-slate-500">
                      Active Dispatches
                    </span>
                    <span className="mt-0.5 block text-base font-semibold text-[#1D4ED8] tabular-nums">
                      {kpis.activeTrips}
                    </span>
                  </div>
                  <div className="pl-3">
                    <span className="block text-[11px] text-slate-500">
                      Registered Drivers
                    </span>
                    <span className="mt-0.5 block text-base font-semibold text-slate-900 tabular-nums">
                      {kpis.totalDrivers}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHAT WE DO */}
      <section id="what-we-do" className="border-b border-slate-200 bg-white py-16 lg:py-20">
        <Reveal className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
              What We Do
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Practical software for daily fleet coordination.
            </h2>
          </div>
          <div className="space-y-4 text-base leading-relaxed text-slate-600 lg:col-span-8">
            <p>
              Managing commercial vehicles across regional routes requires
              accurate records for every vehicle, driver, scheduled dispatch,
              and workshop visit. When those details live across separate
              spreadsheets or informal messages, scheduling conflicts and missed
              service dates quickly slow operations down.
            </p>
            <p>
              Fleet Management System brings vehicle administration, trip
              planning, preventive maintenance, route visualization, and cost
              reporting together in a structured web workspace designed for
              clarity and dependable daily use.
            </p>
          </div>
        </Reveal>
      </section>

      {/* 3. SERVICES (5 SERVICE AREAS) */}
      <section id="services" className="border-b border-slate-200 bg-slate-50 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
              Services & Modules
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Five core capabilities for fleet operations.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Each service area connects directly to shared vehicle, driver,
              trip, and maintenance records so updates stay consistent across
              your team.
            </p>
          </Reveal>

          <div className="mt-10 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {SERVICES.map((service, idx) => {
              const Icon = service.icon;
              return (
                <Reveal
                  key={service.number}
                  delayMs={idx * 55}
                  className="group grid grid-cols-1 gap-4 p-6 transition-colors duration-150 hover:bg-slate-50/80 sm:p-7 md:grid-cols-12 md:items-center"
                >
                  <div className="flex items-center gap-3 md:col-span-4">
                    <span className="text-xs font-semibold text-slate-400 tabular-nums">
                      {service.number}
                    </span>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[#1D4ED8] transition-transform duration-150 group-hover:scale-105">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {service.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600 md:col-span-8">
                    {service.description}
                  </p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. HOW IT HELPS */}
      <section id="benefits" className="border-b border-slate-200 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
              How It Helps
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Designed for operational clarity, not guesswork.
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((item, idx) => (
              <Reveal
                key={item.title}
                delayMs={idx * 65}
                className="border-t-2 border-[#0B192C] pt-4 transition-colors duration-150 hover:border-[#1D4ED8]"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Check className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                  <h3>{item.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PLATFORM PREVIEW */}
      <section id="preview" className="border-b border-slate-200 bg-slate-50 py-16 lg:py-20">
        <Reveal className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
                Platform Preview
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Explore live operational views before getting started.
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Inspect current vehicles, active trip dispatches, and simulated
                route telemetry directly below, or open the interactive platform.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/app"
                className="group inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#112240]"
              >
                Explore as Guest
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
                >
                  Log In
                </Link>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Platform preview views"
            className="mt-8 flex flex-wrap gap-2"
          >
            {PREVIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                  activeTab === tab.id
                    ? "bg-[#0B192C] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5 text-xs">
              <span className="font-medium text-slate-700">
                {activeTabMeta.label}
              </span>
              <Link
                to={activeTabMeta.to}
                className="font-medium text-[#1D4ED8] transition-colors hover:text-[#1E40AF] hover:underline"
              >
                Open in Platform →
              </Link>
            </div>

            <div key={activeTab} className="animate-panel-in p-5">
              {liveData.loading ? (
                <div className="flex items-center justify-center gap-2 py-14 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
                  Loading platform preview...
                </div>
              ) : liveData.error ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                  <AlertCircle className="h-5 w-5 text-rose-600" />
                  <p className="text-xs font-medium text-slate-700">
                    {liveData.error}
                  </p>
                  <button
                    type="button"
                    onClick={loadPreview}
                    className="mt-1 rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  {activeTab === "dashboard" && liveData.dashboard && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                            Total Vehicles
                          </p>
                          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                            {liveData.dashboard.kpis.totalVehicles}
                          </p>
                        </div>
                        <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                            On Trip
                          </p>
                          <p className="mt-1 text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                            {liveData.dashboard.kpis.onTripVehicles}
                          </p>
                        </div>
                        <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                            Completed Trips
                          </p>
                          <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
                            {liveData.dashboard.kpis.completedTrips}
                          </p>
                        </div>
                        <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                            Overdue Service
                          </p>
                          <p className="mt-1 text-2xl font-semibold text-rose-700 tabular-nums">
                            {liveData.dashboard.kpis.overdueMaintenanceCount}
                          </p>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Trip</th>
                              <th className="px-4 py-2.5 font-semibold">Route</th>
                              <th className="px-4 py-2.5 font-semibold">Vehicle</th>
                              <th className="px-4 py-2.5 font-semibold">Driver</th>
                              <th className="px-4 py-2.5 font-semibold">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {liveData.dashboard.recentTrips.slice(0, 4).map((t) => (
                              <tr key={t.id}>
                                <td className="px-4 py-2.5 font-medium text-slate-900">
                                  {t.tripCode}
                                </td>
                                <td className="px-4 py-2.5 text-slate-700">
                                  {t.source} → {t.destination}
                                </td>
                                <td className="px-4 py-2.5 text-slate-700">
                                  {t.vehicleRegistration}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600">
                                  {t.driverName}
                                </td>
                                <td className="px-4 py-2.5">
                                  <Badge status={t.status} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === "vehicles" && (
                    <div className="overflow-x-auto rounded border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Registration</th>
                            <th className="px-4 py-2.5 font-semibold">Vehicle & Model</th>
                            <th className="px-4 py-2.5 font-semibold">Type / Fuel</th>
                            <th className="px-4 py-2.5 font-semibold">Odometer</th>
                            <th className="px-4 py-2.5 font-semibold">Next Service</th>
                            <th className="px-4 py-2.5 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {liveData.vehicles.map((v) => (
                            <tr key={v.id}>
                              <td className="px-4 py-2.5 font-semibold text-slate-900">
                                {v.registrationNumber}
                              </td>
                              <td className="px-4 py-2.5 text-slate-700">
                                {v.name} ({v.manufacturer} {v.model})
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">
                                {v.vehicleType} · {v.fuelType}
                              </td>
                              <td className="px-4 py-2.5 tabular-nums text-slate-700">
                                {formatNumber(v.currentOdometerKm)} km
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">
                                {formatDate(v.nextServiceDate)}
                              </td>
                              <td className="px-4 py-2.5">
                                <Badge status={v.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeTab === "trips" && (
                    <div className="overflow-x-auto rounded border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Trip</th>
                            <th className="px-4 py-2.5 font-semibold">Route</th>
                            <th className="px-4 py-2.5 font-semibold">Assigned Vehicle & Driver</th>
                            <th className="px-4 py-2.5 font-semibold">Scheduled Departure</th>
                            <th className="px-4 py-2.5 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {liveData.trips.map((t) => (
                            <tr key={t.id}>
                              <td className="px-4 py-2.5 font-semibold text-slate-900">
                                {t.tripCode}
                              </td>
                              <td className="px-4 py-2.5 text-slate-700">
                                {t.source} → {t.destination}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">
                                {t.vehicle.registrationNumber} · {t.driver.name}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">
                                {formatDateTime(t.scheduledDeparture)}
                              </td>
                              <td className="px-4 py-2.5">
                                <Badge status={t.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeTab === "tracking" && liveData.tracking && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Radio className="h-3.5 w-3.5 text-[#1D4ED8]" />
                          <span>
                            <strong>Simulated GPS Telemetry:</strong> Vehicle
                            positions shown below are simulated along planned
                            routes for demonstration purposes rather than
                            received from physical GPS hardware.
                          </span>
                        </div>
                        <Badge
                          status="Simulated"
                          label={
                            liveData.tracking.simulation?.running
                              ? "Simulation Active"
                              : "Simulation Paused"
                          }
                        />
                      </div>

                      <div className="h-[340px] w-full overflow-hidden rounded border border-slate-200">
                        <MapContainer
                          center={[18.5, 78.5]}
                          zoom={5}
                          className="h-full w-full"
                        >
                          <TileLayer
                            attribution="&copy; OpenStreetMap contributors"
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          />
                          {liveData.tracking.vehicles
                            .filter((v) => v.activeTrip?.routePolyline?.length > 1)
                            .map((v) => (
                              <Polyline
                                key={`preview-poly-${v.id}`}
                                positions={v.activeTrip.routePolyline}
                                pathOptions={{
                                  color: "#1D4ED8",
                                  weight: 3,
                                  opacity: 0.7,
                                }}
                              />
                            ))}
                          {liveData.tracking.vehicles
                            .filter((v) => v.location)
                            .map((v) => (
                              <Marker
                                key={`preview-marker-${v.id}`}
                                position={[v.location.latitude, v.location.longitude]}
                                icon={createPreviewMarkerIcon(v.status)}
                              >
                                <Popup>
                                  <div className="text-xs">
                                    <strong>{v.registrationNumber}</strong> · {v.status}
                                    <div>
                                      Simulated speed: {v.location.speedKmh} km/h
                                    </div>
                                  </div>
                                </Popup>
                              </Marker>
                            ))}
                        </MapContainer>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 6. ABOUT US */}
      <section id="about" className="border-b border-slate-200 bg-white py-16 lg:py-20">
        <Reveal className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
              About Us
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Built to bring order to everyday fleet work.
            </h2>
          </div>
          <div className="space-y-4 text-base leading-relaxed text-slate-600 lg:col-span-8">
            <p>
              Fleet Management System was designed around the practical problems
              dispatchers and fleet supervisors deal with every day: keeping track
              of which vehicles are road-ready, pairing drivers without scheduling
              conflicts, logging repairs before small issues become downtime, and
              accounting for operating costs.
            </p>
            <p>
              Rather than adding unnecessary complexity, the platform focuses on
              dependable day-to-day workflows—clear vehicle and driver records,
              structured trip lifecycles, maintenance reminders, simulated route
              visibility, and straightforward operational reporting.
            </p>
          </div>
        </Reveal>
      </section>

      {/* 7. REQUEST INFORMATION / GET IN TOUCH */}
      <section id="contact" className="border-b border-slate-200 bg-slate-50 py-16 lg:py-20">
        <Reveal className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4ED8]">
              Request Information
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Get in touch with our team.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              You can explore the working platform right away as a guest without
              submitting this form or creating an account. If you would like to
              inquire about fleet management services or request platform
              access, send an inquiry using the form.
            </p>

            <div className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Explore Before Requesting Access
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Inspect vehicles, drivers, trip scheduling, maintenance logs,
                and simulated route visibility immediately in guest mode.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/app"
                  className="inline-flex items-center gap-2 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#112240]"
                >
                  Explore as Guest
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Log In
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-7">
              {inquiryReceipt ? (
                <div className="space-y-4 py-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Inquiry Received
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        Thank you. Your inquiry (Reference #{inquiryReceipt.id})
                        has been received with status{" "}
                        <span className="font-medium text-slate-800">
                          {inquiryReceipt.status}
                        </span>
                        . Our team will review your request and contact you
                        about next steps.
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        Submitting an inquiry does not automatically create an
                        account or issue credentials. You can explore the guest
                        demo while your request is under review.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                    <Link
                      to="/app"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#112240]"
                    >
                      Explore Demo as Guest
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setInquiryReceipt(null)}
                      className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleInquirySubmit}
                  className="space-y-4"
                  noValidate
                >
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Request Information or Platform Access
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Submit a request below and our team will review it and
                      contact you about next steps.
                    </p>
                  </div>

                  {inquiryServerError && (
                    <div
                      role="alert"
                      className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      {inquiryServerError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Full Name"
                      name="fullName"
                      type="text"
                      value={inquiryForm.fullName}
                      onChange={(e) =>
                        setInquiryForm({
                          ...inquiryForm,
                          fullName: e.target.value,
                        })
                      }
                      placeholder="Enter your full name"
                      error={inquiryErrors.fullName}
                      required
                    />

                    <Input
                      label="Email Address"
                      name="workEmail"
                      type="email"
                      value={inquiryForm.workEmail}
                      onChange={(e) =>
                        setInquiryForm({
                          ...inquiryForm,
                          workEmail: e.target.value,
                        })
                      }
                      placeholder="Enter your email address"
                      error={inquiryErrors.workEmail}
                      required
                    />

                    <Input
                      label="Company / Organization"
                      name="company"
                      type="text"
                      value={inquiryForm.company}
                      onChange={(e) =>
                        setInquiryForm({
                          ...inquiryForm,
                          company: e.target.value,
                        })
                      }
                      placeholder="Company or fleet name (optional)"
                      error={inquiryErrors.company}
                    />

                    <Input
                      label="Phone Number"
                      name="phone"
                      type="tel"
                      value={inquiryForm.phone}
                      onChange={(e) =>
                        setInquiryForm({
                          ...inquiryForm,
                          phone: e.target.value,
                        })
                      }
                      placeholder="+1 555 010 0000 (optional)"
                      error={inquiryErrors.phone}
                    />
                  </div>

                  <Select
                    label="Request Type"
                    name="interest"
                    value={inquiryForm.interest}
                    onChange={(e) =>
                      setInquiryForm({
                        ...inquiryForm,
                        interest: e.target.value,
                      })
                    }
                    error={inquiryErrors.interest}
                    required
                  >
                    <option value="">Select a request type</option>
                    {INQUIRY_INTEREST_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>

                  <Textarea
                    label="Message"
                    name="message"
                    value={inquiryForm.message}
                    onChange={(e) =>
                      setInquiryForm({
                        ...inquiryForm,
                        message: e.target.value,
                      })
                    }
                    placeholder="Share any context about your fleet operations or questions (optional)"
                    error={inquiryErrors.message}
                  />

                  <div className="flex items-center justify-end pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={inquirySubmitting}
                    >
                      Send Inquiry
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Corporate Footer */}
      <footer className="bg-[#0B192C] py-12 text-xs text-slate-400">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-white">
              <Truck className="h-4 w-4 text-blue-400" />
              <span className="text-sm font-semibold">Fleet Management System</span>
            </div>
            <p className="mt-3 leading-relaxed text-slate-400">
              Operations software for commercial vehicle records, trip
              dispatch, preventive maintenance, and cost visibility.
            </p>
          </div>

          <div>
            <h3 className="font-semibold uppercase tracking-wider text-slate-200">
              Services
            </h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link to="/app" className="hover:text-white">
                  Operations Dashboard
                </Link>
              </li>
              <li>
                <Link to="/app/vehicles" className="hover:text-white">
                  Vehicle Management
                </Link>
              </li>
              <li>
                <Link to="/app/drivers" className="hover:text-white">
                  Driver Coordination
                </Link>
              </li>
              <li>
                <Link to="/app/trips" className="hover:text-white">
                  Trip Planning & Dispatch
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold uppercase tracking-wider text-slate-200">
              Platform Access
            </h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link to="/app/tracking" className="hover:text-white">
                  Route Map (Simulated GPS)
                </Link>
              </li>
              <li>
                <Link to="/app/maintenance" className="hover:text-white">
                  Preventive Maintenance
                </Link>
              </li>
              <li>
                <Link to="/app/reports" className="hover:text-white">
                  Operational Reports
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white">
                  Operator Log In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold uppercase tracking-wider text-slate-200">
              Documentation & Transparency
            </h3>
            <p className="mt-3 leading-relaxed text-slate-400">
              Route tracking in the public demonstration uses backend-simulated
              GPS coordinates rather than live hardware telematics.
            </p>
            <div className="mt-3">
              <Link
                to="/architecture"
                className="font-medium text-blue-300 hover:text-white"
              >
                View Technical Architecture →
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
