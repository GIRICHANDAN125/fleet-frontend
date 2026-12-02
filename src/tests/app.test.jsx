import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import DashboardPage from "../pages/DashboardPage";
import VehiclesPage from "../pages/VehiclesPage";
import MaintenancePage from "../pages/MaintenancePage";
import { ToastProvider } from "../components/ui/ToastContext";
import { AuthProvider } from "../context/AuthContext";
import { fleetApi } from "../api/fleetApi";

vi.mock("../api/fleetApi", () => ({
  fleetApi: {
    authLogin: vi.fn(),
    authRegister: vi.fn(),
    authMe: vi.fn(),
    submitInquiry: vi.fn(),
    getDashboard: vi.fn(),
    getVehicles: vi.fn(),
    getDrivers: vi.fn(),
    getTrips: vi.fn(),
    getTracking: vi.fn(),
    createVehicle: vi.fn(),
    getMaintenance: vi.fn(),
    createMaintenance: vi.fn(),
  },
}));

describe("Fleet Management System Frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the corporate B2B homepage at / without technical jargon or DB schema exposure", async () => {
    fleetApi.getDashboard.mockResolvedValue({
      kpis: {
        totalVehicles: 8,
        activeVehicles: 6,
        availableVehicles: 3,
        onTripVehicles: 3,
        maintenanceVehicles: 1,
        inactiveVehicles: 1,
        totalDrivers: 7,
        availableDrivers: 3,
        totalTrips: 10,
        activeTrips: 3,
        scheduledTrips: 2,
        completedTrips: 4,
        upcomingMaintenanceCount: 2,
        overdueMaintenanceCount: 2,
        fleetUtilizationPct: 43,
        totalMaintenanceSpend: 173900,
      },
      recentTrips: [
        {
          id: 1,
          tripCode: "TRP-2041",
          source: "Hyderabad",
          destination: "Bengaluru",
          vehicleRegistration: "TS09EF4821",
          driverName: "Arjun Reddy",
          status: "In Progress",
        },
      ],
    });
    fleetApi.getVehicles.mockResolvedValue({
      items: [
        {
          id: 1,
          registrationNumber: "TS09EF4821",
          name: "Deccan Hauler 01",
          manufacturer: "Tata Motors",
          model: "Prima 5530.S",
          vehicleType: "Truck",
          fuelType: "Diesel",
          currentOdometerKm: 64280,
          nextServiceDate: "2027-01-15",
          status: "On Trip",
        },
      ],
    });
    fleetApi.getTrips.mockResolvedValue({ items: [] });
    fleetApi.getTracking.mockResolvedValue({
      simulation: { running: true, isSimulated: true },
      vehicles: [],
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <HomePage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("TRP-2041")).toBeInTheDocument();
    });

    expect(
      screen.getAllByText(/Explore the Platform/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/What We Do/i)).toBeInTheDocument();
    expect(screen.getByText(/Five core capabilities/i)).toBeInTheDocument();
    expect(screen.getByText(/How It Helps/i)).toBeInTheDocument();
    expect(screen.getAllByText(/About Us/i).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/Built to bring order to everyday fleet work\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Request Information or Platform Access/i)
    ).toBeInTheDocument();

    // Ensure no DB schema / table names / technical jargon leak onto main homepage
    expect(screen.queryByText(/Normalized Relational Schema/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/maintenance_records/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/FleetOps@2026/i)).not.toBeInTheDocument();

    // Validate inquiry form fields & submit inquiry
    fleetApi.submitInquiry.mockResolvedValue({
      id: 42,
      status: "Pending",
      submittedAt: "2026-12-03T00:55:00Z",
      emailNotificationConfigured: false,
    });

    fireEvent.click(screen.getByRole("button", { name: /send inquiry/i }));
    expect(screen.getByText(/Enter your full name\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/Enter a valid work email address\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Select what you are interested in\./i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Jordan Vance" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "jordan@company.com" },
    });
    fireEvent.change(screen.getByLabelText(/request type/i), {
      target: { value: "Platform Access" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send inquiry/i }));

    await waitFor(() => {
      expect(fleetApi.submitInquiry).toHaveBeenCalledWith({
        fullName: "Jordan Vance",
        workEmail: "jordan@company.com",
        company: null,
        phone: null,
        interest: "Platform Access",
        message: null,
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Inquiry Received/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Reference #42/i)).toBeInTheDocument();
    expect(screen.queryByText("jordan@company.com")).not.toBeInTheDocument();

    // Verify illustrative route visual is clearly labeled as simulated
    expect(
      screen.getByText(/Illustrative · Simulated Telemetry/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Vehicles" }));
    expect(screen.getByText("TS09EF4821")).toBeInTheDocument();
  });

  it("renders Sign In only (no public Create Account), empty initial fields, fleet visuals, Request Access, and Explore as Guest", async () => {
    fleetApi.authLogin.mockResolvedValue({
      token: "test-jwt-token",
      user: {
        id: 1,
        name: "Alex Mercer",
        email: "alex@gmail.com",
        role: "operator",
      },
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <LoginPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // Public Create Account tab/UI must not exist
    expect(screen.queryByText(/Create Account/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Seeded Demo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Fill Demo/i)).not.toBeInTheDocument();

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password/i);

    // Initial load: fields empty with exact friendly placeholders
    expect(emailInput).toHaveValue("");
    expect(passwordInput).toHaveValue("");
    expect(emailInput).toHaveAttribute("placeholder", "Enter your email address");
    expect(passwordInput).toHaveAttribute("placeholder", "Enter your password");
    expect(passwordInput).toHaveAttribute("type", "password");

    // Illustrative route visual clearly labeled
    expect(
      screen.getByText(/Illustrative · Simulated/i)
    ).toBeInTheDocument();

    // Toggle show/hide password
    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    // Sign In submission works
    fireEvent.change(emailInput, { target: { value: "alex@gmail.com" } });
    fireEvent.change(passwordInput, { target: { value: "SecurePass123" } });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(fleetApi.authLogin).toHaveBeenCalledWith({
        email: "alex@gmail.com",
        password: "SecurePass123",
      });
    });

    // Request Access links to inquiry form & Explore as Guest links to /app
    const requestLinks = screen.getAllByRole("link", {
      name: /request access/i,
    });
    expect(requestLinks.length).toBeGreaterThanOrEqual(1);
    expect(requestLinks[0]).toHaveAttribute("href", "/#contact");

    const guestLinks = screen.getAllByRole("link", {
      name: /explore as guest/i,
    });
    expect(guestLinks.length).toBeGreaterThanOrEqual(1);
    expect(guestLinks[0]).toHaveAttribute("href", "/app");
  });

  it("renders the Operations Dashboard directly with real API KPIs", async () => {
    fleetApi.getDashboard.mockResolvedValue({
      kpis: {
        totalVehicles: 8,
        activeVehicles: 6,
        availableVehicles: 3,
        onTripVehicles: 3,
        maintenanceVehicles: 1,
        inactiveVehicles: 1,
        totalDrivers: 7,
        availableDrivers: 3,
        totalTrips: 10,
        activeTrips: 3,
        scheduledTrips: 2,
        completedTrips: 4,
        upcomingMaintenanceCount: 2,
        overdueMaintenanceCount: 2,
        fleetUtilizationPct: 43,
        totalMaintenanceSpend: 173900,
      },
      charts: {
        vehicleStatusDistribution: [
          { status: "Available", count: 3 },
          { status: "On Trip", count: 3 },
          { status: "Maintenance", count: 1 },
          { status: "Inactive", count: 1 },
        ],
        tripStatusDistribution: [
          { status: "Scheduled", count: 2 },
          { status: "In Progress", count: 3 },
          { status: "Completed", count: 4 },
          { status: "Cancelled", count: 1 },
        ],
      },
      serviceAlerts: [
        {
          id: 4,
          registrationNumber: "MH04BS7740",
          name: "Sahyadri Coach 04",
          nextServiceDate: "2026-11-28",
          alertType: "Overdue",
        },
      ],
      recentTrips: [],
      recentActivity: [],
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <DashboardPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Total Vehicles")).toBeInTheDocument();
    });

    expect(screen.getByText("43%")).toBeInTheDocument();
    expect(screen.getByText(/MH04BS7740/)).toBeInTheDocument();
  });

  it("supports opening Add Vehicle modal and submitting a new vehicle", async () => {
    fleetApi.getVehicles.mockResolvedValue({
      items: [
        {
          id: 1,
          registrationNumber: "TS09EF4821",
          name: "Deccan Hauler 01",
          manufacturer: "Tata Motors",
          model: "Prima 5530.S",
          vehicleType: "Truck",
          manufacturingYear: 2023,
          fuelType: "Diesel",
          capacity: "28 Tons",
          currentOdometerKm: 64280,
          status: "Available",
          nextServiceDate: "2027-01-15",
          assignedDriver: null,
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    fleetApi.getDrivers.mockResolvedValue({
      items: [{ id: 1, name: "Arjun Reddy", status: "Available" }],
      pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    fleetApi.createVehicle.mockResolvedValue({
      id: 2,
      registrationNumber: "KA01NEW99",
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <VehiclesPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("TS09EF4821")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /add vehicle/i }));

    fireEvent.change(screen.getByLabelText(/registration number/i), {
      target: { value: "KA01NEW99" },
    });
    fireEvent.change(screen.getByLabelText(/vehicle name/i), {
      target: { value: "Metro Express" },
    });
    fireEvent.change(screen.getByLabelText(/manufacturer/i), {
      target: { value: "Tata" },
    });
    fireEvent.change(screen.getByLabelText(/^model/i), {
      target: { value: "LPT" },
    });
    fireEvent.change(screen.getByLabelText(/capacity/i), {
      target: { value: "12 Tons" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create vehicle/i }));

    await waitFor(() => {
      expect(fleetApi.createVehicle).toHaveBeenCalledWith(
        expect.objectContaining({
          registrationNumber: "KA01NEW99",
          name: "Metro Express",
        })
      );
    });
  });

  it("displays overdue maintenance alerts and records on MaintenancePage", async () => {
    fleetApi.getMaintenance.mockResolvedValue({
      items: [
        {
          id: 1,
          vehicleId: 4,
          vehicle: {
            id: 4,
            registrationNumber: "MH04BS7740",
            name: "Sahyadri Coach 04",
          },
          maintenanceType: "Brake Service",
          serviceDate: "2026-12-01",
          nextServiceDate: "2027-03-01",
          odometerAtServiceKm: 142300,
          cost: 28500,
          vendor: "Volvo Service",
          status: "In Progress",
          description: "Brake pad replacement",
        },
      ],
      summary: {
        totalSpend: 28500,
        inProgressCount: 1,
        overdueCount: 1,
        upcomingCount: 0,
        overdueVehicles: [
          {
            id: 4,
            registrationNumber: "MH04BS7740",
            name: "Sahyadri Coach 04",
            nextServiceDate: "2026-11-28",
          },
        ],
        upcomingVehicles: [],
      },
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    fleetApi.getVehicles.mockResolvedValue({ items: [] });

    render(
      <MemoryRouter>
        <ToastProvider>
          <MaintenancePage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Overdue Maintenance Alerts")).toBeInTheDocument();
    });

    expect(screen.getByText("Brake Service")).toBeInTheDocument();
  });
});
