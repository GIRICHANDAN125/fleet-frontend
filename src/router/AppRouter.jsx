import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import ArchitecturePage from "../pages/ArchitecturePage";
import DashboardPage from "../pages/DashboardPage";
import VehiclesPage from "../pages/VehiclesPage";
import DriversPage from "../pages/DriversPage";
import TripsPage from "../pages/TripsPage";
import TrackingPage from "../pages/TrackingPage";
import MaintenancePage from "../pages/MaintenancePage";
import ReportsPage from "../pages/ReportsPage";
import AccountPage from "../pages/AccountPage";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Enterprise Homepage, Architecture & Optional Login */}
        <Route path="/" element={<HomePage />} />
        <Route path="/architecture" element={<ArchitecturePage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Operational Fleet Management Application (Guest or Authenticated) */}
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="drivers" element={<DriversPage />} />
          <Route path="trips" element={<TripsPage />} />
          <Route path="tracking" element={<TrackingPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="account" element={<AccountPage />} />
        </Route>

        {/* Clean redirects for direct module URLs */}
        <Route path="/vehicles" element={<Navigate to="/app/vehicles" replace />} />
        <Route path="/drivers" element={<Navigate to="/app/drivers" replace />} />
        <Route path="/trips" element={<Navigate to="/app/trips" replace />} />
        <Route path="/tracking" element={<Navigate to="/app/tracking" replace />} />
        <Route path="/maintenance" element={<Navigate to="/app/maintenance" replace />} />
        <Route path="/reports" element={<Navigate to="/app/reports" replace />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
