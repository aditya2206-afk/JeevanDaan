import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Building2,
  Droplet,
  Calendar,
  Heart,
  Activity,
  RefreshCw,
  AlertTriangle,
  Boxes,
  ClipboardList,
  Shield,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { StatCard } from "@/components/ui/StatCard";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      const res = await api.get("/api/admin/dashboard");
      if (res.data?.success) {
        setStats(res.data.data);
        if (showToast) toast.success("Dashboard updated!");
      }
    } catch {
      toast.error("Failed to load admin stats");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) return <DashboardSkeleton />;

  if (!stats) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center bg-white rounded-2xl shadow-xs border border-gray-100 p-8 max-w-sm">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-2">Failed to load dashboard</h3>
          <button
            onClick={() => fetchStats(true)}
            className="bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">System Administration</h1>
            <p className="text-sm text-gray-500 mt-1">Real-time command center backed by MongoDB.</p>
          </div>
          <button
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium transition-all disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4 text-[#C8102E]", refreshing && "animate-spin")} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {(stats.pendingApprovals > 0 || stats.criticalStock > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.pendingApprovals > 0 && (
            <AlertBanner
              type="warning"
              icon={Shield}
              title="Pending Facility Approvals"
              description={`${stats.pendingApprovals} facility registration${stats.pendingApprovals !== 1 ? "s" : ""} awaiting verification.`}
              ctaText="Review Now"
              ctaHref="/admin/verification"
            />
          )}
          {stats.criticalStock > 0 && (
            <AlertBanner
              type="critical"
              icon={AlertTriangle}
              title="Critical Blood Stock Alert"
              description={`${stats.criticalStock} blood group${stats.criticalStock !== 1 ? "s" : ""} below 5 available units.`}
              ctaText="View Stock"
              ctaHref="/admin/inventory"
            />
          )}
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Donors" value={stats.totalDonors ?? 0} note={`${stats.activeDonors ?? 0} eligible now`} accentColor="primary" icon={Users} />
        <StatCard label="Hospitals" value={stats.totalHospitals ?? 0} note={`${stats.totalBloodBanks ?? 0} blood banks`} accentColor="blue" icon={Building2} />
        <StatCard label="Available Units" value={stats.totalAvailableUnits ?? 0} note="Non-expired lab stock" accentColor="success" icon={Droplet} />
        <StatCard label="Total Donations" value={stats.totalDonations ?? 0} note={`${stats.upcomingCamps ?? 0} upcoming camps`} accentColor="purple" icon={Heart} />
      </div>

      {/* Request & Approval KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending Approvals" value={stats.pendingApprovals ?? 0} accentColor="warning" icon={Shield} />
        <StatCard label="Pending Requests" value={stats.pendingRequests ?? 0} accentColor="warning" icon={ClipboardList} />
        <StatCard label="Accepted / Reserved" value={stats.acceptedRequests ?? 0} accentColor="blue" icon={Activity} />
        <StatCard label="Fulfilled Requests" value={stats.fulfilledRequests ?? 0} accentColor="success" icon={CheckCircle2} />
      </div>

      {/* Quick Operations */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
        <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#C8102E]" />
          Quick Operations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Users, title: "Donor Directory", desc: "Search & manage donors", to: "/admin/donors", bg: "bg-red-50", text: "text-[#C8102E]" },
            { icon: Building2, title: "Facility Registry", desc: "Approve or manage facilities", to: "/admin/facilities", bg: "bg-blue-50", text: "text-blue-600" },
            { icon: Boxes, title: "Live Blood Stock", desc: "Audit real-time inventory", to: "/admin/inventory", bg: "bg-emerald-50", text: "text-emerald-600" },
            { icon: Calendar, title: "Camp Management", desc: "Monitor donation drives", to: "/admin/camps", bg: "bg-purple-50", text: "text-purple-600" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to={item.to}
                className="p-4 rounded-xl border border-gray-200 hover:border-[#C8102E]/40 hover:bg-[#FFF1F2]/20 transition-all"
              >
                <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center mb-3", item.bg, item.text)}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">{item.title}</h3>
                <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
        <h2 className="text-base font-bold text-gray-900 mb-4">Recent System Activity</h2>
        {stats.recentActivity?.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {stats.recentActivity.slice(0, 10).map((activity, index) => (
              <div key={index} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-sm text-gray-700">{activity.description}</span>
                <span className="text-xs text-gray-400 shrink-0">
                  {new Date(activity.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-6">No recent activity recorded yet.</p>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
