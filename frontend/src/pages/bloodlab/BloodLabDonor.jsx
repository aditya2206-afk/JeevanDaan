import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { Search, Phone, Mail, Droplet, Calendar, History, X } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import api from "@/utils/api";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

const BloodLabDonor = () => {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [donationData, setDonationData] = useState({ quantity: 1, remarks: "", bloodGroup: "" });
  const [recentDonations, setRecentDonations] = useState([]);
  const [stats, setStats] = useState({ today: 0, thisWeek: 0, total: 0 });

  const searchDonors = async () => {
    if (!term.trim()) {
      toast.error("Please enter a donor name, email, or phone");
      return;
    }
    setLoading(true);
    try {
      const res = await api.get("/api/blood-lab/donors/search", { params: { term: term.trim() } });
      const donors = res.data?.data?.donors || res.data?.donors || [];
      setResults(donors);
      if (donors.length === 0) toast.error("No donors found");
    } catch (err) {
      toast.error(err.response?.data?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const loadRecentDonations = async () => {
    try {
      const res = await api.get("/api/blood-lab/donations/recent");
      const d = res.data?.data || res.data || {};
      setRecentDonations(d.donations || []);
      setStats(d.stats || { today: 0, thisWeek: 0, total: 0 });
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    loadRecentDonations();
  }, []);

  const markDonation = async (e) => {
    e.preventDefault();
    if (!selectedDonor) return;
    setSaving(true);
    try {
      const res = await api.post(`/api/blood-lab/donors/donate/${selectedDonor._id}`, {
        quantity: Number(donationData.quantity),
        bloodGroup: donationData.bloodGroup || selectedDonor.bloodGroup,
        remarks: donationData.remarks,
      });
      if (res.data?.success) {
        toast.success(res.data.message || "Donation recorded!");
        setShowDonationForm(false);
        setSelectedDonor(null);
        setDonationData({ quantity: 1, remarks: "", bloodGroup: "" });
        if (term.trim()) searchDonors();
        loadRecentDonations();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record donation");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-red-50 rounded-xl"><Droplet className="w-6 h-6 text-[#C8102E]" /></div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Donor Records &amp; Donation Entry</h1>
          <p className="text-sm text-gray-500">Search registered donors and record verified donations</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard value={stats.today} label="Donations Today" icon={Droplet} accentColor="primary" />
        <StatCard value={stats.thisWeek} label="This Week" icon={Calendar} accentColor="blue" />
        <StatCard value={stats.total} label="Total Recorded" icon={History} accentColor="success" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-xs border border-gray-100 p-6 space-y-5">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search donor by name, email, or phone..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchDonors()}
              />
            </div>
            <button onClick={searchDonors} className="bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
              Search
            </button>
          </div>

          <div className="space-y-3">
            {loading ? (
              <Skeleton className="h-20 w-full" />
            ) : results.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">Search for a registered donor above to record a donation.</p>
            ) : (
              results.map((donor) => (
                <div key={donor._id} className="border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-gray-900">
                      {donor.fullName}
                      <StatusBadge text={donor.bloodGroup} tone="primary" size="small" />
                      <StatusBadge
                        text={donor.isEligible ? "Eligible" : `Cooldown (${donor.remainingCooldownDays || 0}d)`}
                        tone={donor.isEligible ? "success" : "warning"}
                        size="small"
                      />
                    </div>
                    <div className="text-xs text-gray-500 flex flex-wrap gap-3 mt-1">
                      <span className="inline-flex items-center gap-1"><Mail size={13} /> {donor.email}</span>
                      <span className="inline-flex items-center gap-1"><Phone size={13} /> {donor.phone}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedDonor(donor);
                      setDonationData({ quantity: 1, remarks: "", bloodGroup: donor.bloodGroup });
                      setShowDonationForm(true);
                    }}
                    disabled={!donor.isEligible}
                    className="bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold disabled:bg-gray-200 disabled:text-gray-400"
                  >
                    Record Donation
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">Recent Donations</h2>
          {recentDonations.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No donations recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentDonations.map((d, i) => (
                <div key={d._id || i} className="p-3 bg-gray-50 rounded-xl text-sm">
                  <div className="flex justify-between items-center font-semibold text-gray-900">
                    <span>{d.donorName}</span>
                    <StatusBadge text={d.bloodGroup} tone="primary" size="small" />
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {d.quantity} unit{d.quantity !== 1 ? "s" : ""} • {new Date(d.date).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showDonationForm && selectedDonor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={markDonation} className="bg-white rounded-2xl p-6 w-full max-w-md space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Record Donation</h3>
              <button type="button" onClick={() => setShowDonationForm(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <p className="text-sm text-gray-600">Donor: <strong>{selectedDonor.fullName}</strong> ({selectedDonor.email})</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Blood Group</label>
                <select value={donationData.bloodGroup} onChange={(e) => setDonationData({ ...donationData, bloodGroup: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm">
                  {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Units (1–5)</label>
                <input type="number" min="1" max="5" value={donationData.quantity} onChange={(e) => setDonationData({ ...donationData, quantity: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Remarks (Optional)</label>
              <textarea value={donationData.remarks} onChange={(e) => setDonationData({ ...donationData, remarks: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" rows={2} placeholder="Screening / camp notes..." />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="flex-1 bg-[#C8102E] hover:bg-[#800D1B] text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60">
                {saving ? "Recording..." : "Confirm Donation"}
              </button>
              <button type="button" onClick={() => setShowDonationForm(false)} className="px-5 bg-gray-100 hover:bg-gray-200 py-2.5 rounded-xl text-sm font-medium">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default BloodLabDonor;
