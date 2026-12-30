import { useEffect, useState, useCallback } from "react";
import { CheckCircle, XCircle, Clock, Calendar, ArrowLeft } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import api from "@/utils/api";

const HospitalRequestHistory = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cancellingId, setCancellingId] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/hospital/blood/requests");
      setRequests(res.data?.data || []);
    } catch {
      toast.error("Failed to load request history");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this pending blood request?")) return;
    try {
      setCancellingId(id);
      const res = await api.patch(`/api/hospital/blood/requests/${id}/cancel`);
      if (res.data?.success) {
        toast.success("Request cancelled");
        loadHistory();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel request");
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      pending: { tone: "warning", label: "Pending" },
      accepted: { tone: "success", label: "Accepted" },
      fulfilled: { tone: "success", label: "Fulfilled" },
      rejected: { tone: "danger", label: "Rejected" },
      cancelled: { tone: "default", label: "Cancelled" },
    };
    return configs[status] || configs.pending;
  };

  const filteredRequests = requests.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (!searchTerm.trim()) return true;
    const s = searchTerm.trim().toLowerCase();
    return (
      r.bloodType?.toLowerCase().includes(s) ||
      r.labId?.name?.toLowerCase().includes(s) ||
      String(r.units) === s
    );
  });

  if (loading) return <DashboardSkeleton />;

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const acceptedCount = requests.filter((r) => r.status === "accepted" || r.status === "fulfilled").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/hospital" className="w-10 h-10 rounded-xl bg-gray-100 text-gray-600 hover:bg-[#FFF1F2] hover:text-[#C8102E] flex items-center justify-center">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Request History</h1>
            <p className="text-sm text-gray-500">Track and manage your blood requests</p>
          </div>
        </div>
        <Link to="/hospital/request-blood" className="px-4 py-2 bg-[#C8102E] hover:bg-[#800D1B] text-white rounded-xl text-sm font-semibold">
          New Request
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Requests" value={requests.length} accentColor="primary" icon={Calendar} />
        <StatCard label="Pending" value={pendingCount} accentColor="warning" icon={Clock} />
        <StatCard label="Accepted / Fulfilled" value={acceptedCount} accentColor="success" icon={CheckCircle} />
        <StatCard label="Rejected" value={rejectedCount} accentColor="danger" icon={XCircle} />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search by blood type, lab name, or units..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="fulfilled">Fulfilled</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="text-center py-12 text-gray-500 text-sm">No requests match your criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-left">Blood Group</th>
                  <th className="px-4 py-3 text-left">Blood Lab</th>
                  <th className="px-4 py-3 text-left">Units</th>
                  <th className="px-4 py-3 text-left">Urgency</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Requested</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredRequests.map((r) => {
                  const sc = getStatusConfig(r.status);
                  return (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3"><StatusBadge text={r.bloodType} tone="primary" size="small" /></td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{r.labId?.name || "Blood Lab"}</div>
                        {r.rejectionReason && <div className="text-xs text-red-600">Reason: {r.rejectionReason}</div>}
                      </td>
                      <td className="px-4 py-3 font-bold">{r.units}</td>
                      <td className="px-4 py-3 capitalize text-xs font-semibold text-gray-600">{r.urgency || "normal"}</td>
                      <td className="px-4 py-3"><StatusBadge text={sc.label} tone={sc.tone} size="small" /></td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}</td>
                      <td className="px-4 py-3 text-right">
                        {r.status === "pending" ? (
                          <button
                            onClick={() => handleCancel(r._id)}
                            disabled={cancellingId === r._id}
                            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-red-200 text-[#C8102E] hover:bg-red-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default HospitalRequestHistory;
