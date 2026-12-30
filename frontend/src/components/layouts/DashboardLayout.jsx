import { useState, useEffect, useCallback } from "react";
import { Outlet, useNavigate, useLocation, Link } from "react-router-dom";
import {
  Bell,
  Menu,
  X,
  User,
  BarChart3,
  Droplet,
  ClipboardList,
  History,
  Building,
  Shield,
  Calendar,
  Ambulance,
  TestTube,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Heart,
  Boxes,
  CheckCheck,
} from "lucide-react";
import api from "../../utils/api";
import { getProfilePathForRole } from "../../utils/auth";
import { useAuth } from "../../context/AuthContext";
import { LogoutButton } from "../ui/LogoutButton";

const DashboardLayout = ({ userRole }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const { user: userData, role: authRole, isLoading, refreshUser } = useAuth();
  const role = userRole || authRole;

  const navigate = useNavigate();
  const location = useLocation();

  const menuConfig = {
    donor: {
      title: "Donor Dashboard",
      icon: Heart,
      items: [
        { path: "/donor", label: "Overview", icon: BarChart3 },
        { path: "/donor/profile", label: "My Profile", icon: User },
        { path: "/donor/history", label: "Donation History", icon: History },
        { path: "/donor/camps", label: "Blood Camps", icon: Calendar },
      ],
    },
    hospital: {
      title: "Hospital Portal",
      icon: Building,
      items: [
        { path: "/hospital", label: "Dashboard", icon: BarChart3 },
        { path: "/hospital/request-blood", label: "Create Request", icon: ClipboardList },
        { path: "/hospital/inventory", label: "Inventory", icon: Droplet },
        { path: "/hospital/donors", label: "Verified Donors", icon: User },
        { path: "/hospital/request-history", label: "Request History", icon: Ambulance },
        { path: "/hospital/profile", label: "Hospital Profile", icon: Building },
      ],
    },
    blood_lab: {
      title: "Blood Lab Center",
      icon: TestTube,
      items: [
        { path: "/lab", label: "Dashboard", icon: BarChart3 },
        { path: "/lab/inventory", label: "Inventory", icon: Droplet },
        { path: "/lab/donor", label: "Donor Records", icon: User },
        { path: "/lab/requests", label: "Requests", icon: ClipboardList },
        { path: "/lab/camps", label: "Blood Camps", icon: Calendar },
        { path: "/lab/profile", label: "Lab Profile", icon: Building },
      ],
    },
    admin: {
      title: "Administrator",
      icon: Shield,
      items: [
        { path: "/admin", label: "Overview", icon: BarChart3 },
        { path: "/admin/verification", label: "Verifications", icon: Shield },
        { path: "/admin/facilities", label: "Facilities", icon: Building },
        { path: "/admin/donors", label: "Donors", icon: User },
        { path: "/admin/donations", label: "Donation Logs", icon: History },
        { path: "/admin/camps", label: "Blood Camps", icon: Calendar },
        { path: "/admin/inventory", label: "Live Stock", icon: Boxes },
        { path: "/admin/profile", label: "Admin Profile", icon: User },
      ],
    },
  };

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications");
      if (res.data?.success) {
        setNotifications(res.data.data?.notifications || []);
        setUnreadCount(res.data.data?.unreadCount || 0);
      }
    } catch {
      // Non-blocking notification fetch
    }
  }, []);

  useEffect(() => {
    const syncSession = async () => {
      if (!userData) {
        const fetched = await refreshUser();
        if (fetched) {
          fetchNotifications();
        }
      } else {
        fetchNotifications();
      }
    };
    syncSession();
  }, [userData, refreshUser, fetchNotifications]);

  useEffect(() => {
    setNotifOpen(false);
    setUserMenuOpen(false);
    setSidebarOpen(false);
  }, [location.pathname]);

  const markRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/api/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // ignore
      }
    }
    if (notif.link) {
      setNotifOpen(false);
      navigate(notif.link);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch("/api/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const config = menuConfig[role?.toLowerCase().replace("-", "_")] || { title: "Dashboard", items: [] };
  const displayName = userData?.name || userData?.fullName || "User";
  const profilePath = getProfilePathForRole(userData?.role || role);

  if (isLoading && !userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F8FA]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#C8102E]" />
          <p className="text-sm font-medium text-gray-500">Loading JeevanDaan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F8F8FA]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-white border-r border-gray-100 transition-all duration-300 flex flex-col shadow-sm lg:shadow-none ${
          sidebarCollapsed ? "w-20" : "w-64"
        } ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Brand header */}
        <div className="p-5 flex items-center justify-between border-b border-gray-100">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] flex items-center justify-center text-white shrink-0 shadow-sm shadow-red-900/20">
              <Droplet className="w-5 h-5 fill-current" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <h2 className="font-bold text-gray-900 tracking-tight text-base leading-tight truncate">
                  JeevanDaan
                </h2>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-gray-500 truncate">
                  जीवनदान • {config.title}
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {config.items.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? "bg-[#FFF1F2] text-[#C8102E] font-semibold shadow-xs"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                } ${sidebarCollapsed ? "justify-center px-2" : ""}`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-[#C8102E]" : "text-gray-400"}`} />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="hidden lg:flex px-4 py-2 border-t border-gray-100 justify-end">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* User preview & logout */}
        <div className="p-3 border-t border-gray-100">
          {!sidebarCollapsed && userData && (
            <Link
              to={profilePath}
              className="px-3 py-2 mb-2 rounded-lg bg-gray-50 hover:bg-gray-100/80 transition-colors flex items-center gap-2.5 min-w-0"
            >
              <div className="w-7 h-7 rounded-full bg-[#800D1B] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {displayName.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-gray-800 truncate">{displayName}</p>
                <p className="text-[11px] text-gray-500 capitalize truncate">
                  {userData.role?.replace("-", " ") || "Member"}
                </p>
              </div>
            </Link>
          )}
          <LogoutButton
            variant="sidebar"
            showLabel={!sidebarCollapsed}
            title={sidebarCollapsed ? "Logout" : undefined}
            ariaLabel="Sidebar Logout"
            className={sidebarCollapsed ? "justify-center px-2" : ""}
            onBeforeOpen={() => setSidebarOpen(false)}
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="bg-white border-b border-gray-100 h-16 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                Every Drop Can Save a Life.
              </span>
              <h1 className="text-sm font-semibold text-gray-800 leading-tight">
                {config.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setUserMenuOpen(false);
                  setNotifOpen((o) => !o);
                  if (!notifOpen) fetchNotifications();
                }}
                className="relative p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C8102E] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                      <span className="text-sm font-bold text-gray-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-xs font-semibold text-[#C8102E] hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-8">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            onClick={() => markRead(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                              !n.isRead ? "bg-red-50/40" : ""
                            }`}
                          >
                            <p className="text-xs font-bold text-gray-900">{n.title}</p>
                            <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-gray-400 mt-1">
                              {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setUserMenuOpen((o) => !o);
                }}
                aria-label="User account menu"
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-semibold text-gray-900 leading-tight">{displayName}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm shadow-red-900/20">
                  {displayName.charAt(0)}
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-gray-400 transition-transform duration-150 ${
                    userMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden py-1.5">
                    <div className="px-4 py-2.5 border-b border-gray-100">
                      <p className="text-sm font-bold text-gray-900 truncate">{displayName}</p>
                      <p className="text-xs text-gray-500 truncate">{userData?.email || ""}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-red-50 text-[#C8102E] text-[10px] font-bold uppercase tracking-wider">
                        {userData?.role?.replace("-", " ") || role?.replace("-", " ")}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate(profilePath);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors text-left"
                    >
                      <User className="w-4 h-4 text-gray-400" />
                      <span>My Profile</span>
                    </button>

                    <div className="border-t border-gray-100 mt-1 pt-1">
                      <LogoutButton
                        variant="menu"
                        ariaLabel="Account menu logout"
                        onBeforeOpen={() => setUserMenuOpen(false)}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 overflow-auto p-4 sm:p-6">
          <Outlet context={{ userData }} />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
