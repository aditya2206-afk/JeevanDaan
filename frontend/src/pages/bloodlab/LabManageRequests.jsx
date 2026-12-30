import { useEffect, useState, useCallback } from "react";
import { CheckCircle, XCircle, Droplet, Clock } from "lucide-react";
import { toast } from "react-hot-toast";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import api from "@/utils/api";

const LabManageRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [actingId, setActingId] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/blood-lab/blood/requests");
      const data = res.data?.data || res.data || {};
      setRequests(data.requests || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const updateStatus = async (id, action, reason = "") => {
    try {
      setActingId(id);
      const res = await api.put(`/api/blood-lab/blood/requests/${id}`, {
        action,
        rejectionReason: reason,
      });
      if (res.data?.success) {
        toast.success(res.data.message || `Request ${action}ed`);
        setRejectModal(null);
        setRejectionReason("");
        loadRequests();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update request");
    } finally {
      setActingId(null);
    }
  };

  const filteredRequests = filter === "all" ? requests : requests.filter((r) => r.status === filter);
  const stats = {
    total: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    accepted: requests.filter((r) => r.status === "accepted" || r.status === "fulfilled").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto space-y-5">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-red-50 rounded-xl"><CheckCircle className="w-6 h-6 text-[#C8102E]" /></div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Incoming Blood Requests</h1>
          <p className="text-sm text-gray-500">Accept, fulfill, or reject hospital blood requests with automatic stock checks</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard value={stats.total} label="Total Requests" icon={Droplet} accentColor="primary" />
        <StatCard value={stats.pending} label="Pending" icon={Clock} accentColor="warning" />
        <StatCard value={stats.accepted} label="Accepted / Fulfilled" icon={CheckCircle} accentColor="success" />
        <StatCard value={stats.rejected} label="Rejected" icon={XCircle} accentColor="danger" />
      </div>

      <div className="flex gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-4 py-2 border border-gray-200 rounded-xl bg-white text-sm">
          <option value="all">All Requests</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="text-center py-12 text-gray-500 text-sm">No blood requests in this view.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-red-50 text-xs font-semibold uppercase tracking-wider text-[#800D1B]">
                <tr>
                  <th className="p-4 text-left">Hospital</th>
                  <th className="p-4 text-left">Blood Group</th>
                  <th className="p-4 text-left">Units</th>
                  <th className="p-4 text-left">Urgency</th>
                  <th className="p-4 text-left">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredRequests.map((req) => (
                  <tr key={req._id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <div className="font-semibold text-gray-900">{req.hospitalId?.name || "Hospital"}</div>
                      {req.notes && <div className="text-xs text-gray-500">{req.notes}</div>}
                    </td>
                    <td className="p-4"><StatusBadge text={req.bloodType} tone="primary" size="small" /></td>
                    <td className="p-4 font-bold">{req.units}</td>
                    <td className="p-4 capitalize text-xs font-semibold text-gray-600">{req.urgency || "normal"}</td>
                    <td className="p-4">
                      <StatusBadge
                        text={req.status}
                        tone={req.status === "pending" ? "warning" : req.status === "accepted" || req.status === "fulfilled" ? "success" : req.status === "rejected" ? "danger" : "default"}
                        size="small"
                      />
                    </td>
                    <td className="p-4 text-right">
                      {req.status === "pending" ? (
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => updateStatus(req._id, "accept")}
                            disabled={actingId === req._id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                          >
                            <CheckCircle size={13} /> Accept &amp; Transfer
                          </button>
                          <button
                            onClick={() => { setRejectModal(req); setRejectionReason(""); }}
                            disabled={actingId === req._id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">Reject Blood Request</h3>
            <p className="text-sm text-gray-600">
              {rejectModal.units} unit(s) of {rejectModal.bloodType} for {rejectModal.hospitalId?.name || "Hospital"}
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Provide reason for rejection..."
              className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setRejectModal(null)} className="px-4 py-2 border border-gray-200 rounded-xl text-sm">Cancel</button>
              <button
                onClick={() => updateStatus(rejectModal._id, "reject", rejectionReason)}
                disabled={actingId === rejectModal._id}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabManageRequests;
