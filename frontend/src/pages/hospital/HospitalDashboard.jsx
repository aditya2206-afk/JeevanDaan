import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  MapPin,
  Phone,
  Activity,
  Droplet,
  Clock,
  History,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Package,
} from "lucide-react";
import axios from "axios";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, StatusDot } from "@/components/ui/StatusBadge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/helpers";

const HospitalDashboard = () => {
  const [hospital, setHospital] = useState(null);
  const [bloodStock, setBloodStock] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalUnits: 0,
    lowStock: 0,
    expiringSoon: 0,
    pendingRequests: 0,
    totalRequests: 0,
  });

  const loadAll = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);

      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }

      // Fetch hospital profile
      // Use relative path to go through Vite proxy in development
      const apiUrl = "/api/facility/profile";
      const profileRes = await fetch(apiUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!profileRes.ok) {
        throw new Error("Failed to fetch hospital data");
      }

      const profileData = await profileRes.json();
      const h = profileData.data?.facility || profileData.facility || profileData.hospital;

      if (!h) {
        throw new Error("No hospital data found in response");
      }

      // Fetch blood stock + requests in parallel
      const [stockRes, requestsRes] = await Promise.all([
        axios.get("/api/hospital/blood/stock", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get("/api/hospital/blood/requests", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      // Handle different response structures for stock
      let stockData = [];
      if (stockRes.data?.data && Array.isArray(stockRes.data.data)) {
        stockData = stockRes.data.data; // { success: true, data: [...] }
      } else if (stockRes.data?.stock && Array.isArray(stockRes.data.stock)) {
        stockData = stockRes.data.stock; // { stock: [...] }
      } else if (Array.isArray(stockRes.data)) {
        stockData = stockRes.data; // [...]
      } else if (stockRes.data === null || stockRes.data === undefined) {
        stockData = []; // Handle null/undefined response
      } else if (typeof stockRes.data === 'object' && !Array.isArray(stockRes.data)) {
        // Handle case where response is an object without array data
        stockData = [];
      }

      // Handle different response structures for requests
      let requestsData = [];
      if (requestsRes.data?.data && Array.isArray(requestsRes.data.data)) {
        requestsData = requestsRes.data.data;
      } else if (requestsRes.data?.requests && Array.isArray(requestsRes.data.requests)) {
        requestsData = requestsRes.data.requests;
      } else if (Array.isArray(requestsRes.data)) {
        requestsData = requestsRes.data;
      } else if (requestsRes.data === null || requestsRes.data === undefined) {
        requestsData = []; // Handle null/undefined response
      } else if (typeof requestsRes.data === 'object' && !Array.isArray(requestsRes.data)) {
        // Handle case where response is an object without array data
        requestsData = [];
      }

      // Calculate stats
      const totalUnits = stockData.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
      const lowStock = stockData.filter((item) => item.quantity < 5).length;

      const today = new Date();
      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);
      const expiringSoon = stockData.filter((item) => {
        const expiryDate = new Date(item.expiryDate);
        return expiryDate <= nextWeek && expiryDate > today;
      }).length;

      const pendingRequests = requestsData.filter(
        (req) => req.status === "pending",
      ).length;

      setHospital({
        name: h.name,
        email: h.email,
        phone: h.phone,
        type: h.facilityType,
        category: h.facilityCategory,
        address: `${h.address?.street}, ${h.address?.city}, ${h.address?.state} - ${h.address?.pincode}`,
        status: h.status,
        operatingHours: h.operatingHours,
        history: h.history || [],
        lastLogin: h.lastLogin,
      });

      setBloodStock(stockData);
      setRequests(requestsData);
      setStats({
        totalUnits,
        lowStock,
        expiringSoon,
        pendingRequests,
        totalRequests: requestsData.length,
      });
    } catch (err) {
      console.error("Error fetching hospital data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const getLoginHistory = () => {
    if (!hospital?.history) return [];
    return hospital.history
      .filter((event) => event.eventType === "Login")
      .slice(0, 5)
      .map((login) => ({
        date: login.date,
        description: login.description || "System login",
        ip:
          login.description?.match(/\d+\.\d+\.\d+\.\d+/)?.[0] ||
          "Facilities Login",
      }));
  };

  const getRecentActivity = () => {
    if (!hospital?.history) return [];
    return hospital.history
      .filter((event) => event.eventType !== "Login")
      .slice(0, 10)
      .map((activity) => ({
        date: activity.date,
        eventType: activity.eventType,
        description: activity.description,
        referenceId: activity.referenceId,
      }));
  };

  const getStockStatus = (quantity, expiryDate) => {
    const today = new Date();
    const expiry = new Date(expiryDate);

    if (expiry <= today) {
      return { status: "expired", tone: "critical", label: "Expired" };
    }

    const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

    if (daysUntilExpiry <= 3) {
      return { status: "critical", tone: "critical", label: "Critical" };
    } else if (daysUntilExpiry <= 7) {
      return { status: "warning", tone: "warning", label: "Expiring Soon" };
    } else if (quantity < 5) {
      return { status: "low", tone: "warning", label: "Low Stock" };
    } else {
      return { status: "good", tone: "healthy", label: "Healthy" };
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (!hospital) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center bg-white rounded-2xl shadow-xs border border-gray-100 p-8 max-w-sm">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">
            Failed to load hospital data
          </h3>
          <p className="text-sm text-gray-600 mb-5">
            Please try refreshing the page or contact support.
          </p>
          <button
            onClick={() => loadAll(true)}
            className="bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const loginHistory = getLoginHistory();
  const recentActivity = getRecentActivity();

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Hospital Operations
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Monitor blood inventory, requests, and facility activity.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium transition-all disabled:opacity-50 shadow-xs hover:shadow-md"
            >
              <RefreshCw className={cn("w-4 h-4", refreshing ? "animate-spin text-[#C8102E]" : "text-[#C8102E]")} />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
            <Link
              to="/hospital/request-blood"
              className="flex items-center gap-2 px-4 py-2 bg-[#C8102E] hover:bg-[#800D1B] text-white rounded-xl text-sm font-semibold transition-all shadow-sm shadow-red-900/20"
            >
              <Droplet className="w-4 h-4" />
              <span>New Request</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Facility Profile Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white flex items-center justify-center shrink-0 shadow-md shadow-red-900/20 font-bold text-xl">
            <Building2 className="w-7 h-7" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-gray-900 truncate">
                  {hospital.name}
                </h2>
                <p className="text-sm text-gray-500">{hospital.email}</p>

                <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-2.5 text-sm text-gray-600">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#C8102E]" />
                    {hospital.address}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-[#C8102E]" />
                    {hospital.phone}
                  </span>
                </div>
              </div>

              <div className="md:text-right shrink-0">
                <StatusBadge
                  status={hospital.status?.toUpperCase() || "ACTIVE"}
                  tone="success"
                  icon={ShieldCheck}
                  iconClassName="w-3.5 h-3.5"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Last login:{" "}
                  {hospital.lastLogin
                    ? new Date(hospital.lastLogin).toLocaleString()
                    : "Never"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <StatCard
          label="Total Units"
          value={stats.totalUnits}
          suffix="units"
          accentColor="primary"
          icon={Package}
          iconBg="bg-[#FFF1F2]"
          iconColor="text-[#C8102E]"
          note="Units in blood bank"
        />

        <StatCard
          label="Blood Types"
          value={bloodStock.length}
          suffix="types"
          accentColor="primary"
          icon={Droplet}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          note="Groups in inventory"
        />

        <StatCard
          label="Low Stock"
          value={stats.lowStock}
          suffix="alerts"
          accentColor="warning"
          icon={AlertTriangle}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          note="Types under 5 units"
        />

        <StatCard
          label="Expiring Soon"
          value={stats.expiringSoon}
          suffix="units"
          accentColor="danger"
          icon={Clock}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          note="Units expiring in 7 days"
        />

        <StatCard
          label="Pending Requests"
          value={stats.pendingRequests}
          suffix={`of ${stats.totalRequests}`}
          accentColor="success"
          icon={Activity}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          note="Awaiting processing"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blood Inventory Overview */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Droplet className="w-5 h-5 text-[#C8102E]" />
              Blood Inventory
            </h2>
            <Link to="/hospital/inventory" className="text-xs font-semibold text-[#C8102E] hover:text-[#800D1B]">
              View All
            </Link>
          </div>

          {bloodStock.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-3">
                <Droplet className="w-6 h-6" />
              </div>
              <p className="text-sm text-gray-600 mb-4">
                No blood inventory available
              </p>
              <Link
                to="/hospital/request-blood"
                className="inline-block bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
              >
                Request Blood
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {bloodStock.slice(0, 6).map((item) => {
                const status = getStockStatus(item.quantity, item.expiryDate);

                return (
                  <div
                    key={item._id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-8 rounded-lg bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white text-xs font-bold flex items-center justify-center">
                        {item.bloodGroup}
                      </span>
                      <span className="text-sm font-semibold text-gray-900">
                        {item.quantity} <span className="font-normal text-gray-500">units</span>
                      </span>
                    </div>
                    <StatusBadge
                      status={status.label}
                      tone={status.tone}
                    />
                  </div>
                );
              })}

              {bloodStock.length > 6 && (
                <Link
                  to="/hospital/inventory"
                  className="block w-full text-center text-[#C8102E] hover:text-[#800D1B] text-sm font-medium py-2 border border-dashed border-gray-200 rounded-xl hover:border-[#C8102E]/40 transition-colors"
                >
                  View All {bloodStock.length} Blood Types
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Recent Requests */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#C8102E]" />
              Recent Blood Requests
            </h2>
            <Link to="/hospital/request-history" className="text-xs font-semibold text-[#C8102E] hover:text-[#800D1B]">
              View All
            </Link>
          </div>

          {requests.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-3">
                <Activity className="w-6 h-6" />
              </div>
              <p className="text-sm text-gray-600">No blood requests yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {requests.slice(0, 5).map((request) => {
                const statusTone =
                  request.status === "accepted"
                    ? "success"
                    : request.status === "rejected"
                      ? "critical"
                      : "warning";
                const statusLabel =
                  request.status === "pending" ? "Pending" : request.status === "accepted" ? "Accepted" : "Rejected";

                return (
                  <div
                    key={request._id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-8 rounded-lg bg-[#FFF1F2] text-[#C8102E] text-xs font-bold flex items-center justify-center">
                        {request.bloodType}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-gray-900">
                          {request.units} <span className="font-normal text-gray-500">units</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {request.labId?.name || "Unknown Lab"}
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      status={statusLabel}
                      tone={statusTone}
                    />
                  </div>
                );
              })}

              {requests.length > 5 && (
                <Link
                  to="/hospital/request-history"
                  className="block w-full text-center text-[#C8102E] hover:text-[#800D1B] text-sm font-medium py-2 border border-dashed border-gray-200 rounded-xl hover:border-[#C8102E]/40 transition-colors"
                >
                  View All {requests.length} Requests
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Login History */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#C8102E]" />
            Recent Logins
          </h2>

          {loginHistory.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">
              No login history available
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {loginHistory.map((login, index) => (
                <div key={index} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#FFF1F2] text-[#C8102E] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800">{login.ip}</p>
                      <p className="text-xs text-gray-500">{login.description}</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                    {new Date(login.date).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <History className="w-5 h-5 text-[#C8102E]" />
            Recent Activity
          </h2>

          {recentActivity.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">
              No recent activity
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentActivity.map((activity, index) => (
                <div key={index} className="py-3">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-sm font-semibold text-gray-800 capitalize">
                      {activity.eventType?.toLowerCase().replace("_", " ")}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(activity.date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">{activity.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HospitalDashboard;