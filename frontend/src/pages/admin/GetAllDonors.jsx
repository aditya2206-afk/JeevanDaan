import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import {
  Users,
  UserCheck,
  Shield,
  Droplets,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  User,
  Heart,
  Award,
} from "lucide-react";
import { StatCard, StatusBadge, Skeleton } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

const AdminGetAllDonors = () => {
  const [donors, setDonors] = useState([]);
  const [stats, setStats] = useState({ total: 0, eligible: 0, active: 0, bloodTypes: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBloodType, setSelectedBloodType] = useState("");
  const [selectedEligibility, setSelectedEligibility] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDonors, setTotalDonors] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState(null);
  const itemsPerPage = 15;

  const fetchDonors = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/donors", {
        params: {
          search: searchTerm || undefined,
          bloodGroup: selectedBloodType || undefined,
          eligibility: selectedEligibility || undefined,
          status: selectedStatus || undefined,
          page: currentPage,
          limit: itemsPerPage,
        },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setDonors(d.donors || []);
        setTotalDonors(d.pagination?.total || 0);
        setTotalPages(d.pagination?.totalPages || 1);
        setStats(d.stats || { total: 0, eligible: 0, active: 0, bloodTypes: 0 });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load donors");
      setDonors([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedBloodType, selectedEligibility, selectedStatus, currentPage]);

  useEffect(() => {
    const t = setTimeout(fetchDonors, 200);
    return () => clearTimeout(t);
  }, [fetchDonors]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedBloodType, selectedEligibility, selectedStatus]);

  const toggleDonorActive = async (donor) => {
    try {
      setUpdatingId(donor._id);
      const nextActive = donor.isActive === false;
      const res = await api.patch(`/api/admin/donors/${donor._id}/status`, { isActive: nextActive });
      if (res.data?.success) {
        toast.success(`Donor ${nextActive ? "activated" : "deactivated"}`);
        fetchDonors();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update donor status");
    } finally {
      setUpdatingId(null);
    }
  };

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedBloodType("");
    setSelectedEligibility("");
    setSelectedStatus("");
    setCurrentPage(1);
  };

  const hasFilters = searchTerm || selectedBloodType || selectedEligibility || selectedStatus;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl">
            <Heart className="w-6 h-6 text-[#C8102E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Donor Directory</h1>
            <p className="text-sm text-gray-500">View, filter, and manage all registered donors</p>
          </div>
        </div>
        <button
          onClick={fetchDonors}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] disabled:opacity-60 text-white px-4 py-2 rounded-xl text-sm font-semibold"
        >
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Donors" value={stats.total} accentColor="primary" />
        <StatCard icon={UserCheck} label="Eligible Donors" value={stats.eligible} accentColor="success" />
        <StatCard icon={Shield} label="Active Accounts" value={stats.active} accentColor="blue" />
        <StatCard icon={Droplets} label="Blood Groups" value={stats.bloodTypes} accentColor="purple" />
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
          />
        </div>
        <select value={selectedBloodType} onChange={(e) => setSelectedBloodType(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="">All Blood Groups</option>
          {BLOOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={selectedEligibility} onChange={(e) => setSelectedEligibility(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="">All Eligibility</option>
          <option value="eligible">Eligible</option>
          <option value="ineligible">Cooldown / Hold</option>
        </select>
        <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="">All Accounts</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
        {hasFilters && (
          <button onClick={resetFilters} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm hover:bg-gray-50">Clear</button>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : donors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <Heart className="w-12 h-12 text-red-200 mx-auto mb-3" />
          <h3 className="font-bold text-gray-800">No donors found</h3>
          <p className="text-sm text-gray-500 mt-1">Try adjusting your search or filter criteria.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-red-50 text-xs font-semibold uppercase tracking-wider text-[#800D1B]">
                <tr>
                  <th className="px-5 py-3 text-left">Donor</th>
                  <th className="px-5 py-3 text-left">Blood</th>
                  <th className="px-5 py-3 text-left">Location</th>
                  <th className="px-5 py-3 text-left">Eligibility</th>
                  <th className="px-5 py-3 text-left">Donations</th>
                  <th className="px-5 py-3 text-left">Account</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {donors.map((donor) => (
                  <tr key={donor._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-red-50 rounded-full flex items-center justify-center shrink-0">
                          <User className="w-4 h-4 text-[#C8102E]" />
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{donor.fullName}</div>
                          <div className="text-xs text-gray-500">{donor.email} • {donor.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge text={donor.bloodGroup} tone="primary" size="small" />
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {[donor.address?.city, donor.address?.state].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        text={donor.isEligible ? "Eligible" : donor.remainingCooldownDays > 0 ? `Wait ${donor.remainingCooldownDays}d` : "On Hold"}
                        tone={donor.isEligible ? "success" : "warning"}
                        size="small"
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-800">
                        <Award className="w-4 h-4 text-[#C8102E]" /> {donor.totalDonations || 0}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        text={donor.isActive === false ? "Inactive" : "Active"}
                        tone={donor.isActive === false ? "danger" : "success"}
                        size="small"
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => toggleDonorActive(donor)}
                        disabled={updatingId === donor._id}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-50"
                      >
                        {donor.isActive === false ? "Activate" : "Deactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center justify-between text-sm">
          <span className="text-gray-500">Page {currentPage} of {totalPages} ({totalDonors} total)</span>
          <div className="flex gap-2">
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 border rounded-lg disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 border rounded-lg disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGetAllDonors;
