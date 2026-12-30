import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Droplet,
  Calendar,
  Users,
  Activity,
  Clock,
  MapPin,
  Phone,
  Mail,
  Building2,
  Shield,
  LogIn,
  AlertCircle,
  RefreshCw,
  Beaker,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, StatusDot } from "@/components/ui/StatusBadge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/helpers";
import { computeCampStatus, formatCampDateIST, getCampStatusTone } from "@/utils/campStatus";
import { useLiveTime } from "@/hooks/useLiveTime";

// Use relative path to go through Vite proxy in development
const API_URL = "/api/blood-lab";

const BloodLabDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [stock, setStock] = useState([]);
  const [lab, setLab] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const now = useLiveTime(dashboard?.recentCamps, 10000);

  // Fetch all dashboard data
  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error("Authentication required");
        return;
      }

      const [dashboardRes, stockRes, profileRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/blood/stock`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        // Use the history endpoint instead of dashboard for history data
        axios
          .get(`${API_URL}/history`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          .catch(() => {
            // Fallback to dashboard if history endpoint doesn't exist
            return axios.get(`${API_URL}/dashboard`, {
              headers: { Authorization: `Bearer ${token}` },
            });
          }),
      ]);

      const dashPayload = dashboardRes.data?.data || dashboardRes.data || {};
      setDashboard(dashPayload);

      let stockData = [];
      if (stockRes.data?.data && Array.isArray(stockRes.data.data)) {
        stockData = stockRes.data.data;
      } else if (Array.isArray(stockRes.data)) {
        stockData = stockRes.data;
      }
      setStock(stockData);

      const facilityProfile = dashPayload.facility || {};
      const histPayload = profileRes.data?.data || profileRes.data || {};
      const historyData = Array.isArray(histPayload.activity)
        ? histPayload.activity
        : facilityProfile.history || [];

      setLab({
        ...facilityProfile,
        history: historyData,
      });
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to load dashboard data";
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

  const totalUnits = stock.reduce(
    (sum, blood) => sum + (blood.quantity || 0),
    0,
  );
  const criticalStock = stock.filter(
    (blood) => (blood.quantity || 0) < 10,
  ).length;

  // Get login history - filter for login events
  const loginHistory =
    lab?.history?.filter((h) => h.eventType === "Login") || [];

  const getStockTone = (quantity) => {
    if (quantity < 5) return "critical";
    if (quantity < 10) return "warning";
    return "healthy";
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Blood Lab Operations
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Inventory levels, donation drives, and facility activity.
            </p>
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
              to="/lab/camps"
              className="flex items-center gap-2 px-4 py-2 bg-[#C8102E] hover:bg-[#800D1B] text-white rounded-xl text-sm font-semibold transition-all shadow-sm shadow-red-900/20"
            >
              <Calendar className="w-4 h-4" />
              <span>Organize Camp</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Critical Stock Alert */}
      {criticalStock > 0 && (
        <AlertBanner
          type="critical"
          icon={AlertCircle}
          title="Critical Blood Stock Alert"
          description={`${criticalStock} blood batch${criticalStock > 1 ? "es" : ""} below minimum safe inventory levels. Immediate restocking recommended.`}
          ctaText="Review Inventory"
          ctaHref="/lab/inventory"
        />
      )}

      {/* Lab Profile Card */}
      {lab && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white flex items-center justify-center shrink-0 shadow-md shadow-red-900/20 font-bold text-xl">
              <Beaker className="w-7 h-7" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-gray-900 truncate">
                    {lab.name || "Blood Laboratory"}
                  </h2>
                  <p className="text-sm text-gray-500">{lab.email || "—"}</p>

                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-2.5 text-sm text-gray-600">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#C8102E]" />
                      {lab.address ? `${lab.address.city}, ${lab.address.state}` : "Location not set"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-[#C8102E]" />
                      {lab.phone || "—"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#C8102E]" />
                      {lab.operatingHours?.open || "--"} - {lab.operatingHours?.close || "--"}
                    </span>
                  </div>
                </div>

                <div className="md:text-right shrink-0">
                  <StatusBadge
                    status={lab.status?.toUpperCase() || "APPROVED"}
                    tone={lab.status === "approved" ? "healthy" : "warning"}
                    icon={ShieldCheck}
                    iconClassName="w-3.5 h-3.5"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Verified Testing Facility
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Camps"
          value={dashboard?.stats?.totalCamps?.toLocaleString() || 0}
          suffix="camps"
          accentColor="primary"
          icon={Calendar}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          trend={dashboard?.stats?.campsTrend ? { value: `${dashboard.stats.campsTrend}%`, positive: true, label: "vs last month" } : null}
          note="Organized drives"
        />

        <StatCard
          label="Total Donors"
          value={dashboard?.stats?.totalDonors?.toLocaleString() || 0}
          suffix="registered"
          accentColor="primary"
          icon={Users}
          iconBg="bg-[#FFF1F2]"
          iconColor="text-[#C8102E]"
          trend={dashboard?.stats?.donorsTrend ? { value: `${dashboard.stats.donorsTrend}%`, positive: true, label: "vs last month" } : null}
          note="Donors registered"
        />

        <StatCard
          label="Blood Units in Stock"
          value={totalUnits.toLocaleString()}
          suffix="units"
          accentColor={criticalStock > 0 ? "danger" : "success"}
          icon={Droplet}
          iconBg={criticalStock > 0 ? "bg-[#FFF1F2]" : "bg-emerald-50"}
          iconColor={criticalStock > 0 ? "text-[#C8102E]" : "text-emerald-600"}
          note={criticalStock > 0 ? `${criticalStock} critical groups` : "Healthy levels across groups"}
        />

        <StatCard
          label="Scheduled Camps"
          value={dashboard?.stats?.upcomingCamps?.toLocaleString() || 0}
          suffix="active"
          accentColor="warning"
          icon={Activity}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          note="Upcoming donation drives"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blood Stock Section */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Droplet className="w-5 h-5 text-[#C8102E]" />
                Blood Inventory Overview
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Current blood units categorized by type</p>
            </div>
            <Link to="/lab/inventory" className="text-xs font-semibold text-[#C8102E] hover:text-[#800D1B]">
              Manage Stock
            </Link>
          </div>

          {stock.length > 0 ? (
            <div className="space-y-2">
              {stock.slice(0, 6).map((blood) => {
                const bloodType = blood.bloodGroup || blood.bloodType;
                const quantity = blood.quantity || 0;
                const tone = getStockTone(quantity);
                const label = tone === "healthy" ? "Healthy" : tone === "warning" ? "Low Stock" : "Critical";

                return (
                  <div
                    key={blood._id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-8 rounded-lg bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white text-xs font-bold flex items-center justify-center">
                        {bloodType}
                      </span>
                      <span className="text-sm font-semibold text-gray-900">
                        {quantity} <span className="font-normal text-gray-500">units</span>
                      </span>
                    </div>
                    <StatusBadge
                      status={label}
                      tone={tone}
                    />
                  </div>
                );
              })}

              {stock.length > 6 && (
                <Link
                  to="/lab/inventory"
                  className="block w-full text-center text-[#C8102E] hover:text-[#800D1B] text-sm font-medium py-2 border border-dashed border-gray-200 rounded-xl hover:border-[#C8102E]/40 transition-colors"
                >
                  View All {stock.length} Blood Types
                </Link>
              )}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-3">
                <Droplet className="w-6 h-6" />
              </div>
              <p className="text-sm text-gray-600 mb-4">No blood stock data available</p>
              <Link
                to="/lab/inventory"
                className="inline-block bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
              >
                Add Inventory
              </Link>
            </div>
          )}
        </div>

        {/* Recent Camps Section */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#C8102E]" />
                Recent Donation Camps
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Latest organized drives and status</p>
            </div>
            <Link to="/lab/camps" className="text-xs font-semibold text-[#C8102E] hover:text-[#800D1B]">
              View All
            </Link>
          </div>

          {dashboard?.recentCamps?.length > 0 ? (
            <div className="space-y-2">
              {dashboard.recentCamps.slice(0, 5).map((camp) => {
                const liveStatus = computeCampStatus(camp, now);
                const tone = getCampStatusTone(liveStatus);

                return (
                  <div
                    key={camp._id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors"
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <h4 className="text-sm font-semibold text-gray-900 truncate">
                        {camp.title}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {formatCampDateIST(camp.date)}
                        {camp.expectedDonors ? ` • ${camp.expectedDonors} expected donors` : ""}
                      </p>
                    </div>
                    <StatusBadge
                      status={liveStatus}
                      tone={tone}
                    />
                  </div>
                );
              })}

              {dashboard.recentCamps.length > 5 && (
                <Link
                  to="/lab/camps"
                  className="block w-full text-center text-[#C8102E] hover:text-[#800D1B] text-sm font-medium py-2 border border-dashed border-gray-200 rounded-xl hover:border-[#C8102E]/40 transition-colors"
                >
                  View All Camps
                </Link>
              )}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-6 h-6" />
              </div>
              <p className="text-sm text-gray-600 mb-4">No recent camps organized</p>
              <Link
                to="/lab/camps"
                className="inline-block bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
              >
                Schedule First Camp
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Access History Section */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#C8102E]" />
            Security & Login History
          </h2>

          {loginHistory.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {loginHistory
                .slice(-5)
                .reverse()
                .map((h, idx) => (
                  <div key={h._id || idx} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#FFF1F2] text-[#C8102E] flex items-center justify-center shrink-0">
                        <LogIn className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800">System Access</p>
                        <p className="text-xs text-gray-500 truncate">
                          {h.description || "Successful login"}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                      {new Date(h.date).toLocaleString()}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-6">
              No login history available
            </p>
          )}
        </div>

        {/* Activity History Section */}
        {lab?.history?.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#C8102E]" />
              Recent Operations Activity
            </h2>
            <div className="divide-y divide-gray-100">
              {lab.history
                .filter((h) => h.eventType !== "Login")
                .slice(-5)
                .reverse()
                .map((h, idx) => {
                  const getIcon = (eventType) => {
                    switch (eventType) {
                      case "Stock Update":
                        return <Droplet className="w-3.5 h-3.5" />;
                      case "Blood Camp":
                        return <Calendar className="w-3.5 h-3.5" />;
                      default:
                        return <Activity className="w-3.5 h-3.5" />;
                    }
                  };

                  return (
                    <div key={h._id || idx} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center shrink-0">
                          {getIcon(h.eventType)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-800">
                            {h.eventType}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {h.description || "Activity recorded"}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                        {new Date(h.date).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BloodLabDashboard;