import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Wrench,
  AlertTriangle,
  CalendarClock,
  IndianRupee,
  Pencil,
  Trash2,
} from "lucide-react";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import StatCard from "../components/ui/StatCard";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Pagination from "../components/ui/Pagination";
import { Input, Select, Textarea } from "../components/ui/FormFields";
import { LoadingState, ErrorState, EmptyState } from "../components/ui/DataState";
import { useToast } from "../components/ui/useToast";
import { formatCurrency, formatDate, formatNumber } from "../utils/formatters";

const MAINTENANCE_TYPES = [
  "Preventive Service",
  "Oil Change",
  "Brake Service",
  "Tire Replacement",
  "Engine Repair",
  "Inspection",
  "Electrical",
  "Other",
];
const MAINTENANCE_STATUSES = ["Scheduled", "In Progress", "Completed"];

const EMPTY_FORM = {
  vehicleId: "",
  maintenanceType: "Preventive Service",
  serviceDate: new Date().toISOString().slice(0, 10),
  nextServiceDate: "",
  odometerAtServiceKm: "",
  cost: 0,
  vendor: "",
  status: "Completed",
  description: "",
};

export default function MaintenancePage() {
  const { notify } = useToast();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    vehicleId: "",
    page: 1,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [mRes, vRes] = await Promise.all([
        fleetApi.getMaintenance({
          search: filters.search || undefined,
          status: filters.status || undefined,
          vehicleId: filters.vehicleId || undefined,
          page: filters.page,
          limit: 10,
        }),
        fleetApi.getVehicles({ limit: 100 }),
      ]);
      setRecords(mRes.items);
      setSummary(mRes.summary);
      setPagination(mRes.pagination);
      setVehicles(vRes.items);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load maintenance records"));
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

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      vehicleId: String(m.vehicleId),
      maintenanceType: m.maintenanceType,
      serviceDate: m.serviceDate ? String(m.serviceDate).slice(0, 10) : "",
      nextServiceDate: m.nextServiceDate
        ? String(m.nextServiceDate).slice(0, 10)
        : "",
      odometerAtServiceKm:
        m.odometerAtServiceKm != null ? String(m.odometerAtServiceKm) : "",
      cost: m.cost,
      vendor: m.vendor || "",
      status: m.status,
      description: m.description,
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
        ...form,
        vehicleId: Number(form.vehicleId),
        cost: Number(form.cost),
        odometerAtServiceKm: form.odometerAtServiceKm
          ? Number(form.odometerAtServiceKm)
          : null,
        nextServiceDate: form.nextServiceDate || null,
      };
      if (editing) {
        await fleetApi.updateMaintenance(editing.id, payload);
        notify("Maintenance record updated.", "success");
      } else {
        await fleetApi.createMaintenance(payload);
        notify("Maintenance record logged.", "success");
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save maintenance record"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fleetApi.deleteMaintenance(deleteTarget.id);
      notify("Maintenance record deleted.", "success");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(getErrorMessage(err, "Failed to delete record"), "error");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Maintenance Spend"
            value={formatCurrency(summary.totalSpend)}
            subtitle="Across all recorded services"
            icon={IndianRupee}
            tone="blue"
          />
          <StatCard
            label="Active Workshop Jobs"
            value={summary.inProgressCount}
            subtitle="Vehicles currently in maintenance"
            icon={Wrench}
            tone="amber"
          />
          <StatCard
            label="Upcoming Services (30d)"
            value={summary.upcomingCount}
            subtitle="Scheduled service intervals"
            icon={CalendarClock}
            tone="indigo"
          />
          <StatCard
            label="Overdue Services"
            value={summary.overdueCount}
            subtitle="Past next service date"
            icon={AlertTriangle}
            tone={summary.overdueCount > 0 ? "rose" : "emerald"}
          />
        </div>
      )}

      {/* Overdue & Upcoming Banner */}
      {summary &&
        (summary.overdueVehicles.length > 0 ||
          summary.upcomingVehicles.length > 0) && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {summary.overdueVehicles.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
                  <AlertTriangle className="h-4 w-4" />
                  Overdue Maintenance Alerts
                </div>
                <div className="mt-2 space-y-1.5">
                  {summary.overdueVehicles.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between text-xs text-rose-900"
                    >
                      <span>
                        <span className="font-semibold">
                          {v.registrationNumber}
                        </span>{" "}
                        — {v.name}
                      </span>
                      <span className="font-medium">
                        Was due {formatDate(v.nextServiceDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {summary.upcomingVehicles.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                  <CalendarClock className="h-4 w-4" />
                  Upcoming Service Due (Next 30 Days)
                </div>
                <div className="mt-2 space-y-1.5">
                  {summary.upcomingVehicles.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between text-xs text-amber-900"
                    >
                      <span>
                        <span className="font-semibold">
                          {v.registrationNumber}
                        </span>{" "}
                        — {v.name}
                      </span>
                      <span className="font-medium">
                        Due {formatDate(v.nextServiceDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {/* Filters */}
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
                placeholder="Search service, vendor, vehicle..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by maintenance status"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="">All Statuses</option>
              {MAINTENANCE_STATUSES.map((s) => (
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
          </div>

          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Log Maintenance
          </Button>
        </div>
      </Card>

      {/* Table */}
      {loading ? (
        <LoadingState label="Loading maintenance logs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No maintenance records"
          description="Log preventive service, repairs, or inspections for your fleet vehicles."
          action={
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4" />
              Log Maintenance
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
                  <th className="px-4 py-3.5 font-semibold">Service Type & Notes</th>
                  <th className="px-4 py-3.5 font-semibold">Dates</th>
                  <th className="px-4 py-3.5 font-semibold">Odometer</th>
                  <th className="px-4 py-3.5 font-semibold">Cost</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {m.vehicle.registrationNumber}
                      </div>
                      <div className="text-xs text-slate-500">{m.vehicle.name}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-semibold text-slate-800">
                        {m.maintenanceType}
                      </div>
                      <div className="max-w-xs truncate text-slate-500">
                        {m.description}
                      </div>
                      {m.vendor && (
                        <div className="text-slate-400">Vendor: {m.vendor}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>Service: {formatDate(m.serviceDate)}</div>
                      <div className="text-slate-400">
                        Next: {formatDate(m.nextServiceDate)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                      {m.odometerAtServiceKm != null
                        ? `${formatNumber(m.odometerAtServiceKm)} km`
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(m.cost)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge status={m.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          title="Edit record"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          title="Delete record"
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

      {/* Create/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Maintenance Record" : "Log Vehicle Maintenance"}
        subtitle="In Progress records automatically mark the vehicle under Maintenance"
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
              label="Maintenance Type"
              name="maintenanceType"
              value={form.maintenanceType}
              onChange={(e) =>
                setForm({ ...form, maintenanceType: e.target.value })
              }
            >
              {MAINTENANCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>

            <Input
              label="Service Date"
              type="date"
              name="serviceDate"
              value={form.serviceDate}
              onChange={(e) =>
                setForm({ ...form, serviceDate: e.target.value })
              }
              required
            />

            <Input
              label="Next Service Due Date"
              type="date"
              name="nextServiceDate"
              value={form.nextServiceDate}
              onChange={(e) =>
                setForm({ ...form, nextServiceDate: e.target.value })
              }
            />

            <Input
              label="Cost (INR)"
              type="number"
              min="0"
              name="cost"
              value={form.cost}
              onChange={(e) => setForm({ ...form, cost: e.target.value })}
              required
            />

            <Input
              label="Odometer at Service (km)"
              type="number"
              min="0"
              name="odometerAtServiceKm"
              value={form.odometerAtServiceKm}
              onChange={(e) =>
                setForm({ ...form, odometerAtServiceKm: e.target.value })
              }
            />

            <Input
              label="Service Center / Vendor"
              name="vendor"
              value={form.vendor}
              onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              placeholder="Tata FleetCare Hyderabad"
            />

            <Select
              label="Status"
              name="status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {MAINTENANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>

            <Textarea
              label="Work Description"
              name="description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Describe parts replaced, inspection findings, or repair details..."
              required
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
              {editing ? "Save Changes" : "Create Record"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Maintenance Record"
        message="Remove this maintenance record? If it was In Progress, the vehicle will return to Available."
        confirmLabel="Delete Record"
      />
    </div>
  );
}
