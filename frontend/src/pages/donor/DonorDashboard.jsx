import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  Droplet,
  Calendar,
  Users,
  Activity,
  Clock,
  MapPin,
  Phone,
  Mail,
  User,
  Shield,
  Award,
  Heart,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ChevronDown,
  Share2,
} from "lucide-react";
import { cn } from "@/utils/helpers";

// Simple pluralization helper
const s = (count) => count === 1 ? "" : "s";
import { toast } from "react-hot-toast";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, StatusDot } from "@/components/ui/StatusBadge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { useLiveTime } from "@/hooks/useLiveTime";
import {
  formatCampDateIST,
  formatCampTimeIST,
  getCampRegistrationEligibility,
  getCampStatusTone,
} from "@/utils/campStatus";

// Use relative path to go through Vite proxy in development
const API_URL = "/api/donor";

const DonorDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [donor, setDonor] = useState(null);
  const [history, setHistory] = useState([]);
  const [availableCamps, setAvailableCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const now = useLiveTime(availableCamps, 10000);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Authentication required");
        return;
      }

      const [profileRes, historyRes, statsRes, campsRes] = await Promise.all([
        axios.get(`${API_URL}/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/history`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios
          .get(`${API_URL}/stats`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          .catch(() => ({ data: {} })),
        axios
          .get(`${API_URL}/camps`, {
            params: { limit: 6 },
            headers: { Authorization: `Bearer ${token}` },
          })
          .catch(() => ({ data: {} })),
      ]);

      const donorData = profileRes.data?.data?.donor || profileRes.data?.donor || profileRes.data;
      setDonor(donorData);

      const campsPayload = campsRes.data?.data || {};
      setAvailableCamps(Array.isArray(campsPayload.camps) ? campsPayload.camps : []);

      const historyPayload = historyRes.data?.data || historyRes.data;
      const historyData = Array.isArray(historyPayload?.history)
        ? historyPayload.history
        : Array.isArray(historyPayload)
        ? historyPayload
        : [];
      setHistory(historyData);

      const statsData = statsRes.data?.data || statsRes.data || {};
      const totalDonations = statsData.totalDonations ?? donorData?.totalDonations ?? historyData.length;
      const livesImpacted = totalDonations * 3;
      const achievementLevel =
        totalDonations >= 10
          ? "Gold Hero"
          : totalDonations >= 5
            ? "Silver Guardian"
            : totalDonations >= 1
              ? "Bronze Lifesaver"
              : "New Donor";

      const nextMilestone =
        totalDonations < 5 ? 5 : totalDonations < 10 ? 10 : 15;
      const completionRate = Math.min(
        100,
        Math.round((totalDonations / nextMilestone) * 100)
      );

      setDashboard({
        stats: {
          totalDonations,
          livesImpacted,
          achievementLevel,
          nextMilestone,
          completionRate,
          ...statsRes.data,
        },
        recentActivity: historyData.slice(0, 5),
      });
    } catch (error) {
      console.error("Donor Dashboard Error:", error);
      const message =
        error.response?.data?.message || "Failed to load donor dashboard data";
      toast.error(message);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
    toast.success("Dashboard updated");
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchDashboardData();
      setLoading(false);
    };
    loadData();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const nextDonationDate = donor?.nextEligibleDate
    ? new Date(donor.nextEligibleDate)
    : null;
  const nowMs = Date.now();
  const msRemaining = nextDonationDate ? nextDonationDate.getTime() - nowMs : 0;
  const cooldownActive = Boolean(nextDonationDate && msRemaining > 0);
  const isEligible = !cooldownActive && (donor?.isEligible ?? donor?.eligibleToDonate ?? false);
  const daysUntilEligible = cooldownActive
    ? donor?.remainingCooldownDays || Math.ceil(msRemaining / (1000 * 60 * 60 * 24))
    : 0;
  const nextEligibleFormatted =
    donor?.nextEligibleDateFormatted ||
    (nextDonationDate
      ? new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(nextDonationDate)
      : null);

  const getMilestoneProgress = () => {
    if (!dashboard?.stats) return 0;
    const { totalDonations, nextMilestone } = dashboard.stats;
    if (totalDonations >= 15) return 100;
    return Math.min(100, Math.round((totalDonations / nextMilestone) * 100));
  };

  const milestoneProgress = getMilestoneProgress();

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white flex items-center justify-center shrink-0 shadow-md shadow-red-900/20 font-bold text-xl">
              {donor?.bloodGroup || <Droplet className="w-7 h-7" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900">
                  Welcome back, {donor?.fullName?.split(" ")[0] || "Donor"}!
                </h1>
                {isEligible ? (
                  <StatusBadge
                    status="eligible"
                    tone="eligible"
                  />
                ) : (
                  <StatusBadge
                    status="rest"
                    tone="rest"
                  />
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Your donations directly save lives in critical hospital emergencies.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium transition-all disabled:opacity-50 shadow-xs hover:shadow-md"
            >
              <RefreshCw className={cn("w-4 h-4", refreshing ? "animate-spin text-[#C8102E]" : "text-[#C8102E]")} />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
            <Link
              to="/donor/camps"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold rounded-xl shadow-sm shadow-red-900/20 transition-all"
            >
              <Calendar className="w-4 h-4" />
              <span>Find Camps</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Eligibility Callout Banner */}
      {isEligible && (
        <AlertBanner
          type="success"
          title="You are currently eligible to donate blood!"
          description="Visit a nearby registered blood camp or schedule with a verified facility today."
          ctaText="Schedule Donation"
          ctaHref="/donor/camps"
          icon={CheckCircle2}
        />
      )}

      {cooldownActive && nextDonationDate && (
        <AlertBanner
          type="warning"
          title={`90-Day Cooldown Active • ${daysUntilEligible} rest ${daysUntilEligible === 1 ? "day" : "days"} remaining`}
          description={`You recently donated blood. You can donate again on ${nextEligibleFormatted}.`}
          icon={Clock}
        />
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Donations"
          value={dashboard?.stats?.totalDonations || 0}
          suffix="units"
          accentColor="primary"
          icon={Droplet}
          iconBg="bg-[#FFF1F2]"
          iconColor="text-[#C8102E]"
          progress={{
            value: milestoneProgress,
            target: "units",
            max: 100,
            color: "bg-[#C8102E]",
          }}
        />

        <StatCard
          label="Lives Impacted"
          value={dashboard?.stats?.livesImpacted || 0}
          suffix="est. lives saved"
          accentColor="success"
          icon={Users}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          note={<><Sparkles className="w-3.5 h-3.5 text-amber-500 inline" /> Each donation saves up to 3 lives</>}
        />

        <StatCard
          label="Donor Level"
          value={dashboard?.stats?.achievementLevel || "Bronze Lifesaver"}
          accentColor="primary"
          icon={Award}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          note="Keep donating to unlock badges"
        />

        <StatCard
          label="Next Window"
          value={
            isEligible
              ? "Available Now"
              : nextEligibleFormatted || "Available Now"
          }
          accentColor="primary"
          icon={Calendar}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          note={
            isEligible
              ? "Ready for your next cycle"
              : cooldownActive
              ? `${daysUntilEligible} rest ${daysUntilEligible === 1 ? "day" : "days"} remaining`
              : "Donation currently on hold"
          }
        />
      </div>

      {/* Main Grid: Donation Journey & Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: History & Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* History */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-[#C8102E]" />
                  Donation History
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Verified records of your past blood donations
                </p>
              </div>
              <Link
                to="/donor/history"
                className="text-xs font-semibold text-[#C8102E] hover:text-[#800D1B] flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {history.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {history.slice(0, 5).map((donation, index) => (
                  <div
                    key={donation._id || index}
                    className="py-3.5 flex items-center justify-between hover:bg-gray-50/60 px-3 -mx-3 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#C8102E] flex items-center justify-center shrink-0">
                        <Droplet className="w-5 h-5 fill-current" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {donation.campTitle
                            ? `${donation.campTitle} (${donation.facility || "Authorized Facility"})`
                            : donation.facility || "Authorized Facility"}
                        </p>
                        <p className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                          <span>
                            {new Date(
                              donation.donationDate || donation.date || donation.createdAt
                            ).toLocaleDateString()}
                          </span>
                          <span>•</span>
                          <span className="font-medium text-gray-700">
                            {donation.bloodType || donation.bloodGroup || donor?.bloodGroup}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge
                        status="Completed"
                        tone="success"
                      />
                      <p className="text-xs text-gray-500 mt-1 font-medium">
                        {donation.quantity || 1} unit{s(donation.quantity || 1)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-3">
                  <Droplet className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-gray-800">
                  No donation records yet
                </p>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                  Make your first donation at an authorized blood bank or nearby camp to start tracking your impact.
                </p>
                <Link
                  to="/donor/camps"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8102E] text-white rounded-xl text-xs font-semibold hover:bg-[#800D1B] transition-colors"
                >
                  Explore Upcoming Camps
                </Link>
              </div>
            )}
          </div>

          {/* Available Blood Camps (Upcoming & Ongoing only; Completed & Cancelled hidden) */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#C8102E]" />
                  Available Blood Camps
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Upcoming and ongoing camps open for registration
                </p>
              </div>
              <Link
                to="/donor/camps"
                className="text-xs font-semibold text-[#C8102E] hover:text-[#800D1B] flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {(() => {
              const visibleAvailableCamps = availableCamps
                .filter((camp) => {
                  const { status, isFull } = getCampRegistrationEligibility(camp, now);
                  return (status === "Upcoming" || status === "Ongoing") && (!isFull || camp.isRegistered);
                })
                .slice(0, 3);

              if (visibleAvailableCamps.length === 0) {
                return (
                  <p className="text-sm text-gray-500 text-center py-6">
                    No upcoming or ongoing camps available right now.
                  </p>
                );
              }

              return (
                <div className="space-y-3">
                  {visibleAvailableCamps.map((camp) => {
                    const { status: liveStatus } = getCampRegistrationEligibility(camp, now);
                    return (
                      <div
                        key={camp._id}
                        className="p-4 rounded-xl border border-gray-100 hover:border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-gray-900">{camp.title}</h3>
                            <StatusBadge text={liveStatus} tone={getCampStatusTone(liveStatus)} size="small" />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatCampDateIST(camp.date)} • {formatCampTimeIST(camp)} • {[camp.location?.venue, camp.location?.city].filter(Boolean).join(", ")}
                          </p>
                        </div>
                        <Link
                          to="/donor/camps"
                          className={cn(
                            "px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 text-center transition-colors",
                            isEligible && !camp.isRegistered
                              ? "bg-[#C8102E] hover:bg-[#800D1B] text-white"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          )}
                        >
                          {camp.isRegistered ? "Registered" : isEligible ? "Register" : "View Camp"}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Quick Actions Bar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#C8102E]" />
              Quick Donor Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link
                to="/donor/camps"
                className="p-4 rounded-xl border border-gray-200 hover:border-[#C8102E]/30 hover:bg-[#FFF1F2]/20 transition-all group"
              >
                <div className="w-9 h-9 rounded-lg bg-red-50 text-[#C8102E] flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Find Blood Camps</h3>
                <p className="text-xs text-gray-500 mt-1">Discover verified upcoming blood drives near you</p>
              </Link>

              <Link
                to="/donor/profile"
                className="p-4 rounded-xl border border-gray-200 hover:border-[#C8102E]/30 hover:bg-[#FFF1F2]/20 transition-all group"
              >
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <User className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Health Profile</h3>
                <p className="text-xs text-gray-500 mt-1">Update weight, contact, and address records</p>
              </Link>

              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.origin);
                  toast.success("Platform link copied to clipboard!");
                }}
                className="p-4 rounded-xl border border-gray-200 hover:border-[#C8102E]/30 hover:bg-[#FFF1F2]/20 transition-all text-left group"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  <Share2 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Invite a Donor</h3>
                <p className="text-xs text-gray-500 mt-1">Share JeevanDaan and inspire friends to save lives</p>
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Donor Info Card & Health Card */}
        <div className="space-y-6">
          {/* Profile Card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Registered Details</h2>
              <Link
                to="/donor/profile"
                className="text-xs font-semibold text-[#C8102E] hover:underline flex items-center gap-1"
              >
                Edit Profile <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-gray-50 text-gray-500 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Name</p>
                  <p className="font-semibold text-gray-800 truncate">{donor?.fullName || "—"}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-gray-50 text-gray-500 mt-0.5">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Email</p>
                  <p className="font-semibold text-gray-800 truncate">{donor?.email || "—"}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-gray-50 text-gray-500 mt-0.5">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Phone</p>
                  <p className="font-semibold text-gray-800">{donor?.phone || "—"}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-gray-50 text-gray-500 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Location</p>
                  <p className="font-semibold text-gray-800">
                    {donor?.address?.city
                      ? `${donor.address.city}, ${donor.address.state || ""}`
                      : "Not provided"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Health Metrics Card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <h2 className="text-base font-bold text-gray-900 mb-4">Health Overview</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#FFF1F2] to-white border border-gray-100">
                <p className="text-xs text-gray-500">Blood Type</p>
                <p className="text-lg font-extrabold text-[#C8102E] mt-0.5">
                  {donor?.bloodGroup || "—"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#FFF1F2] to-white border border-gray-100">
                <p className="text-xs text-gray-500">Age</p>
                <p className="text-lg font-bold text-gray-800 mt-0.5">
                  {donor?.age ? `${donor.age} yrs` : "—"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#FFF1F2] to-white border border-gray-100">
                <p className="text-xs text-gray-500">Weight</p>
                <p className="text-lg font-bold text-gray-800 mt-0.5">
                  {donor?.weight ? `${donor.weight} kg` : "—"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200">
                <p className="text-xs text-gray-500">Status</p>
                <p className="text-sm font-bold text-emerald-600 mt-1 capitalize">
                  {donor?.status || "Active"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonorDashboard;