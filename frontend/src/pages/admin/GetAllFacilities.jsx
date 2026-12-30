import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import {
  Building,
  Hospital,
  Droplet,
  ShieldCheck,
  Clock,
  RefreshCw,
  Search,
  MapPin,
} from "lucide-react";
import { StatCard, StatusBadge, Skeleton } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const AdminGetAllFacilities = () => {
  const [facilities, setFacilities] = useState([]);
  const [stats, setStats] = useState({ total: 0, hospitals: 0, bloodLabs: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchFacilities = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/facilities", {
        params: {
          search: searchTerm || undefined,
          facilityType: selectedType || undefined,
          status: selectedStatus || undefined,
        },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setFacilities(d.facilities || []);
        setStats(d.stats || { total: 0, hospitals: 0, bloodLabs: 0, pending: 0 });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load facilities");
      setFacilities([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedType, selectedStatus]);

  useEffect(() => {
    const t = setTimeout(fetchFacilities, 200);
    return () => clearTimeout(t);
  }, [fetchFacilities]);

  const handleToggleActive = async (facility) => {
    try {
      setUpdatingId(facility._id);
      const nextActive = facility.isActive === false;
      const res = await api.patch(`/api/admin/facilities/${facility._id}/status`, { isActive: nextActive });
      if (res.data?.success) {
        toast.success(`Facility ${nextActive ? "activated" : "deactivated"}`);
        fetchFacilities();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleApprove = async (facilityId) => {
    try {
      setUpdatingId(facilityId);
      const res = await api.put(`/api/admin/facility/approve/${facilityId}`);
      if (res.data?.success) {
        toast.success("Facility approved");
        fetchFacilities();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Approval failed");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl">
            <Building className="w-6 h-6 text-[#C8102E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Facility Directory</h1>
            <p className="text-sm text-gray-500">Manage all registered hospitals and blood banks</p>
          </div>
        </div>
        <button
          onClick={fetchFacilities}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold"
        >
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building} label="Total Facilities" value={stats.total} accentColor="primary" />
        <StatCard icon={Hospital} label="Hospitals" value={stats.hospitals} accentColor="blue" />
        <StatCard icon={Droplet} label="Blood Banks" value={stats.bloodLabs} accentColor="success" />
        <StatCard icon={Clock} label="Pending Review" value={stats.pending} accentColor="warning" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, city, or registration #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
          />
        </div>
        <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="">All Types</option>
          <option value="hospital">Hospital</option>
          <option value="blood-lab">Blood Bank / Lab</option>
        </select>
        <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="">All Verification Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : facilities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <Hospital className="w-12 h-12 text-red-200 mx-auto mb-3" />
          <h3 className="font-bold text-gray-800">No facilities found</h3>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px]">
              <thead className="bg-red-50 text-xs font-semibold uppercase tracking-wider text-[#800D1B]">
                <tr>
                  <th className="px-5 py-3 text-left">Facility</th>
                  <th className="px-5 py-3 text-left">Type</th>
                  <th className="px-5 py-3 text-left">Location</th>
                  <th className="px-5 py-3 text-left">Verification</th>
                  <th className="px-5 py-3 text-left">Account</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {facilities.map((f) => (
                  <tr key={f._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-gray-900">{f.name}</div>
                      <div className="text-xs text-gray-500">{f.email} • {f.registrationNumber}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        text={f.facilityType === "blood-lab" ? "Blood Lab" : "Hospital"}
                        tone={f.facilityType === "blood-lab" ? "primary" : "info"}
                        size="small"
                      />
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {[f.address?.city, f.address?.state].filter(Boolean).join(", ") || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        text={f.status}
                        tone={f.status === "approved" ? "success" : f.status === "pending" ? "warning" : "danger"}
                        size="small"
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        text={f.isActive === false ? "Inactive" : "Active"}
                        tone={f.isActive === false ? "danger" : "success"}
                        size="small"
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {f.status === "pending" && (
                        <button
                          onClick={() => handleApprove(f._id)}
                          disabled={updatingId === f._id}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 inline mr-1" />
                          Approve
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleActive(f)}
                        disabled={updatingId === f._id}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100"
                      >
                        {f.isActive === false ? "Activate" : "Deactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGetAllFacilities;
