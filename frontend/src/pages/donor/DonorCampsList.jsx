import { useEffect, useState, useCallback, useMemo } from "react";
import { toast } from "react-hot-toast";
import { MapPin, Calendar, Heart, Search, RefreshCw, Users, Clock, CheckCircle2, XCircle, Ban } from "lucide-react";
import { StatCard, StatusBadge, Skeleton, AlertBanner } from "@/components/ui";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";
import { useLiveTime } from "@/hooks/useLiveTime";
import {
  computeCampStats,
  formatCampDateIST,
  formatCampTimeIST,
  getCampRegistrationEligibility,
  getCampStatusTone,
} from "@/utils/campStatus";

function formatNextEligibleDateIST(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

const DonorCampsList = () => {
  const [camps, setCamps] = useState([]);
  const [stats, setStats] = useState({ total: 0, upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 });
  const [donorEligibility, setDonorEligibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [registeredOnly, setRegisteredOnly] = useState(false);
  const [actingId, setActingId] = useState(null);

  const now = useLiveTime(camps, 10000);

  const fetchCamps = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        const res = await api.get("/api/donor/camps", {
          params: {
            search: searchTerm || undefined,
            status: selectedStatus || undefined,
            registeredOnly: registeredOnly ? "true" : undefined,
            limit: 30,
          },
        });
        if (res.data?.success) {
          const d = res.data.data || {};
          setCamps(d.camps || []);
          setStats(d.stats || { total: 0, upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 });
          if (d.donorEligibility) {
            setDonorEligibility(d.donorEligibility);
          }
        }
      } catch (error) {
        if (!silent) {
          toast.error(error.response?.data?.message || "Failed to load camps");
          setCamps([]);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [searchTerm, selectedStatus, registeredOnly]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchCamps(), 200);
    return () => clearTimeout(t);
  }, [fetchCamps]);

  // Periodically sync backend counts/statuses in background without reloading the page
  useEffect(() => {
    const pollId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchCamps({ silent: true });
      }
    }, 30000);
    return () => window.clearInterval(pollId);
  }, [fetchCamps]);

  // Live evaluation of donor 90-day cooldown using ticking `now` so eligibility auto-restores at boundary
  const liveDonorCooldown = useMemo(() => {
    if (!donorEligibility) {
      return {
        isEligible: true,
        cooldownActive: false,
        remainingCooldownDays: 0,
        nextEligibleDateFormatted: "",
        message: "",
      };
    }

    const manualEligible = donorEligibility.manualEligible !== false;
    const nextDate = donorEligibility.nextEligibleDate
      ? new Date(donorEligibility.nextEligibleDate)
      : null;

    if (nextDate && !Number.isNaN(nextDate.getTime())) {
      const diffMs = nextDate.getTime() - now.getTime();
      if (diffMs > 0) {
        const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        const formatted =
          donorEligibility.nextEligibleDateFormatted || formatNextEligibleDateIST(nextDate);
        return {
          isEligible: false,
          cooldownActive: true,
          remainingCooldownDays: days,
          nextEligibleDateFormatted: formatted,
          message: `You recently donated blood. You can donate again on ${formatted}.`,
        };
      }
    }

    return {
      isEligible: manualEligible,
      cooldownActive: false,
      remainingCooldownDays: 0,
      nextEligibleDateFormatted: "",
      message: manualEligible ? "" : donorEligibility.eligibilityMessage || "You are currently marked ineligible to donate blood.",
    };
  }, [donorEligibility, now]);

  const liveStats = useMemo(() => {
    const isUnfiltered = !searchTerm && !selectedStatus && !registeredOnly;
    if (isUnfiltered && camps.length > 0 && camps.length === stats.total) {
      return computeCampStats(camps, now);
    }
    return stats;
  }, [camps, stats, now, searchTerm, selectedStatus, registeredOnly]);

  const visibleCamps = useMemo(() => {
    const base = registeredOnly
      ? camps
      : camps.filter((camp) => {
          const { status, isFull } = getCampRegistrationEligibility(camp, now);
          return (status === "Upcoming" || status === "Ongoing") && (!isFull || camp.isRegistered);
        });

    if (!selectedStatus) return base;
    return base.filter((camp) => getCampRegistrationEligibility(camp, now).status === selectedStatus);
  }, [camps, selectedStatus, registeredOnly, now]);

  const handleRegister = async (camp) => {
    if (!liveDonorCooldown.isEligible) {
      toast.error(liveDonorCooldown.message || "You are currently in the 90-day donation cooldown.");
      fetchCamps({ silent: true });
      return;
    }

    const eligibility = getCampRegistrationEligibility(camp, new Date());
    if (!eligibility.canRegister) {
      toast.error(eligibility.registrationMessage || `Registration is closed (${eligibility.status}).`);
      fetchCamps({ silent: true });
      return;
    }

    try {
      setActingId(camp._id);
      const res = await api.post(`/api/donor/camps/${camp._id}/register`);
      if (res.data?.success) {
        toast.success(res.data.message || "Registered for camp!");
        fetchCamps({ silent: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
      fetchCamps({ silent: true });
    } finally {
      setActingId(null);
    }
  };

  const handleCancel = async (camp) => {
    try {
      setActingId(camp._id);
      const res = await api.delete(`/api/donor/camps/${camp._id}/register`);
      if (res.data?.success) {
        toast.success("Camp registration cancelled");
        fetchCamps({ silent: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to cancel registration");
      fetchCamps({ silent: true });
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><Heart className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Donation Camps</h1>
            <p className="text-sm text-gray-500">Live schedule &amp; registration status in IST (Asia/Kolkata)</p>
          </div>
        </div>
        <button onClick={() => fetchCamps()} disabled={loading} className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold">
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      {liveDonorCooldown.cooldownActive && (
        <AlertBanner
          type="warning"
          icon={Clock}
          title={`90-Day Donation Cooldown Active (${liveDonorCooldown.remainingCooldownDays} rest ${
            liveDonorCooldown.remainingCooldownDays === 1 ? "day" : "days"
          } remaining)`}
          description={liveDonorCooldown.message}
        />
      )}

      {!liveDonorCooldown.cooldownActive && !liveDonorCooldown.isEligible && (
        <AlertBanner
          type="warning"
          icon={Ban}
          title="Donation Registration Unavailable"
          description={liveDonorCooldown.message}
        />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Calendar} label="Total Camps" value={liveStats.total} accentColor="primary" />
        <StatCard icon={CheckCircle2} label="Upcoming" value={liveStats.upcoming} accentColor="blue" />
        <StatCard icon={Clock} label="Ongoing" value={liveStats.ongoing} accentColor="success" />
        <StatCard icon={XCircle} label="Completed" value={liveStats.completed} accentColor="default" />
        <StatCard icon={Ban} label="Cancelled" value={liveStats.cancelled} accentColor="danger" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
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
          <option value="">{registeredOnly ? "All Registrations" : "Available (Upcoming & Ongoing)"}</option>
          <option value="Upcoming">Upcoming</option>
          <option value="Ongoing">Ongoing</option>
          {registeredOnly && <option value="Completed">Completed</option>}
          {registeredOnly && <option value="Cancelled">Cancelled</option>}
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-gray-700 px-3 py-2 border border-gray-200 rounded-xl cursor-pointer">
          <input
            type="checkbox"
            checked={registeredOnly}
            onChange={(e) => {
              const checked = e.target.checked;
              setRegisteredOnly(checked);
              if (!checked && (selectedStatus === "Completed" || selectedStatus === "Cancelled")) {
                setSelectedStatus("");
              }
            }}
            className="accent-[#C8102E]"
          />
          My Registrations
        </label>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-56 w-full rounded-2xl" />)}
        </div>
      ) : visibleCamps.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <MapPin className="w-12 h-12 text-red-200 mx-auto mb-3" />
          <h3 className="font-bold text-gray-800">No camps found</h3>
          <p className="text-sm text-gray-500 mt-1">Try adjusting your filters or check back soon.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCamps.map((camp) => {
            const {
              status: liveStatus,
              registeredCount,
              capacity,
              isFull,
              canRegister: campOpenForReg,
              registrationMessage,
            } = getCampRegistrationEligibility(camp, now);
            const canRegister = campOpenForReg && liveDonorCooldown.isEligible;
            const canCancelUpcoming = liveStatus === "Upcoming";
            const blockedTitle = !liveDonorCooldown.isEligible
              ? liveDonorCooldown.message
              : registrationMessage || `Registration closed (${liveStatus})`;

            return (
              <div key={camp._id} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <h3 className="text-lg font-bold text-gray-900">{camp.title}</h3>
                    <StatusBadge text={liveStatus} tone={getCampStatusTone(liveStatus)} size="small" />
                  </div>
                  <p className="text-xs font-semibold text-[#C8102E] mb-3">
                    Organized by: {camp.hospital?.name || "Verified Facility"}
                  </p>
                  <div className="space-y-1.5 text-sm text-gray-600 mb-4">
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
                    <p className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>
                        {registeredCount} registered {capacity > 0 ? `/ ${capacity} capacity` : ""}
                      </span>
                      {isFull && (liveStatus === "Upcoming" || liveStatus === "Ongoing") && (
                        <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          Full
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {camp.isRegistered ? (
                  canCancelUpcoming ? (
                    <button
                      onClick={() => handleCancel(camp)}
                      disabled={actingId === camp._id}
                      className="w-full py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-[#C8102E] text-sm font-semibold disabled:opacity-50"
                    >
                      {actingId === camp._id ? "Updating..." : "Registered • Cancel Registration"}
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-500 text-sm font-semibold cursor-not-allowed"
                    >
                      Registered ({liveStatus})
                    </button>
                  )
                ) : canRegister ? (
                  <button
                    onClick={() => handleRegister(camp)}
                    disabled={actingId === camp._id}
                    className="w-full py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                  >
                    {actingId === camp._id ? "Registering..." : "Register for Camp"}
                  </button>
                ) : (
                  <button
                    disabled
                    title={blockedTitle}
                    className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-400 text-sm font-semibold cursor-not-allowed"
                  >
                    {liveStatus === "Cancelled"
                      ? "Camp Cancelled"
                      : liveStatus === "Completed"
                      ? "Camp Completed"
                      : isFull
                      ? "Camp Full"
                      : liveDonorCooldown.cooldownActive
                      ? `Cooldown (${liveDonorCooldown.remainingCooldownDays}d left)`
                      : !liveDonorCooldown.isEligible
                      ? "Ineligible to Register"
                      : "Registration Closed"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DonorCampsList;
