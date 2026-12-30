import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { Calendar, MapPin, Users, CheckCircle2, XCircle, RefreshCw, Search } from "lucide-react";
import { StatCard, StatusBadge, Skeleton } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";
import { useLiveTime } from "@/hooks/useLiveTime";
import {
  computeCampStatus,
  formatCampDateIST,
  formatCampTimeIST,
  getCampStatusTone,
} from "@/utils/campStatus";

const AdminCamps = () => {
  const [camps, setCamps] = useState([]);
  const [stats, setStats] = useState({ total: 0, upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const now = useLiveTime(camps, 10000);

  const fetchCamps = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/camps", {
        params: { search: searchTerm || undefined, status: selectedStatus, limit: 50 },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setCamps(d.camps || []);
        setStats(d.stats || { total: 0, upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load camps");
      setCamps([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedStatus]);

  useEffect(() => {
    const t = setTimeout(fetchCamps, 200);
    return () => clearTimeout(t);
  }, [fetchCamps]);

  const updateStatus = async (campId, status) => {
    try {
      setUpdatingId(campId);
      const res = await api.patch(`/api/admin/camps/${campId}/status`, { status });
      if (res.data?.success) {
        toast.success(`Camp marked as ${status}`);
        fetchCamps();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update camp status");
      fetchCamps();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><Calendar className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Camp Management</h1>
            <p className="text-sm text-gray-500">Monitor and manage all blood donation camps</p>
          </div>
        </div>
        <button onClick={fetchCamps} disabled={loading} className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold">
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Calendar} label="Total Camps" value={stats.total} accentColor="primary" />
        <StatCard icon={CheckCircle2} label="Upcoming" value={stats.upcoming} accentColor="blue" />
        <StatCard icon={Users} label="Ongoing" value={stats.ongoing} accentColor="success" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} accentColor="default" />
        <StatCard icon={XCircle} label="Cancelled" value={stats.cancelled} accentColor="danger" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search camps by title, venue, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>
        <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="all">All Statuses</option>
          <option value="Upcoming">Upcoming</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : camps.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500 text-sm">
          No camps found matching your filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-red-50 text-xs font-semibold uppercase tracking-wider text-[#800D1B]">
                <tr>
                  <th className="px-5 py-3 text-left">Camp</th>
                  <th className="px-5 py-3 text-left">Location</th>
                  <th className="px-5 py-3 text-left">Date & Time</th>
                  <th className="px-5 py-3 text-left">Registered</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {camps.map((camp) => {
                  const liveStatus = computeCampStatus(camp, now);
                  const isExpired = liveStatus === "Completed";
                  return (
                  <tr key={camp._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-gray-900">{camp.title}</div>
                      <div className="text-xs text-gray-500">{camp.hospital?.name || "Verified Facility"}</div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {[camp.location?.venue, camp.location?.city].filter(Boolean).join(", ") || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      <div>{formatCampDateIST(camp.date)}</div>
                      <div className="text-xs text-gray-400">{formatCampTimeIST(camp)}</div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-gray-800">
                      {camp.registeredCount || 0} / {camp.expectedDonors || 0}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge text={liveStatus} tone={getCampStatusTone(liveStatus)} size="small" />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <select
                        value={liveStatus}
                        disabled={updatingId === camp._id}
                        onChange={(e) => updateStatus(camp._id, e.target.value)}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white"
                      >
                        <option value="Upcoming" disabled={isExpired}>Upcoming</option>
                        <option value="Ongoing" disabled={isExpired}>Ongoing</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCamps;
