import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Truck,
  Route,
  Wrench,
  MapPinned,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/FormFields";
import { useToast } from "../components/ui/useToast";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PLATFORM_HIGHLIGHTS = [
  {
    icon: Truck,
    label: "Vehicle Management",
    detail: "Centralized registry, odometers & assignments",
  },
  {
    icon: Route,
    label: "Trip Dispatch",
    detail: "Overlap-checked scheduling & lifecycle control",
  },
  {
    icon: Wrench,
    label: "Preventive Maintenance",
    detail: "Service logs, reminders & cost tracking",
  },
  {
    icon: MapPinned,
    label: "Simulated Route View",
    detail: "Illustrative corridor tracking on OpenStreetMap",
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { notify } = useToast();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (!EMAIL_REGEX.test(form.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    if (form.password.length === 0) {
      errs.password = "Enter your password.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      });
      notify(`Signed in as ${user.email}.`, "success");
      navigate("/app");
    } catch (err) {
      setServerError(
        getErrorMessage(err, "Unable to sign in. Please check your credentials.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#0B192C] text-white">
              <Truck className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              Fleet Management System
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/#contact"
              className="hidden text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 sm:inline"
            >
              Request Access
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-lg border border-slate-200 bg-white lg:grid-cols-12">
          {/* Left Fleet Visual & Context Panel */}
          <div className="flex flex-col justify-between bg-[#0B192C] p-7 text-white sm:p-8 lg:col-span-6">
            <div>
              <p className="animate-hero-1 text-[11px] font-semibold uppercase tracking-widest text-blue-300">
                Fleet Operations Portal
              </p>
              <h1 className="animate-hero-1 mt-2 text-2xl font-semibold tracking-tight">
                Sign in to your fleet workspace
              </h1>
              <p className="animate-hero-2 mt-2.5 text-sm leading-relaxed text-slate-300">
                Authorized clients and operators can sign in using credentials
                provided by our team, or explore the demonstration platform as a
                guest.
              </p>

              {/* Illustrative Route Visual */}
              <div className="animate-hero-3 mt-6 rounded-md border border-slate-800 bg-[#112240]/80 p-3.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-200">
                    Route Corridor Schematic
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-400">
                    Illustrative · Simulated
                  </span>
                </div>
                <svg
                  viewBox="0 0 364 68"
                  className="mt-1.5 h-12 w-full overflow-visible"
                  role="img"
                  aria-label="Illustrative fleet route corridor with simulated location marker"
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
                  <circle cx="22" cy="52" r="4" fill="#10B981" stroke="#0B192C" strokeWidth="1.5" />
                  <circle cx="155" cy="46" r="3" fill="#94A3B8" stroke="#0B192C" strokeWidth="1.5" />
                  <circle cx="342" cy="22" r="4" fill="#60A5FA" stroke="#0B192C" strokeWidth="1.5" />
                  <circle
                    cx="0"
                    cy="0"
                    r="4.5"
                    fill="#FFFFFF"
                    stroke="#1D4ED8"
                    strokeWidth="2"
                    className="simulated-route-dot"
                  />
                </svg>
              </div>

              {/* Refined Capability Icons */}
              <div className="animate-hero-3 mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PLATFORM_HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="group flex items-start gap-2.5 rounded-md border border-slate-800/80 bg-slate-900/40 p-2.5 transition-colors duration-150 hover:border-slate-700 hover:bg-[#112240]"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-400 transition-transform duration-150 group-hover:scale-110" />
                      <div>
                        <p className="text-xs font-medium text-white">
                          {item.label}
                        </p>
                        <p className="text-[11px] leading-snug text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="animate-hero-4 mt-7 border-t border-slate-800 pt-5">
              <p className="text-xs leading-relaxed text-slate-300">
                Want to explore the platform before requesting access?
              </p>
              <Link
                to="/app"
                className="group mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 underline decoration-slate-500 underline-offset-4 transition-colors hover:text-white"
              >
                Explore as Guest
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* Right Sign In Form */}
          <div className="animate-hero-2 flex flex-col justify-center p-7 sm:p-9 lg:col-span-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Sign In</h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter the credentials issued for your organization.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {serverError}
                </div>
              )}

              <Input
                label="Email Address"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter your email address"
                error={fieldErrors.email}
                required
              />

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Password<span className="ml-0.5 text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="Enter your password"
                    className={`w-full rounded-lg border bg-white py-2 pr-10 pl-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 ${
                      fieldErrors.password ? "border-rose-400" : "border-slate-300"
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  className="w-full"
                >
                  Sign In
                </Button>
              </div>
            </form>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs text-slate-600">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>Need credentials or service details?</span>
                <Link
                  to="/#contact"
                  className="group inline-flex items-center gap-1 font-semibold text-[#1D4ED8] transition-colors hover:text-[#1E40AF]"
                >
                  Request Access
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>Prefer to look around first?</span>
                <Link
                  to="/app"
                  className="font-medium text-slate-700 hover:text-slate-900 hover:underline"
                >
                  Explore as Guest
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
