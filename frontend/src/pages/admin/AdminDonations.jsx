import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { ClipboardList, Droplets, Users, Hospital, RefreshCw, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { StatCard, StatusBadge, Skeleton } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

const AdminDonations = () => {
  const [donations, setDonations] = useState([]);
  const [stats, setStats] = useState({ total: 0, totalUnits: 0, uniqueDonors: 0, uniqueFacilities: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBloodGroup, setSelectedBloodGroup] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchDonations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/donations", {
        params: {
          search: searchTerm || undefined,
          bloodGroup: selectedBloodGroup,
          status: selectedStatus,
          page: currentPage,
          limit: 15,
        },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setDonations(d.donations || []);
        setStats(d.stats || { total: 0, totalUnits: 0, uniqueDonors: 0, uniqueFacilities: 0 });
        setTotalPages(d.pagination?.totalPages || 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load donations");
      setDonations([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedBloodGroup, selectedStatus, currentPage]);

  useEffect(() => {
    const t = setTimeout(fetchDonations, 200);
    return () => clearTimeout(t);
  }, [fetchDonations]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedBloodGroup, selectedStatus]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><ClipboardList className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Donation Logs</h1>
            <p className="text-sm text-gray-500">Audit all recorded donations across the network</p>
          </div>
        </div>
        <button onClick={fetchDonations} disabled={loading} className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold">
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ClipboardList} label="Total Donations" value={stats.total} accentColor="primary" />
        <StatCard icon={Droplets} label="Total Units" value={stats.totalUnits} suffix="units" accentColor="success" />
        <StatCard icon={Users} label="Unique Donors" value={stats.uniqueDonors} accentColor="blue" />
        <StatCard icon={Hospital} label="Facilities" value={stats.uniqueFacilities} accentColor="purple" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by donor name, email, phone, or facility..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>
        <select value={selectedBloodGroup} onChange={(e) => setSelectedBloodGroup(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="all">All Blood Groups</option>
          {BLOOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="all">All Verification</option>
          <option value="verified">Verified</option>
          <option value="unverified">Pending Verification</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : donations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500 text-sm">
          No donations found matching your filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px]">
              <thead className="bg-red-50 text-xs font-semibold uppercase tracking-wider text-[#800D1B]">
                <tr>
                  <th className="px-5 py-3 text-left">Donor</th>
                  <th className="px-5 py-3 text-left">Blood Group</th>
                  <th className="px-5 py-3 text-left">Units</th>
                  <th className="px-5 py-3 text-left">Facility</th>
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {donations.map((d, i) => (
                  <tr key={d._id || i} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-gray-900">{d.donorName}</div>
                      <div className="text-xs text-gray-500">{d.donorEmail}</div>
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge text={d.bloodGroup} tone="primary" size="small" /></td>
                    <td className="px-5 py-3.5 font-semibold">{d.quantity || 1}</td>
                    <td className="px-5 py-3.5 text-gray-700">{d.facilityName || "—"}</td>
                    <td className="px-5 py-3.5 text-gray-600">{d.donationDate ? new Date(d.donationDate).toLocaleDateString() : "—"}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge text={d.verified ? "Verified" : "Unverified"} tone={d.verified ? "success" : "warning"} size="small" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 p-4 text-sm">
          <span className="text-gray-500">Page {currentPage} of {totalPages}</span>
          <div className="flex gap-2">
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 border rounded-lg disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 border rounded-lg disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDonations;
