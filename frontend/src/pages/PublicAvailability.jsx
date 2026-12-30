import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Droplet, Search, RefreshCw, MapPin, Building2, Clock, Heart, AlertTriangle } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import api from "../utils/api";
import { StatusBadge } from "../components/ui/StatusBadge";

const BLOOD_GROUPS = ["ALL", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function PublicAvailability() {
  const [summary, setSummary] = useState([]);
  const [records, setRecords] = useState([]);
  const [bloodGroup, setBloodGroup] = useState("ALL");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAvailability = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {};
      if (bloodGroup !== "ALL") params.bloodGroup = bloodGroup;
      if (city.trim()) params.city = city.trim();
      const res = await api.get("/api/public/blood-availability", { params });
      if (res.data?.success) {
        setSummary(res.data.data?.summary || []);
        setRecords(res.data.data?.records || []);
      }
    } catch {
      setError("Unable to load live blood availability right now. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, [bloodGroup, city]);

  useEffect(() => {
    const t = setTimeout(fetchAvailability, 200);
    return () => clearTimeout(t);
  }, [fetchAvailability]);

  const statusTone = (status) => {
    if (status === "Critical") return "critical";
    if (status === "Low") return "warning";
    if (status === "Moderate") return "info";
    return "success";
  };

  return (
    <div className="min-h-screen bg-[#F8F8FA] flex flex-col pt-16">
      <Header />

      <section className="bg-gradient-to-r from-[#800D1B] to-[#C8102E] text-white py-14 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
            <Droplet className="w-3.5 h-3.5 fill-current" /> Live Network Inventory
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Public Blood Availability
          </h1>
          <p className="text-red-100 text-sm sm:text-base mt-2 max-w-2xl mx-auto">
            Check real-time non-expired blood stock reported by verified JeevanDaan blood banks. No private donor data is displayed publicly.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map((grp) => (
              <button
                key={grp}
                onClick={() => setBloodGroup(grp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  bloodGroup === grp
                    ? "bg-[#C8102E] text-white shadow-sm"
                    : "bg-gray-50 text-gray-700 border border-gray-200 hover:border-[#C8102E]"
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 md:w-56">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter by city..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
              />
            </div>
            <button
              onClick={fetchAvailability}
              className="px-3.5 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-700 flex items-center gap-1.5 text-sm font-medium"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Blood Group Summary */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Stock Summary by Blood Group</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {summary.map((item) => (
              <button
                key={item.bloodGroup}
                onClick={() => setBloodGroup(item.bloodGroup)}
                className={`bg-white rounded-2xl p-4 border text-left transition-all hover:shadow-md ${
                  bloodGroup === item.bloodGroup ? "border-[#C8102E] ring-1 ring-red-200" : "border-gray-200"
                }`}
              >
                <div className="text-xl font-black text-gray-900">{item.bloodGroup}</div>
                <div className="text-sm font-bold text-[#C8102E] mt-1">{item.availableUnits} units</div>
                <div className="mt-2">
                  <StatusBadge text={item.status} tone={statusTone(item.status)} size="small" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Facility-level Availability Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Verified Blood Bank Stock</h2>
            <span className="text-xs text-gray-500">{records.length} available batch{records.length !== 1 ? "es" : ""}</span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">Loading live inventory...</div>
          ) : records.length === 0 ? (
            <div className="p-12 text-center">
              <Droplet className="w-12 h-12 text-red-200 mx-auto mb-3" />
              <h3 className="font-bold text-gray-800">No matching stock found</h3>
              <p className="text-sm text-gray-500 mt-1">
                {bloodGroup !== "ALL" || city ? "Try clearing your filters." : "Verified blood banks have not posted available stock yet."}
              </p>
              <Link
                to="/register/donor"
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8102E] hover:bg-[#800D1B] text-white rounded-xl text-sm font-semibold"
              >
                <Heart className="w-4 h-4 fill-current" /> Donate Blood
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-3 text-left">Blood Group</th>
                    <th className="px-6 py-3 text-left">Available Units</th>
                    <th className="px-6 py-3 text-left">Blood Bank</th>
                    <th className="px-6 py-3 text-left">Location</th>
                    <th className="px-6 py-3 text-left">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {records.map((r) => (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <StatusBadge text={r.bloodGroup} tone="primary" />
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900">{r.availableUnits} units</td>
                      <td className="px-6 py-4 font-medium text-gray-800">
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-[#C8102E]" /> {r.facilityName}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          {[r.city, r.state].filter(Boolean).join(", ") || "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-xs">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {r.lastUpdated ? new Date(r.lastUpdated).toLocaleDateString() : "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
