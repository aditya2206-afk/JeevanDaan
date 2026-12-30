import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { Package, AlertTriangle, RefreshCw, Search, Hospital, Clock } from "lucide-react";
import { StatCard, StatusBadge, AlertBanner, Skeleton } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

const AdminBloodInventory = () => {
  const [inventory, setInventory] = useState([]);
  const [batches, setBatches] = useState([]);
  const [summary, setSummary] = useState({ totalUnits: 0, totalLabUnits: 0, totalHospitalUnits: 0, totalExpiredUnits: 0, criticalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBloodType, setSelectedBloodType] = useState("all");

  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/admin/blood-inventory", {
        params: { search: searchTerm || undefined, bloodGroup: selectedBloodType },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setInventory(d.inventory || []);
        setBatches(d.batches || []);
        setSummary(d.summary || { totalUnits: 0, totalLabUnits: 0, totalHospitalUnits: 0, totalExpiredUnits: 0, criticalCount: 0 });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load blood inventory");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedBloodType]);

  useEffect(() => {
    const t = setTimeout(fetchInventory, 200);
    return () => clearTimeout(t);
  }, [fetchInventory]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><Package className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Blood Inventory Overview</h1>
            <p className="text-sm text-gray-500">Live non-expired and expired stock across all verified facilities</p>
          </div>
        </div>
        <button onClick={fetchInventory} disabled={loading} className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold">
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      {summary.criticalCount > 0 && (
        <AlertBanner
          type="critical"
          icon={AlertTriangle}
          title="Critical Stock Alert"
          description={`${summary.criticalCount} blood group(s) have fewer than 5 non-expired units available.`}
        />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Package} label="Total Available" value={summary.totalUnits} suffix="units" accentColor="success" />
        <StatCard icon={Hospital} label="Blood Lab Units" value={summary.totalLabUnits} accentColor="blue" />
        <StatCard icon={AlertTriangle} label="Critical Groups" value={summary.criticalCount} accentColor="danger" />
        <StatCard icon={Clock} label="Expired Units" value={summary.totalExpiredUnits} accentColor="warning" />
      </div>

      {/* 8 Blood Groups Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {inventory.map((g) => (
          <div key={g.bloodGroup} className={cn("bg-white rounded-2xl p-4 border shadow-xs", g.isCritical ? "border-red-300" : "border-gray-100")}>
            <div className="text-xl font-black text-gray-900">{g.bloodGroup}</div>
            <div className="text-lg font-bold text-[#C8102E] mt-1">{g.totalUnits} u</div>
            <div className="text-[11px] text-gray-500 mt-1">Lab: {g.labUnits} • Hosp: {g.hospitalUnits}</div>
            <div className="mt-2">
              <StatusBadge text={g.isCritical ? "Critical" : "OK"} tone={g.isCritical ? "critical" : "success"} size="small" />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Filter batches by facility, city, or blood group..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>
        <select value={selectedBloodType} onChange={(e) => setSelectedBloodType(e.target.value)} className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm">
          <option value="all">All Blood Groups</option>
          {BLOOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Batch-level Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : batches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500 text-sm">
          No inventory batches found.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px]">
              <thead className="bg-red-50 text-xs font-semibold uppercase tracking-wider text-[#800D1B]">
                <tr>
                  <th className="px-5 py-3 text-left">Blood Group</th>
                  <th className="px-5 py-3 text-left">Units</th>
                  <th className="px-5 py-3 text-left">Facility</th>
                  <th className="px-5 py-3 text-left">Expiry Date</th>
                  <th className="px-5 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {batches.map((b) => (
                  <tr key={b._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5"><StatusBadge text={b.bloodGroup} tone="primary" size="small" /></td>
                    <td className="px-5 py-3.5 font-bold">{b.quantity}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-gray-900">{b.facilityName}</div>
                      <div className="text-xs text-gray-500">{b.facilityType === "blood-lab" ? "Blood Lab" : "Hospital"} {b.city ? `• ${b.city}` : ""}</div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{new Date(b.expiryDate).toLocaleDateString()}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge text={b.isExpired ? "Expired" : b.quantity < 5 ? "Low" : "Available"} tone={b.isExpired ? "critical" : b.quantity < 5 ? "warning" : "success"} size="small" />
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

export default AdminBloodInventory;
