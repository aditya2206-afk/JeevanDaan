import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Clock, Search, Building2, Heart, AlertTriangle } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import api from "../utils/api";
import { StatusBadge } from "../components/ui/StatusBadge";
import { isTokenValid, getUserRole } from "../utils/auth";
import { useLiveTime } from "../hooks/useLiveTime";
import {
  formatCampDateIST,
  formatCampTimeIST,
  getCampRegistrationEligibility,
  getCampStatusTone,
} from "../utils/campStatus";

export default function PublicCamps() {
  const [camps, setCamps] = useState([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [donorStats, setDonorStats] = useState(null);

  const now = useLiveTime(camps, 10000);
  const isDonor = isTokenValid() && getUserRole() === "donor";

  useEffect(() => {
    if (!isDonor) {
      setDonorStats(null);
      return;
    }
    api
      .get("/api/donor/stats")
      .then((res) => {
        if (res.data?.success) {
          setDonorStats(res.data.data || null);
        }
      })
      .catch(() => {});
  }, [isDonor]);

  const fetchCamps = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        setError("");
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (city.trim()) params.city = city.trim();
        const res = await api.get("/api/public/camps", { params });
        if (res.data?.success) {
          setCamps(res.data.data?.camps || []);
        }
      } catch {
        if (!silent) setError("Unable to load upcoming donation camps right now.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [search, city]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchCamps(), 200);
    return () => clearTimeout(t);
  }, [fetchCamps]);

  useEffect(() => {
    const pollId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchCamps({ silent: true });
      }
    }, 30000);
    return () => window.clearInterval(pollId);
  }, [fetchCamps]);

  const activeCamps = camps.filter((camp) => {
    const { status } = getCampRegistrationEligibility(camp, now);
    return status === "Upcoming" || status === "Ongoing";
  });

  return (
    <div className="min-h-screen bg-[#F8F8FA] flex flex-col pt-16">
      <Header />

      <section className="bg-gradient-to-r from-[#800D1B] to-[#C8102E] text-white py-14 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
            <Calendar className="w-3.5 h-3.5" /> Verified Donation Drives
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Upcoming &amp; Ongoing Blood Donation Camps
          </h1>
          <p className="text-red-100 text-sm sm:text-base mt-2 max-w-2xl mx-auto">
            Active upcoming and ongoing camps organized by verified JeevanDaan facilities are shown below.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search camp title or venue..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
            />
          </div>
          <input
            type="text"
            placeholder="Filter by city..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="sm:w-56 px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-gray-500">Loading upcoming camps...</div>
        ) : activeCamps.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Calendar className="w-12 h-12 text-red-200 mx-auto mb-3" />
            <h3 className="font-bold text-gray-800">No upcoming or ongoing camps found</h3>
            <p className="text-sm text-gray-500 mt-1">Check back soon for new blood donation drives in your area.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCamps.map((camp) => {
              const {
                status: liveStatus,
                isFull,
                canRegister,
                registrationMessage,
              } = getCampRegistrationEligibility(camp, now);

              return (
                <div key={camp._id} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h2 className="text-lg font-bold text-gray-900">{camp.title}</h2>
                      <StatusBadge text={liveStatus} tone={getCampStatusTone(liveStatus)} size="small" />
                    </div>
                    {camp.description && (
                      <p className="text-xs text-gray-600 mb-4 line-clamp-2">{camp.description}</p>
                    )}
                    <div className="space-y-2 text-sm text-gray-600">
                      <p className="flex items-center gap-2 font-medium text-[#C8102E]">
                        <Building2 className="w-4 h-4 shrink-0" />
                        {camp.hospital?.name || "Verified Facility"}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                        {[camp.location?.venue, camp.location?.city, camp.location?.state].filter(Boolean).join(", ")}
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                        {formatCampDateIST(camp.date)}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                        {formatCampTimeIST(camp)}
                      </p>
                    </div>
                  </div>
                  {canRegister && (!isDonor || !donorStats || donorStats.isEligible) ? (
                    <Link
                      to={isDonor ? "/donor/camps" : "/login"}
                      className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 bg-[#C8102E] hover:bg-[#800D1B] text-white rounded-xl text-sm font-semibold transition-colors"
                    >
                      <Heart className="w-4 h-4" />
                      {isDonor ? "Register in Donor Portal" : "Login to Register"}
                    </Link>
                  ) : (
                    <button
                      disabled
                      title={
                        isDonor && donorStats && !donorStats.isEligible
                          ? donorStats.cooldownMessage || "Cooldown active"
                          : registrationMessage || "Registration Closed"
                      }
                      className="mt-5 w-full py-2.5 bg-gray-100 text-gray-400 rounded-xl text-sm font-semibold cursor-not-allowed"
                    >
                      {isFull
                        ? "Camp Full"
                        : isDonor && donorStats && donorStats.cooldownPassed === false
                        ? `Cooldown (${donorStats.remainingCooldownDays || 0}d left)`
                        : "Registration Closed"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
