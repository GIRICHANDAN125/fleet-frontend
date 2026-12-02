import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Truck,
  CheckCircle2,
  Navigation,
  Wrench,
  Users,
  Route,
  AlertTriangle,
  Gauge,
  ArrowRight,
  Clock,
} from "lucide-react";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import StatCard from "../components/ui/StatCard";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import { LoadingState, ErrorState } from "../components/ui/DataState";
import { DonutBreakdown, HorizontalBarChart } from "../components/charts/FleetCharts";
import { formatCurrency, formatDate, formatDateTime } from "../utils/formatters";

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

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fleetApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load dashboard statistics"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    window.addEventListener("fleet:demo-reset", loadDashboard);
    return () => window.removeEventListener("fleet:demo-reset", loadDashboard);
  }, [loadDashboard]);

  if (loading) return <LoadingState label="Loading fleet operations overview..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;
  if (!data) return null;

  const { kpis, charts, serviceAlerts, recentTrips, recentActivity } = data;

  const vehicleChartItems = charts.vehicleStatusDistribution.map((d) => ({
    label: d.status,
    value: d.count,
    color: STATUS_COLORS[d.status] || "#64748b",
  }));

  const tripChartItems = charts.tripStatusDistribution.map((d) => ({
    label: d.status,
    value: d.count,
    color: STATUS_COLORS[d.status] || "#64748b",
  }));

  return (
    <div className="space-y-6">
      {/* 8 Real KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Vehicles"
          value={kpis.totalVehicles}
          subtitle={`${kpis.activeVehicles} operational`}
          icon={Truck}
          tone="blue"
        />
        <StatCard
          label="Available Vehicles"
          value={kpis.availableVehicles}
          subtitle="Ready for dispatch"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Currently On Trip"
          value={kpis.onTripVehicles}
          subtitle={`${kpis.activeTrips} active trip(s)`}
          icon={Navigation}
          tone="indigo"
        />
        <StatCard
          label="Under Maintenance"
          value={kpis.maintenanceVehicles}
          subtitle={`Spend: ${formatCurrency(kpis.totalMaintenanceSpend)}`}
          icon={Wrench}
          tone="amber"
        />
        <StatCard
          label="Total Drivers"
          value={kpis.totalDrivers}
          subtitle={`${kpis.availableDrivers} available now`}
          icon={Users}
          tone="slate"
        />
        <StatCard
          label="Total Trips"
          value={kpis.totalTrips}
          subtitle={`${kpis.completedTrips} completed · ${kpis.scheduledTrips} scheduled`}
          icon={Route}
          tone="blue"
        />
        <StatCard
          label="Upcoming / Overdue Service"
          value={kpis.upcomingMaintenanceCount + kpis.overdueMaintenanceCount}
          subtitle={`${kpis.overdueMaintenanceCount} overdue · ${kpis.upcomingMaintenanceCount} due soon`}
          icon={AlertTriangle}
          tone={kpis.overdueMaintenanceCount > 0 ? "rose" : "amber"}
        />
        <StatCard
          label="Fleet Utilization"
          value={`${kpis.fleetUtilizationPct}%`}
          subtitle="On-trip share of operational fleet"
          icon={Gauge}
          tone="emerald"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title="Vehicle Status Distribution"
          subtitle="Calculated directly from fleet vehicle records"
          action={
            <Link
              to="/app/vehicles"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              Manage Fleet <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <DonutBreakdown items={vehicleChartItems} totalLabel="Vehicles" />
        </Card>

        <Card
          title="Trip Lifecycle Breakdown"
          subtitle="Distribution across Scheduled, In Progress, Completed & Cancelled"
          action={
            <Link
              to="/app/trips"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              View Trips <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <HorizontalBarChart items={tripChartItems} />
        </Card>
      </div>

      {/* Operational Lists Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Trips */}
        <Card
          className="lg:col-span-7"
          title="Recent & Active Dispatches"
          subtitle="Latest trips across the fleet"
          bodyClassName="p-0"
          action={
            <Link
              to="/app/tracking"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              Live Map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Trip</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Vehicle / Driver</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTrips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {t.tripCode}
                      <div className="mt-0.5 font-normal text-slate-400">
                        {formatDateTime(t.scheduledDeparture)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="font-medium">{t.source}</span> →{" "}
                      <span className="font-medium">{t.destination}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div className="font-medium text-slate-800">
                        {t.vehicleRegistration}
                      </div>
                      <div className="text-slate-400">{t.driverName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={t.status} />
                    </td>
                  </tr>
                ))}
                {recentTrips.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                      No trips recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Service Alerts + Activity */}
        <div className="space-y-6 lg:col-span-5">
          <Card
            title="Upcoming & Overdue Maintenance"
            subtitle="Vehicles requiring service attention"
            action={
              <Link
                to="/app/maintenance"
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Open Log
              </Link>
            }
          >
            <div className="space-y-2.5">
              {serviceAlerts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.registrationNumber} — {item.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Due: {formatDate(item.nextServiceDate)}
                    </p>
                  </div>
                  <Badge status={item.alertType} />
                </div>
              ))}
              {serviceAlerts.length === 0 && (
                <p className="text-xs text-slate-400">
                  All vehicles are within service intervals.
                </p>
              )}
            </div>
          </Card>

          <Card title="Recent Activity" subtitle="Latest operational events">
            <div className="space-y-3">
              {recentActivity.slice(0, 6).map((act) => (
                <div key={act.id} className="flex items-start gap-2.5 text-xs">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-700 leading-snug">{act.summary}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {formatDateTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
              {recentActivity.length === 0 && (
                <p className="text-xs text-slate-400">No recent activity.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
