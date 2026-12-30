import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Heart, Calendar, Droplets, Award, RefreshCw, Search, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { StatCard, StatusBadge, Skeleton } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const DonorDonationHistory = () => {
  const [donations, setDonations] = useState([]);
  const [stats, setStats] = useState({ totalDonations: 0, totalUnits: 0, uniqueFacilities: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchDonationHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/donor/history", {
        params: {
          search: searchTerm || undefined,
          status: selectedStatus || undefined,
          page: currentPage,
          limit: 10,
        },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setDonations(d.history || []);
        setTotalPages(d.pagination?.totalPages || 1);
        setStats(d.stats || { totalDonations: 0, totalUnits: 0, uniqueFacilities: 0 });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load donation history");
      setDonations([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedStatus, currentPage]);

  useEffect(() => {
    const t = setTimeout(fetchDonationHistory, 200);
    return () => clearTimeout(t);
  }, [fetchDonationHistory]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><Heart className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Donation History</h1>
            <p className="text-sm text-gray-500">Your verified blood donations and facilities visited</p>
          </div>
        </div>
        <button onClick={fetchDonationHistory} disabled={loading} className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold">
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Award} label="Total Donations" value={stats.totalDonations} accentColor="primary" />
        <StatCard icon={Droplets} label="Total Units" value={stats.totalUnits} suffix="units" accentColor="success" />
        <StatCard icon={Calendar} label="Facilities Visited" value={stats.uniqueFacilities} accentColor="blue" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by facility, blood group, or remarks..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>
        <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="">All Records</option>
          <option value="verified">Verified</option>
          <option value="unverified">Pending</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : donations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <Heart className="w-12 h-12 text-red-200 mx-auto mb-3" />
          <h3 className="font-bold text-gray-800">No donation records yet</h3>
          <p className="text-sm text-gray-500 mt-1 mb-4">Register for an upcoming camp to make your first donation.</p>
          <Link to="/donor/camps" className="inline-flex bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
            Find Donation Camps
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 shadow-xs">
          {donations.map((d, i) => (
            <div key={d._id || i} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-[#C8102E] flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">
                    {d.campTitle ? `${d.campTitle} (${d.facility})` : d.facility}
                  </h3>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-500 mt-1">
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {new Date(d.donationDate).toLocaleDateString()}</span>
                    {(d.city || d.state) && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {[d.city, d.state].filter(Boolean).join(", ")}</span>}
                    <span className="font-semibold text-gray-700">{d.quantity} unit{d.quantity !== 1 ? "s" : ""}</span>
                  </div>
                  {d.remarks && <p className="text-xs text-gray-500 mt-1">Notes: {d.remarks}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge text={d.bloodGroup} tone="primary" size="small" />
                <StatusBadge text={d.verified ? "Verified" : "Recorded"} tone={d.verified ? "success" : "warning"} size="small" />
              </div>
            </div>
          ))}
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

export default DonorDonationHistory;
