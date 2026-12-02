import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Eye, Pencil, Trash2, Truck } from "lucide-react";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Pagination from "../components/ui/Pagination";
import { Input, Select } from "../components/ui/FormFields";
import { LoadingState, ErrorState, EmptyState } from "../components/ui/DataState";
import { useToast } from "../components/ui/useToast";
import { formatDate, formatNumber, formatCurrency } from "../utils/formatters";

const VEHICLE_TYPES = ["Truck", "Van", "Bus", "Car", "Trailer"];
const FUEL_TYPES = ["Diesel", "Petrol", "Electric", "Hybrid", "CNG"];
const VEHICLE_STATUSES = ["Available", "On Trip", "Maintenance", "Inactive"];

const EMPTY_FORM = {
  registrationNumber: "",
  name: "",
  manufacturer: "",
  model: "",
  vehicleType: "Truck",
  manufacturingYear: new Date().getFullYear(),
  fuelType: "Diesel",
  capacity: "",
  currentOdometerKm: 0,
  status: "Available",
  lastServiceDate: "",
  nextServiceDate: "",
  assignedDriverId: "",
};

export default function VehiclesPage() {
  const { notify } = useToast();
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    vehicleType: "",
    page: 1,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [detailVehicle, setDetailVehicle] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [vRes, dRes] = await Promise.all([
        fleetApi.getVehicles({
          search: filters.search || undefined,
          status: filters.status || undefined,
          vehicleType: filters.vehicleType || undefined,
          page: filters.page,
          limit: 10,
        }),
        fleetApi.getDrivers({ limit: 100 }),
      ]);
      setVehicles(vRes.items);
      setPagination(vRes.pagination);
      setDrivers(dRes.items);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load vehicles"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    window.addEventListener("fleet:demo-reset", loadData);
    return () => window.removeEventListener("fleet:demo-reset", loadData);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      registrationNumber: v.registrationNumber,
      name: v.name,
      manufacturer: v.manufacturer,
      model: v.model,
      vehicleType: v.vehicleType,
      manufacturingYear: v.manufacturingYear,
      fuelType: v.fuelType,
      capacity: v.capacity,
      currentOdometerKm: v.currentOdometerKm,
      status: v.status,
      lastServiceDate: v.lastServiceDate || "",
      nextServiceDate: v.nextServiceDate || "",
      assignedDriverId: v.assignedDriverId || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const openDetails = async (id) => {
    try {
      setDetailLoading(true);
      setDetailVehicle({ loading: true });
      const data = await fleetApi.getVehicleById(id);
      setDetailVehicle(data);
    } catch (err) {
      setDetailVehicle(null);
      notify(getErrorMessage(err, "Failed to load vehicle details"), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        manufacturingYear: Number(form.manufacturingYear),
        currentOdometerKm: Number(form.currentOdometerKm),
        assignedDriverId: form.assignedDriverId
          ? Number(form.assignedDriverId)
          : null,
        lastServiceDate: form.lastServiceDate || null,
        nextServiceDate: form.nextServiceDate || null,
      };
      if (editing) {
        await fleetApi.updateVehicle(editing.id, payload);
        notify(`Vehicle ${payload.registrationNumber} updated.`, "success");
      } else {
        await fleetApi.createVehicle(payload);
        notify(`Vehicle ${payload.registrationNumber} added.`, "success");
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save vehicle"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fleetApi.deleteVehicle(deleteTarget.id);
      notify(`Vehicle ${deleteTarget.registrationNumber} deleted.`, "success");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(getErrorMessage(err, "Failed to delete vehicle"), "error");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card bodyClassName="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))
                }
                placeholder="Search reg no, name, model..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {VEHICLE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by type"
              value={filters.vehicleType}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  vehicleType: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Types</option>
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Vehicle
          </Button>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <LoadingState label="Loading vehicles..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : vehicles.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No matching vehicles"
          description="Try clearing your search filters or add a new vehicle to the fleet."
          action={
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4" />
              Add Vehicle
            </Button>
          }
        />
      ) : (
        <Card bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Vehicle</th>
                  <th className="px-4 py-3.5 font-semibold">Specs</th>
                  <th className="px-4 py-3.5 font-semibold">Odometer</th>
                  <th className="px-4 py-3.5 font-semibold">Assigned Driver</th>
                  <th className="px-4 py-3.5 font-semibold">Next Service</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {v.registrationNumber}
                      </div>
                      <div className="text-xs text-slate-500">{v.name}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div className="font-medium text-slate-800">
                        {v.manufacturer} {v.model} ({v.manufacturingYear})
                      </div>
                      <div className="text-slate-400">
                        {v.vehicleType} · {v.fuelType} · {v.capacity}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 tabular-nums">
                      {formatNumber(v.currentOdometerKm)} km
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {v.assignedDriver ? (
                        <div>
                          <div className="font-medium text-slate-800">
                            {v.assignedDriver.name}
                          </div>
                          <div className="text-slate-400">
                            {v.assignedDriver.phone}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDate(v.nextServiceDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge status={v.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetails(v.id)}
                          title="View details"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(v)}
                          title="Edit vehicle"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(v)}
                          title="Delete vehicle"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          />
        </Card>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.registrationNumber}` : "Add New Vehicle"}
        subtitle="Registration numbers must be unique across the fleet"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Registration Number"
              name="registrationNumber"
              value={form.registrationNumber}
              onChange={(e) =>
                setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })
              }
              placeholder="TS09EF4821"
              required
            />
            <Input
              label="Vehicle Name"
              name="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Deccan Hauler 01"
              required
            />
            <Input
              label="Manufacturer"
              name="manufacturer"
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              placeholder="Tata Motors"
              required
            />
            <Input
              label="Model"
              name="model"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="Prima 5530.S"
              required
            />
            <Select
              label="Vehicle Type"
              name="vehicleType"
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
            >
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Input
              label="Manufacturing Year"
              type="number"
              name="manufacturingYear"
              min="1990"
              max={new Date().getFullYear() + 1}
              value={form.manufacturingYear}
              onChange={(e) =>
                setForm({ ...form, manufacturingYear: e.target.value })
              }
              required
            />
            <Select
              label="Fuel Type"
              name="fuelType"
              value={form.fuelType}
              onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
            >
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
            <Input
              label="Capacity"
              name="capacity"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              placeholder="28 Tons or 45 Seats"
              required
            />
            <Input
              label="Current Odometer (km)"
              type="number"
              min="0"
              name="currentOdometerKm"
              value={form.currentOdometerKm}
              onChange={(e) =>
                setForm({ ...form, currentOdometerKm: e.target.value })
              }
              required
            />
            <Select
              label="Status"
              name="status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {VEHICLE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Input
              label="Last Service Date"
              type="date"
              name="lastServiceDate"
              value={form.lastServiceDate}
              onChange={(e) =>
                setForm({ ...form, lastServiceDate: e.target.value })
              }
            />
            <Input
              label="Next Service Date"
              type="date"
              name="nextServiceDate"
              value={form.nextServiceDate}
              onChange={(e) =>
                setForm({ ...form, nextServiceDate: e.target.value })
              }
            />
            <Select
              label="Assigned Driver"
              name="assignedDriverId"
              value={form.assignedDriverId}
              onChange={(e) =>
                setForm({ ...form, assignedDriverId: e.target.value })
              }
              className="sm:col-span-2"
            >
              <option value="">Unassigned</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.status})
                </option>
              ))}
            </Select>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Create Vehicle"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        open={Boolean(detailVehicle)}
        onClose={() => setDetailVehicle(null)}
        title={
          detailVehicle?.registrationNumber
            ? `${detailVehicle.registrationNumber} — ${detailVehicle.name}`
            : "Vehicle Details"
        }
        size="lg"
      >
        {detailLoading ? (
          <LoadingState label="Loading vehicle profile..." />
        ) : detailVehicle && !detailVehicle.loading ? (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <div className="mt-1">
                  <Badge status={detailVehicle.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Make & Model</p>
                <p className="mt-1 font-medium text-slate-900">
                  {detailVehicle.manufacturer} {detailVehicle.model}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Odometer</p>
                <p className="mt-1 font-medium text-slate-900 tabular-nums">
                  {formatNumber(detailVehicle.currentOdometerKm)} km
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Fuel & Capacity</p>
                <p className="mt-1 font-medium text-slate-900">
                  {detailVehicle.fuelType} · {detailVehicle.capacity}
                </p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Recent Trips
              </h4>
              {detailVehicle.recentTrips?.length ? (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {detailVehicle.recentTrips.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {t.tripCode}
                        </span>{" "}
                        · {t.source} → {t.destination}
                        <span className="ml-2 text-slate-400">
                          ({t.driverName})
                        </span>
                      </div>
                      <Badge status={t.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No trips recorded.</p>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Maintenance History
              </h4>
              {detailVehicle.maintenanceHistory?.length ? (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {detailVehicle.maintenanceHistory.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {m.maintenanceType}
                        </span>{" "}
                        · {formatDate(m.serviceDate)}
                        <span className="ml-2 text-slate-500">
                          {m.description}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-medium tabular-nums">
                          {formatCurrency(m.cost)}
                        </span>
                        <Badge status={m.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  No maintenance records logged.
                </p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Vehicle"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.registrationNumber} (${deleteTarget.name})? Vehicles with existing trip history cannot be deleted.`
            : ""
        }
        confirmLabel="Delete Vehicle"
      />
    </div>
  );
}
