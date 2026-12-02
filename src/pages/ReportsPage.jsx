import { useCallback, useEffect, useState } from "react";
import {
  Download,
  Route,
  CheckCircle2,
  IndianRupee,
  Clock,
} from "lucide-react";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import StatCard from "../components/ui/StatCard";
import { LoadingState, ErrorState } from "../components/ui/DataState";
import { DonutBreakdown, HorizontalBarChart } from "../components/charts/FleetCharts";
import {
  formatCurrency,
  formatDuration,
  formatNumber,
} from "../utils/formatters";

const STATUS_COLORS = {
  Available: "#10b981",
  "On Trip": "#2563eb",
  Maintenance: "#f59e0b",
  Inactive: "#94a3b8",
  Scheduled: "#6366f1",
  "In Progress": "#2563eb",
  Completed: "#10b981",
  Cancelled: "#f43f5e",
};

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fleetApi.getReports();
      setReports(data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load fleet analytics"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
    window.addEventListener("fleet:demo-reset", loadReports);
    return () => window.removeEventListener("fleet:demo-reset", loadReports);
  }, [loadReports]);

  const exportCsv = () => {
    if (!reports) return;
    const headers = [
      "Registration",
      "Vehicle Name",
      "Type",
      "Status",
      "Odometer (km)",
      "Total Trips",
      "Completed Trips",
      "Distance Travelled (km)",
      "Maintenance Cost (INR)",
      "Utilization (%)",
    ];
    const rows = reports.vehicleUtilization.map((v) => [
      v.registrationNumber,
      v.name,
      v.vehicleType,
      v.status,
      v.odometerKm,
      v.totalTrips,
      v.completedTrips,
      v.distanceTravelledKm,
      v.maintenanceCost,
      v.utilizationPct,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fleet-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Generating fleet reports from database..." />;
  if (error) return <ErrorState message={error} onRetry={loadReports} />;
  if (!reports) return null;

  const {
    summary,
    vehicleStatusDistribution,
    tripCompletionStats,
    vehicleUtilization,
    maintenanceExpenses,
    driverTripStats,
  } = reports;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          All analytics below are computed live from relational database records.
        </p>
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          <Download className="h-3.5 w-3.5" />
          Export Vehicle Report (CSV)
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Distance Travelled"
          value={`${formatNumber(summary.totalDistanceTravelledKm)} km`}
          subtitle={`Avg ${formatNumber(summary.averageTripDistanceKm)} km / completed trip`}
          icon={Route}
          tone="blue"
        />
        <StatCard
          label="Trip Completion Rate"
          value={`${summary.tripCompletionRatePct}%`}
          subtitle="Completed vs cancelled trips"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Total Maintenance Spend"
          value={formatCurrency(summary.totalMaintenanceSpend)}
          subtitle={`Avg ${formatCurrency(summary.averageMaintenanceCost)} / service`}
          icon={IndianRupee}
          tone="amber"
        />
        <StatCard
          label="Avg Trip Duration"
          value={formatDuration(summary.averageTripDurationMin)}
          subtitle="Across completed trips"
          icon={Clock}
          tone="indigo"
        />
      </div>

      {/* Distribution & Expenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Vehicle Status Distribution">
          <DonutBreakdown
            totalLabel="Vehicles"
            items={vehicleStatusDistribution.map((d) => ({
              label: d.status,
              value: d.count,
              color: STATUS_COLORS[d.status] || "#64748b",
            }))}
          />
        </Card>

        <Card title="Trip Completion Statistics">
          <HorizontalBarChart
            items={tripCompletionStats.map((d) => ({
              label: d.status,
              value: d.count,
              color: STATUS_COLORS[d.status] || "#64748b",
            }))}
          />
        </Card>

        <Card title="Maintenance Expenses by Type">
          <HorizontalBarChart
            items={maintenanceExpenses.byType.map((d) => ({
              label: d.type,
              value: d.cost,
              color: "#f59e0b",
            }))}
            valueFormatter={formatCurrency}
          />
        </Card>

        <Card title="Distance Travelled by Vehicle (km)">
          <HorizontalBarChart
            items={vehicleUtilization
              .slice()
              .sort((a, b) => b.distanceTravelledKm - a.distanceTravelledKm)
              .map((v) => ({
                label: `${v.registrationNumber} (${v.name})`,
                value: v.distanceTravelledKm,
                color: "#2563eb",
              }))}
            valueFormatter={(val) => `${formatNumber(val)} km`}
          />
        </Card>
      </div>

      {/* Vehicle Utilization Table */}
      <Card
        title="Vehicle Utilization & Cost Breakdown"
        subtitle="Trips completed, distance travelled, and maintenance spend per asset"
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Vehicle</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Odometer</th>
                <th className="px-4 py-3 font-semibold">Trips (Done / Total)</th>
                <th className="px-4 py-3 font-semibold">Distance</th>
                <th className="px-4 py-3 font-semibold">Maint. Spend</th>
                <th className="px-5 py-3 font-semibold">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicleUtilization.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-slate-900">
                      {v.registrationNumber}
                    </div>
                    <div className="text-slate-500">
                      {v.name} · {v.vehicleType}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={v.status} />
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-700">
                    {formatNumber(v.odometerKm)} km
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-700">
                    {v.completedTrips} / {v.totalTrips}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-medium text-slate-900">
                    {formatNumber(v.distanceTravelledKm)} km
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-700">
                    {formatCurrency(v.maintenanceCost)}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${v.utilizationPct}%` }}
                        />
                      </div>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {v.utilizationPct}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Driver Trip Statistics */}
      <Card
        title="Driver Trip Statistics"
        subtitle="Trip volume and distance performance per driver"
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Driver</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Experience</th>
                <th className="px-4 py-3 font-semibold">Completed Trips</th>
                <th className="px-4 py-3 font-semibold">Active / Scheduled</th>
                <th className="px-5 py-3 font-semibold">Distance Travelled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {driverTripStats.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {d.name}
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={d.status} />
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">
                    {d.experienceYears} yrs
                  </td>
                  <td className="px-4 py-3 tabular-nums font-medium text-slate-800">
                    {d.completedTrips}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">
                    {d.activeTrips}
                  </td>
                  <td className="px-5 py-3 tabular-nums font-semibold text-slate-900">
                    {formatNumber(d.distanceTravelledKm)} km
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
