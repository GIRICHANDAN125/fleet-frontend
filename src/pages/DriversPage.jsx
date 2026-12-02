import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Eye, Pencil, Trash2, Users } from "lucide-react";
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
import {
  formatDate,
  isDatePast,
  isLicenseExpiringSoon,
} from "../utils/formatters";

const DRIVER_STATUSES = ["Available", "On Trip", "Off Duty"];

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  licenseNumber: "",
  licenseExpiry: "",
  experienceYears: 1,
  status: "Available",
};

export default function DriversPage() {
  const { notify } = useToast();
  const [drivers, setDrivers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({ search: "", status: "", page: 1 });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [detailDriver, setDetailDriver] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDrivers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fleetApi.getDrivers({
        search: filters.search || undefined,
        status: filters.status || undefined,
        page: filters.page,
        limit: 10,
      });
      setDrivers(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load drivers"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  useEffect(() => {
    window.addEventListener("fleet:demo-reset", loadDrivers);
    return () => window.removeEventListener("fleet:demo-reset", loadDrivers);
  }, [loadDrivers]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      name: d.name,
      phone: d.phone,
      email: d.email || "",
      licenseNumber: d.licenseNumber,
      licenseExpiry: d.licenseExpiry ? String(d.licenseExpiry).slice(0, 10) : "",
      experienceYears: d.experienceYears,
      status: d.status,
    });
    setFormError("");
    setFormOpen(true);
  };

  const openDetails = async (id) => {
    try {
      setDetailLoading(true);
      setDetailDriver({ loading: true });
      const data = await fleetApi.getDriverById(id);
      setDetailDriver(data);
    } catch (err) {
      setDetailDriver(null);
      notify(getErrorMessage(err, "Failed to load driver details"), "error");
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
        experienceYears: Number(form.experienceYears),
      };
      if (editing) {
        await fleetApi.updateDriver(editing.id, payload);
        notify(`Driver ${payload.name} updated.`, "success");
      } else {
        await fleetApi.createDriver(payload);
        notify(`Driver ${payload.name} added.`, "success");
      }
      setFormOpen(false);
      loadDrivers();
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save driver"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fleetApi.deleteDriver(deleteTarget.id);
      notify(`Driver ${deleteTarget.name} removed.`, "success");
      setDeleteTarget(null);
      loadDrivers();
    } catch (err) {
      notify(getErrorMessage(err, "Failed to delete driver"), "error");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card bodyClassName="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))
                }
                placeholder="Search name, phone, license..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <select
              aria-label="Filter drivers by status"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {DRIVER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Driver
          </Button>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading drivers..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDrivers} />
      ) : drivers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No drivers found"
          description="Adjust your search or add a new driver to the roster."
          action={
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4" />
              Add Driver
            </Button>
          }
        />
      ) : (
        <Card bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Driver</th>
                  <th className="px-4 py-3.5 font-semibold">License</th>
                  <th className="px-4 py-3.5 font-semibold">Experience</th>
                  <th className="px-4 py-3.5 font-semibold">Assigned Vehicle</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drivers.map((d) => {
                  const expired = isDatePast(d.licenseExpiry);
                  const expiringSoon = isLicenseExpiringSoon(d.licenseExpiry);
                  return (
                    <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{d.name}</div>
                        <div className="text-xs text-slate-500">{d.phone}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-medium text-slate-800">
                          {d.licenseNumber}
                        </div>
                        <div
                          className={`mt-0.5 ${
                            expired
                              ? "font-medium text-rose-600"
                              : expiringSoon
                              ? "font-medium text-amber-600"
                              : "text-slate-400"
                          }`}
                        >
                          Exp: {formatDate(d.licenseExpiry)}
                          {expired
                            ? " (Expired)"
                            : expiringSoon
                            ? " (Expiring Soon)"
                            : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700 tabular-nums">
                        {d.experienceYears} yrs
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {d.assignedVehicle ? (
                          <div>
                            <div className="font-medium text-slate-800">
                              {d.assignedVehicle.registrationNumber}
                            </div>
                            <div className="text-slate-400">
                              {d.assignedVehicle.name}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">None assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge status={d.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetails(d.id)}
                            title="View details"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(d)}
                            title="Edit driver"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(d)}
                            title="Delete driver"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          />
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add New Driver"}
        subtitle="Only essential operational contact and license data is stored"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              name="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Arjun Reddy"
              required
            />
            <Input
              label="Contact Phone"
              name="phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98490 11223"
              required
            />
            <Input
              label="Work Email (optional)"
              type="email"
              name="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="driver@fleetops.demo"
            />
            <Input
              label="License Number"
              name="licenseNumber"
              value={form.licenseNumber}
              onChange={(e) =>
                setForm({ ...form, licenseNumber: e.target.value.toUpperCase() })
              }
              placeholder="TS09-2019-004512"
              required
            />
            <Input
              label="License Expiry Date"
              type="date"
              name="licenseExpiry"
              value={form.licenseExpiry}
              onChange={(e) =>
                setForm({ ...form, licenseExpiry: e.target.value })
              }
              required
            />
            <Input
              label="Experience (Years)"
              type="number"
              min="0"
              max="60"
              name="experienceYears"
              value={form.experienceYears}
              onChange={(e) =>
                setForm({ ...form, experienceYears: e.target.value })
              }
              required
            />
            <Select
              label="Availability Status"
              name="status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="sm:col-span-2"
            >
              {DRIVER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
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
              {editing ? "Save Changes" : "Create Driver"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailDriver)}
        onClose={() => setDetailDriver(null)}
        title={detailDriver?.name || "Driver Profile"}
        size="lg"
      >
        {detailLoading ? (
          <LoadingState label="Loading driver profile..." />
        ) : detailDriver && !detailDriver.loading ? (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <div className="mt-1">
                  <Badge status={detailDriver.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="mt-1 font-medium text-slate-900">
                  {detailDriver.phone}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">License</p>
                <p className="mt-1 font-medium text-slate-900">
                  {detailDriver.licenseNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Assigned Vehicle</p>
                <p className="mt-1 font-medium text-slate-900">
                  {detailDriver.assignedVehicle?.registrationNumber || "None"}
                </p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Trip History
              </h4>
              {detailDriver.recentTrips?.length ? (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {detailDriver.recentTrips.map((t) => (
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
                          ({t.vehicleRegistration})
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
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Driver"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.name}? Drivers with existing trip history cannot be deleted.`
            : ""
        }
        confirmLabel="Delete Driver"
      />
    </div>
  );
}
