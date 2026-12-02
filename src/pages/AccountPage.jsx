import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, LogIn, LogOut, Clock, Inbox } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { LoadingState, ErrorState } from "../components/ui/DataState";
import { useToast } from "../components/ui/useToast";
import { formatDateTime } from "../utils/formatters";

const INQUIRY_STATUSES = ["Pending", "Reviewed", "Approved", "Archived"];

export default function AccountPage() {
  const { isAuthenticated, user, logout } = useAuth();
  const { notify } = useToast();
  const [overview, setOverview] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const [inquiryFilter, setInquiryFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "admin";

  const loadAccount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      setError("");
      const overviewData = await fleetApi.getAccountOverview();
      setOverview(overviewData);

      if (user?.role === "admin") {
        const inqData = await fleetApi.getInquiries({
          status: inquiryFilter || undefined,
          limit: 50,
        });
        setInquiries(inqData.items || []);
      } else {
        setInquiries([]);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load authenticated workspace"));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.role, inquiryFilter]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const handleInquiryStatusChange = async (id, nextStatus) => {
    try {
      const updated = await fleetApi.updateInquiryStatus(id, nextStatus);
      setInquiries((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
      notify(`Inquiry #${id} marked ${nextStatus}.`, "success");
    } catch (err) {
      notify(getErrorMessage(err, "Failed to update inquiry status"), "error");
    }
  };

  if (!isAuthenticated) {
    return (
      <Card
        title="Guest Demo Session Active"
        subtitle="You are currently exploring the Fleet Management System without signing in"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1 text-xs text-slate-600">
            <p>
              All public fleet operations (dashboard, vehicles, drivers, trips,
              simulated GPS map, maintenance, and reports) are available in guest
              mode.
            </p>
            <p>
              Sign in with your account credentials to view your authenticated
              workspace session.
            </p>
          </div>
          <Link to="/login" className="shrink-0">
            <Button variant="primary" size="sm">
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (loading) return <LoadingState label="Loading authenticated operator profile..." />;
  if (error) return <ErrorState message={error} onRetry={loadAccount} />;

  return (
    <div className="space-y-6">
      <Card
        title="Authenticated Operator Session"
        subtitle="Active workspace session details"
        action={
          <Button variant="secondary" size="sm" onClick={logout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-4">
          <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-slate-500">Operator Name</p>
            <p className="mt-1 font-semibold text-slate-900">{user?.name}</p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-slate-500">Email</p>
            <p className="mt-1 font-medium text-slate-900">{user?.email}</p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-slate-500">Role</p>
            <div className="mt-1">
              <Badge status="Available" label={user?.role || "operator"} />
            </div>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-slate-500">Workspace Access</p>
            <p className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authenticated
            </p>
          </div>
        </div>
      </Card>

      {/* Admin-only Service Inquiries Review */}
      {isAdmin && (
        <Card
          title="Submitted Service & Access Inquiries (Admin Only)"
          subtitle="Private inquiry records stored for administrative review"
          bodyClassName="p-0"
          action={
            <select
              aria-label="Filter inquiries by status"
              value={inquiryFilter}
              onChange={(e) => setInquiryFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">All Statuses</option>
              {INQUIRY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          }
        >
          {inquiries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
              <Inbox className="mb-2 h-5 w-5 text-slate-400" />
              No inquiries found for this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Interest & Message</th>
                    <th className="px-4 py-3 font-semibold">Submitted</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">
                          {inq.fullName}
                        </div>
                        <div className="text-slate-600">{inq.workEmail}</div>
                        {(inq.company || inq.phone) && (
                          <div className="text-[11px] text-slate-400">
                            {[inq.company, inq.phone].filter(Boolean).join(" · ")}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-medium text-slate-800">
                          {inq.interest}
                        </div>
                        {inq.message && (
                          <p className="mt-0.5 text-slate-500 line-clamp-2">
                            {inq.message}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        <div>{formatDateTime(inq.createdAt)}</div>
                        {inq.reviewedBy && (
                          <div className="text-[11px] text-slate-400">
                            By {inq.reviewedBy.email}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          status={
                            inq.status === "Approved"
                              ? "Completed"
                              : inq.status === "Reviewed"
                              ? "In Progress"
                              : inq.status === "Archived"
                              ? "Inactive"
                              : "Upcoming"
                          }
                          label={inq.status}
                        />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <select
                          aria-label={`Update status for inquiry ${inq.id}`}
                          value={inq.status}
                          onChange={(e) =>
                            handleInquiryStatusChange(inq.id, e.target.value)
                          }
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                        >
                          {INQUIRY_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {overview && (
        <Card
          title="Recent Operational Audit Log"
          subtitle="Authenticated workspace activity stream"
        >
          <div className="space-y-3">
            {overview.recentActivity?.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2.5 text-xs last:border-0 last:pb-0"
              >
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <div>
                    <p className="font-medium text-slate-800">{act.summary}</p>
                    <p className="text-[11px] text-slate-400">
                      {act.entityType} · {act.action}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {formatDateTime(act.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
