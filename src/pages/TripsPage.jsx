import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Play,
  CheckCircle2,
  XCircle,
  MapPin,
  Pencil,
  Trash2,
  Route,
} from "lucide-react";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Pagination from "../components/ui/Pagination";
import { Input, Select, Textarea } from "../components/ui/FormFields";
import { LoadingState, ErrorState, EmptyState } from "../components/ui/DataState";
import { useToast } from "../components/ui/useToast";
import {
  formatDateTime,
  formatDuration,
  toDatetimeLocalInput,
} from "../utils/formatters";

const TRIP_STATUSES = ["Scheduled", "In Progress", "Completed", "Cancelled"];

function defaultSchedule() {
  const dep = new Date(Date.now() + 2 * 3600 * 1000);
  const arr = new Date(Date.now() + 8 * 3600 * 1000);
  return {
    scheduledDeparture: toDatetimeLocalInput(dep.toISOString()),
    scheduledArrival: toDatetimeLocalInput(arr.toISOString()),
  };
}

export default function TripsPage() {
  const navigate = useNavigate();
  const { notify } = useToast();

  const [trips, setTrips] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    vehicleId: "",
    driverId: "",
    fromDate: "",
    page: 1,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    vehicleId: "",
    driverId: "",
    source: "",
    destination: "",
    ...defaultSchedule(),
    estimatedDistanceKm: "",
    status: "Scheduled",
    notes: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeForm, setCompleteForm] = useState({
    actualDistanceKm: "",
    actualDurationMin: "",
  });
  const [completing, setCompleting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [tRes, vRes, dRes] = await Promise.all([
        fleetApi.getTrips({
          search: filters.search || undefined,
          status: filters.status || undefined,
          vehicleId: filters.vehicleId || undefined,
          driverId: filters.driverId || undefined,
          fromDate: filters.fromDate || undefined,
          page: filters.page,
          limit: 10,
        }),
        fleetApi.getVehicles({ limit: 100 }),
        fleetApi.getDrivers({ limit: 100 }),
      ]);
      setTrips(tRes.items);
      setPagination(tRes.pagination);
      setVehicles(vRes.items);
      setDrivers(dRes.items);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load trips"));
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
    setForm({
      vehicleId: "",
      driverId: "",
      source: "",
      destination: "",
      ...defaultSchedule(),
      estimatedDistanceKm: "",
      status: "Scheduled",
      notes: "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      vehicleId: String(t.vehicleId),
      driverId: String(t.driverId),
      source: t.source,
      destination: t.destination,
      scheduledDeparture: toDatetimeLocalInput(t.scheduledDeparture),
      scheduledArrival: toDatetimeLocalInput(t.scheduledArrival),
      estimatedDistanceKm: t.estimatedDistanceKm || "",
      status: t.status,
      notes: t.notes || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        vehicleId: Number(form.vehicleId),
        driverId: Number(form.driverId),
        source: form.source,
        destination: form.destination,
        scheduledDeparture: new Date(form.scheduledDeparture).toISOString(),
        scheduledArrival: new Date(form.scheduledArrival).toISOString(),
        estimatedDistanceKm: form.estimatedDistanceKm
          ? Number(form.estimatedDistanceKm)
          : null,
        notes: form.notes,
      };

      if (editing) {
        await fleetApi.updateTrip(editing.id, payload);
        notify(`Trip ${editing.tripCode} updated.`, "success");
      } else {
        const created = await fleetApi.createTrip({
          ...payload,
          status: form.status,
        });
        notify(`Trip ${created.tripCode} created.`, "success");
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save trip"));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (trip, nextStatus) => {
    if (nextStatus === "Completed") {
      const elapsedMin = trip.actualDeparture
        ? Math.max(
            15,
            Math.round(
              (Date.now() - new Date(trip.actualDeparture).getTime()) / 60000
            )
          )
        : 240;
      setCompleteTarget(trip);
      setCompleteForm({
        actualDistanceKm: trip.estimatedDistanceKm || 150,
        actualDurationMin: elapsedMin,
      });
      return;
    }

    try {
      await fleetApi.changeTripStatus(trip.id, { status: nextStatus });
      notify(`Trip ${trip.tripCode} marked ${nextStatus}.`, "success");
      loadData();
    } catch (err) {
      notify(getErrorMessage(err, "Failed to update trip status"), "error");
    }
  };

  const submitComplete = async (e) => {
    e.preventDefault();
    if (!completeTarget) return;
    setCompleting(true);
    try {
      await fleetApi.changeTripStatus(completeTarget.id, {
        status: "Completed",
        actualDistanceKm: Number(completeForm.actualDistanceKm),
        actualDurationMin: Number(completeForm.actualDurationMin),
      });
      notify(
        `Trip ${completeTarget.tripCode} completed and odometer updated.`,
        "success"
      );
      setCompleteTarget(null);
      loadData();
    } catch (err) {
      notify(getErrorMessage(err, "Failed to complete trip"), "error");
    } finally {
      setCompleting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fleetApi.deleteTrip(deleteTarget.id);
      notify(`Trip ${deleteTarget.tripCode} deleted.`, "success");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(getErrorMessage(err, "Failed to delete trip"), "error");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card bodyClassName="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))
                }
                placeholder="Search code, city..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by trip status"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="">All Statuses</option>
              {TRIP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by vehicle"
              value={filters.vehicleId}
              onChange={(e) =>
                setFilters((f) => ({ ...f, vehicleId: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="">All Vehicles</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by driver"
              value={filters.driverId}
              onChange={(e) =>
                setFilters((f) => ({ ...f, driverId: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="">All Drivers</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Filter from date"
              value={filters.fromDate}
              onChange={(e) =>
                setFilters((f) => ({ ...f, fromDate: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            />
          </div>

          <Button onClick={openCreate} className="shrink-0">
            <Plus className="h-4 w-4" />
            Create Trip
          </Button>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading trips..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : trips.length === 0 ? (
        <EmptyState
          icon={Route}
          title="No trips found"
          description="Schedule a new trip or clear your current filters."
          action={
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4" />
              Create Trip
            </Button>
          }
        />
      ) : (
        <Card bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Trip & Route</th>
                  <th className="px-4 py-3.5 font-semibold">Vehicle & Driver</th>
                  <th className="px-4 py-3.5 font-semibold">Schedule</th>
                  <th className="px-4 py-3.5 font-semibold">Distance / Duration</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {t.tripCode} · {t.source} → {t.destination}
                      </div>
                      {t.notes && (
                        <div className="mt-0.5 max-w-xs truncate text-xs text-slate-400">
                          {t.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-medium text-slate-800">
                        {t.vehicle.registrationNumber} ({t.vehicle.vehicleType})
                      </div>
                      <div className="text-slate-500">{t.driver.name}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>Dep: {formatDateTime(t.scheduledDeparture)}</div>
                      <div className="text-slate-400">
                        Arr: {formatDateTime(t.scheduledArrival)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 tabular-nums">
                      <div>
                        {t.actualDistanceKm != null
                          ? `${t.actualDistanceKm} km (actual)`
                          : t.estimatedDistanceKm
                          ? `~${t.estimatedDistanceKm} km (est.)`
                          : "—"}
                      </div>
                      {t.actualDurationMin != null && (
                        <div className="text-slate-400">
                          {formatDuration(t.actualDurationMin)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge status={t.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {t.status === "Scheduled" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(t, "In Progress")}
                            title="Start trip"
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                          >
                            <Play className="h-3 w-3" />
                            Start
                          </button>
                        )}
                        {t.status === "In Progress" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(t, "Completed")}
                              title="Complete trip"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Complete
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/app/tracking?vehicleId=${t.vehicleId}`)
                              }
                              title="Track on live map"
                              className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                            >
                              <MapPin className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {(t.status === "Scheduled" || t.status === "In Progress") && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(t, "Cancelled")}
                              title="Cancel trip"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(t)}
                              title="Edit trip"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {t.status !== "In Progress" && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(t)}
                            title="Delete trip"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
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

      {/* Create/Edit Trip Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.tripCode}` : "Schedule New Trip"}
        subtitle="Overlapping active assignments for the same vehicle or driver are automatically prevented"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Vehicle"
              name="vehicleId"
              value={form.vehicleId}
              onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
              required
            >
              <option value="">Select vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} — {v.name} ({v.status})
                </option>
              ))}
            </Select>

            <Select
              label="Driver"
              name="driverId"
              value={form.driverId}
              onChange={(e) => setForm({ ...form, driverId: e.target.value })}
              required
            >
              <option value="">Select driver</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.status})
                </option>
              ))}
            </Select>

            <Input
              label="Source City / Hub"
              name="source"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              placeholder="Hyderabad"
              required
            />

            <Input
              label="Destination City / Hub"
              name="destination"
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              placeholder="Bengaluru"
              required
            />

            <Input
              label="Scheduled Departure"
              type="datetime-local"
              name="scheduledDeparture"
              value={form.scheduledDeparture}
              onChange={(e) =>
                setForm({ ...form, scheduledDeparture: e.target.value })
              }
              required
            />

            <Input
              label="Scheduled Arrival"
              type="datetime-local"
              name="scheduledArrival"
              value={form.scheduledArrival}
              onChange={(e) =>
                setForm({ ...form, scheduledArrival: e.target.value })
              }
              required
            />

            <Input
              label="Estimated Distance (km, optional)"
              type="number"
              min="1"
              name="estimatedDistanceKm"
              value={form.estimatedDistanceKm}
              onChange={(e) =>
                setForm({ ...form, estimatedDistanceKm: e.target.value })
              }
              placeholder="Auto-calculated if left blank"
            />

            {!editing && (
              <Select
                label="Initial Status"
                name="status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Scheduled">Scheduled</option>
                <option value="In Progress">In Progress (Start Immediately)</option>
              </Select>
            )}

            <Textarea
              label="Dispatch Notes"
              name="notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Cargo type, corridor instructions, or consignee notes..."
              className="sm:col-span-2"
            />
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
              {editing ? "Update Trip" : "Create Trip"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Complete Trip Modal */}
      <Modal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title={
          completeTarget
            ? `Complete ${completeTarget.tripCode}`
            : "Complete Trip"
        }
        subtitle="Record actual distance and duration to update fleet odometer and analytics"
        size="sm"
      >
        <form onSubmit={submitComplete} className="space-y-4">
          <Input
            label="Actual Distance Travelled (km)"
            type="number"
            min="1"
            value={completeForm.actualDistanceKm}
            onChange={(e) =>
              setCompleteForm({ ...completeForm, actualDistanceKm: e.target.value })
            }
            required
          />
          <Input
            label="Actual Duration (minutes)"
            type="number"
            min="1"
            value={completeForm.actualDurationMin}
            onChange={(e) =>
              setCompleteForm({
                ...completeForm,
                actualDurationMin: e.target.value,
              })
            }
            required
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => setCompleteTarget(null)}
              disabled={completing}
            >
              Cancel
            </Button>
            <Button type="submit" loading={completing}>
              Mark Completed
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Trip"
        message={
          deleteTarget
            ? `Delete trip ${deleteTarget.tripCode} (${deleteTarget.source} → ${deleteTarget.destination})?`
            : ""
        }
        confirmLabel="Delete Trip"
      />
    </div>
  );
}
