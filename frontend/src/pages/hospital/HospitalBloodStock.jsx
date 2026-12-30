import { useEffect, useState } from "react";
import axios from "axios";
import {
  Droplet,
  Plus,
  AlertTriangle,
  CheckCircle,
  Calendar,
  RefreshCw,
  ArrowLeft,
  Link as LinkIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, StatusDot } from "@/components/ui/StatusBadge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/helpers";

const HospitalBloodStock = () => {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalUnits: 0,
    lowStock: 0,
    expiringSoon: 0,
    bloodTypes: 0,
    criticalCount: 0,
  });

  const bloodTypes = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

  const loadStock = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/hospital/blood/stock", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const stockData = res.data.data || [];
      setStock(stockData);
      calculateStats(stockData);
    } catch (err) {
      console.error("Load stock error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateStats = (stockData) => {
    const totalUnits = stockData.reduce((sum, item) => sum + item.quantity, 0);
    const lowStock = stockData.filter((item) => item.quantity < 10).length;

    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    const next3Days = new Date(today);
    next3Days.setDate(today.getDate() + 3);

    const expiringSoon = stockData.filter((item) => {
      const expiryDate = new Date(item.expiryDate);
      return expiryDate <= nextWeek && expiryDate > today;
    }).length;

    const criticalCount = stockData.filter((item) => {
      const expiryDate = new Date(item.expiryDate);
      return expiryDate <= next3Days && expiryDate > today;
    }).length;

    setStats({
      totalUnits,
      lowStock,
      expiringSoon,
      bloodTypes: stockData.length,
      criticalCount: criticalCount + stockData.filter((item) => item.quantity < 5).length,
    });
  };

  useEffect(() => {
    loadStock();
  }, []);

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
      return { status: "warning", tone: "warning", label: "Warning" };
    } else if (quantity < 5) {
      return { status: "low", tone: "warning", label: "Low Stock" };
    } else {
      return { status: "good", tone: "healthy", label: "Good" };
    }
  };

  const getDaysLeft = (expiryDate) => {
    if (!expiryDate) return null;
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diff = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const hasCriticalItems = () => {
    return stock.some((item) => {
      const daysLeft = getDaysLeft(item.expiryDate);
      return (
        (daysLeft !== null && daysLeft <= 3) ||
        item.quantity < 5
      );
    });
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const criticalAlerts = stock.filter((item) => {
    const daysLeft = getDaysLeft(item.expiryDate);
    const status = getStockStatus(item.quantity, item.expiryDate);
    return (
      status.tone === "critical" ||
      status.tone === "warning" ||
      (daysLeft !== null && daysLeft <= 3) ||
      item.quantity < 5
    );
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/hospital"
              className="w-10 h-10 rounded-xl bg-gray-100 text-gray-600 hover:bg-[#FFF1F2] hover:text-[#C8102E] flex items-center justify-center transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Blood Inventory
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Track and manage your hospital's blood supply levels
              </p>
            </div>
          </div>
          <button
            onClick={() => loadStock(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium transition-all disabled:opacity-50 shadow-xs hover:shadow-md"
          >
            <RefreshCw className={cn("w-4 h-4", refreshing ? "animate-spin text-[#C8102E]" : "text-[#C8102E]")} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Critical Alerts */}
      {hasCriticalItems() && (
        <AlertBanner
          type="danger"
          icon={AlertTriangle}
          title="Inventory Alerts"
          description="Some blood units are running low or approaching expiry and require attention."
          ctaText="Request Blood"
          ctaHref="/hospital/request-blood"
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Units"
          value={stats.totalUnits}
          suffix="in stock"
          accentColor="primary"
          icon={Droplet}
          iconBg="bg-[#FFF1F2]"
          iconColor="text-[#C8102E]"
          note={`${stats.bloodTypes} blood types`}
        />

        <StatCard
          label="Blood Types"
          value={stats.bloodTypes}
          suffix="types"
          accentColor="primary"
          icon={Droplet}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          note="Tracked inventory groups"
        />

        <StatCard
          label="Low Stock"
          value={stats.lowStock}
          suffix="types"
          accentColor={stats.lowStock > 0 ? "warning" : "success"}
          icon={AlertTriangle}
          iconBg={stats.lowStock > 0 ? "bg-amber-50" : "bg-emerald-50"}
          iconColor={stats.lowStock > 0 ? "text-amber-600" : "text-emerald-600"}
          note="Types under 10 units"
        />

        <StatCard
          label="Expiring Soon"
          value={stats.expiringSoon}
          suffix="units"
          accentColor={stats.expiringSoon > 0 ? "danger" : "success"}
          icon={Calendar}
          iconBg={stats.expiringSoon > 0 ? "bg-purple-50" : "bg-emerald-50"}
          iconColor={stats.expiringSoon > 0 ? "text-purple-600" : "text-emerald-600"}
          note="Expiring within 7 days"
        />
      </div>

      {/* Blood Type Grid */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Droplet className="w-5 h-5 text-[#C8102E]" />
          Blood Type Overview
        </h2>

        {stock.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-4">
              <Droplet className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-medium text-gray-800 mb-2">
              No blood inventory recorded
            </h3>
            <p className="text-gray-600 mb-6">
              Start tracking your blood stock by adding units.
            </p>
            <Link
              to="/hospital/request-blood"
              className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              Request Blood
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {bloodTypes.map((bloodType) => {
              const stockItem = stock.find((item) => item.bloodGroup === bloodType);
              if (!stockItem) {
                return (
                  <div
                    key={bloodType}
                    className="bg-gray-50 rounded-xl p-4 text-center border border-gray-200"
                  >
                    <div className="text-sm font-bold text-gray-500 mb-2">{bloodType}</div>
                    <div className="text-2xl font-bold text-gray-400 mb-2">—</div>
                  </div>
                );
              }

              const status = getStockStatus(stockItem.quantity, stockItem.expiryDate);
              const daysLeft = getDaysLeft(stockItem.expiryDate);
              const isExpired = daysLeft !== null && daysLeft <= 0;

              return (
                <div
                  key={bloodType}
                  className={cn(
                    "rounded-xl p-4 text-center transition-all",
                    status.tone === "healthy" &&
                      "bg-emerald-50 border border-emerald-100 hover:shadow-sm",
                    status.tone === "warning" &&
                      "bg-amber-50 border border-amber-100",
                    status.tone === "critical" &&
                      cn("bg-red-50 border border-red-100", isExpired && "opacity-60"),
                  )}
                >
                  <div
                    className={cn(
                      "text-sm font-bold mb-1",
                      status.tone === "healthy"
                        ? "text-emerald-700"
                        : status.tone === "warning"
                          ? "text-amber-700"
                          : "text-red-700",
                    )}
                  >
                    {bloodType}
                  </div>
                  <div className="text-2xl font-bold mb-1">{stockItem.quantity}</div>
                  <div className="text-xs text-gray-500 mb-2">
                    {isExpired ? "Expired" : daysLeft !== null ? `${daysLeft} days` : "—"}
                  </div>
                  <StatusBadge status={status.label} tone={status.tone} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Critical Alerts Section */}
      <div id="alerts" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Critical Items Alert */}
        {criticalAlerts.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#C8102E]" />
              Important Alerts
            </h2>
            <div className="space-y-3">
              {criticalAlerts.slice(0, 5).map((item) => {
                const status = getStockStatus(item.quantity, item.expiryDate);
                const daysLeft = getDaysLeft(item.expiryDate);

                let alertMessage = "";
                if (status.status === "expired") {
                  alertMessage = "Blood units have expired";
                } else if (status.status === "critical") {
                  alertMessage = "Blood expiring within 3 days";
                } else if (status.status === "warning") {
                  alertMessage = daysLeft !== null ? `Expiring in ${daysLeft} days` : "Low stock";
                } else if (item.quantity < 5) {
                  alertMessage = "Very low stock level";
                }

                return (
                  <div
                    key={item._id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100"
                  >
                    <div className="flex items-center gap-3">
                      <StatusDot tone={status.tone} />
                      <span className="font-medium text-gray-800">{item.bloodGroup}</span>
                      <span className="text-sm text-gray-600">{alertMessage}</span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {item.quantity} units • Expires{" "}
                      {daysLeft !== null
                        ? new Date(item.expiryDate).toLocaleDateString()
                        : "—"}
                    </span>
                  </div>
                );
              })}
              {criticalAlerts.length > 5 && (
                <p className="text-xs text-gray-500 text-center pt-2">
                  {criticalAlerts.length - 5} more items with alerts
                </p>
              )}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#C8102E]" />
              Quick Actions
            </h2>
            <div className="space-y-3">
              <Link
                to="/hospital/request-blood"
                className="w-full flex items-center justify-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2.5 rounded-xl font-medium transition-colors"
              >
                Request More Blood
              </Link>
              <button
                onClick={() => loadStock(true)}
                disabled={refreshing}
                className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-xl font-medium transition-all disabled:opacity-50 shadow-xs"
              >
                <RefreshCw className={cn("w-4 h-4", refreshing ? "animate-spin" : "")} />
                Refresh Inventory
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#C8102E]" />
              Stock Status Guide
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-3">
                <StatusDot tone="healthy" />
                <span className="text-gray-700">
                  <span className="font-medium text-gray-800">Good</span>: Adequate stock, not expiring soon
                </span>
              </div>
              <div className="flex items-center gap-3">
                <StatusDot tone="warning" />
                <span className="text-gray-700">
                  <span className="font-medium text-gray-800">Low Stock</span>: Less than 5 units available
                </span>
              </div>
              <div className="flex items-center gap-3">
                <StatusDot tone="warning" />
                <span className="text-gray-700">
                  <span className="font-medium text-gray-800">Warning</span>: Expiring within 7 days
                </span>
              </div>
              <div className="flex items-center gap-3">
                <StatusDot tone="critical" />
                <span className="text-gray-700">
                  <span className="font-medium text-gray-800">Critical</span>: Expiring within 3 days
                </span>
              </div>
              <div className="flex items-center gap-3">
                <StatusDot tone="critical" />
                <span className="text-gray-700 line-through opacity-60">
                  <span className="font-medium text-gray-800">Expired</span>: Blood units have expired
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalBloodStock;