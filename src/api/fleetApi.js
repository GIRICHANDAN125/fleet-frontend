import { apiClient } from "./client";

const unwrap = (promise) => promise.then((res) => res.data.data);

export const fleetApi = {
  // Authentication (authorized accounts only; public registration disabled)
  authLogin: (payload) => unwrap(apiClient.post("/auth/login", payload)),
  authMe: () => unwrap(apiClient.get("/auth/me")),
  getAccountOverview: () => unwrap(apiClient.get("/auth/account")),

  // Public Service Inquiries & Admin Review
  submitInquiry: (payload) => unwrap(apiClient.post("/inquiries", payload)),
  getInquiries: (params) => unwrap(apiClient.get("/inquiries", { params })),
  updateInquiryStatus: (id, status) =>
    unwrap(apiClient.patch(`/inquiries/${id}/status`, { status })),

  // Dashboard & Reports
  getDashboard: () => unwrap(apiClient.get("/dashboard")),
  getReports: () => unwrap(apiClient.get("/reports")),

  // Vehicles
  getVehicles: (params) => unwrap(apiClient.get("/vehicles", { params })),
  getVehicleById: (id) => unwrap(apiClient.get(`/vehicles/${id}`)),
  createVehicle: (payload) => unwrap(apiClient.post("/vehicles", payload)),
  updateVehicle: (id, payload) => unwrap(apiClient.put(`/vehicles/${id}`, payload)),
  deleteVehicle: (id) => unwrap(apiClient.delete(`/vehicles/${id}`)),

  // Drivers
  getDrivers: (params) => unwrap(apiClient.get("/drivers", { params })),
  getDriverById: (id) => unwrap(apiClient.get(`/drivers/${id}`)),
  createDriver: (payload) => unwrap(apiClient.post("/drivers", payload)),
  updateDriver: (id, payload) => unwrap(apiClient.put(`/drivers/${id}`, payload)),
  deleteDriver: (id) => unwrap(apiClient.delete(`/drivers/${id}`)),

  // Trips
  getTrips: (params) => unwrap(apiClient.get("/trips", { params })),
  getTripById: (id) => unwrap(apiClient.get(`/trips/${id}`)),
  createTrip: (payload) => unwrap(apiClient.post("/trips", payload)),
  updateTrip: (id, payload) => unwrap(apiClient.put(`/trips/${id}`, payload)),
  changeTripStatus: (id, payload) =>
    unwrap(apiClient.patch(`/trips/${id}/status`, payload)),
  deleteTrip: (id) => unwrap(apiClient.delete(`/trips/${id}`)),

  // Maintenance
  getMaintenance: (params) => unwrap(apiClient.get("/maintenance", { params })),
  createMaintenance: (payload) => unwrap(apiClient.post("/maintenance", payload)),
  updateMaintenance: (id, payload) =>
    unwrap(apiClient.put(`/maintenance/${id}`, payload)),
  deleteMaintenance: (id) => unwrap(apiClient.delete(`/maintenance/${id}`)),

  // Tracking & Simulation
  getTracking: () => unwrap(apiClient.get("/tracking")),
  getVehicleLocationHistory: (vehicleId, limit = 50) =>
    unwrap(apiClient.get(`/tracking/vehicles/${vehicleId}/history`, { params: { limit } })),
  stepSimulation: () => unwrap(apiClient.post("/tracking/simulate/step")),
  toggleSimulation: (running) =>
    unwrap(apiClient.post("/tracking/simulate/toggle", { running })),
};
