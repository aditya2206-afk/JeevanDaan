import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { Shield, Mail, Calendar, CheckCircle2, Clock, User } from "lucide-react";
import { StatusBadge, DashboardSkeleton, LogoutButton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/api";

const AdminProfile = () => {
  const { user: authUser, updateUser } = useAuth();
  const [admin, setAdmin] = useState(authUser || null);
  const [loading, setLoading] = useState(!authUser);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/auth/profile");
      const user = res.data?.data?.user || res.data?.user;
      if (user) {
        setAdmin(user);
        updateUser(user);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load admin profile");
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (loading && !admin) return <DashboardSkeleton />;

  if (!admin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center max-w-sm shadow-xs space-y-4">
          <Shield className="w-12 h-12 text-[#C8102E] mx-auto" />
          <h3 className="font-bold text-gray-900">Unable to load admin profile</h3>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={fetchProfile}
              className="bg-[#C8102E] text-white px-5 py-2 rounded-xl text-sm font-semibold"
            >
              Retry
            </button>
            <LogoutButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white flex items-center justify-center font-bold text-xl uppercase shadow-md shadow-red-900/20">
            {(admin.name || "A").charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900">{admin.name}</h1>
              <StatusBadge
                text={admin.role === "superadmin" ? "Super Admin" : "Administrator"}
                tone="primary"
                size="small"
              />
            </div>
            <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
              <Mail className="w-4 h-4 text-[#C8102E]" />
              <span>{admin.email}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LogoutButton ariaLabel="Profile Logout" />
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <User className="w-5 h-5 text-[#C8102E]" />
            Account Information
          </h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <span className="text-gray-500">Full Name</span>
              <span className="font-semibold text-gray-900">{admin.name}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <span className="text-gray-500">Email Address</span>
              <span className="font-semibold text-gray-900">{admin.email}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <span className="text-gray-500">Access Role</span>
              <span className="font-semibold text-gray-900 capitalize">{admin.role}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-500">Account Status</span>
              <StatusBadge
                text={admin.isActive === false ? "Inactive" : "Active"}
                tone={admin.isActive === false ? "critical" : "success"}
                size="small"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#C8102E]" />
            Session & Security
          </h2>

          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50">
              <Clock className="w-4 h-4 text-[#C8102E] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-gray-500 font-medium">Last Login</p>
                <p className="font-semibold text-gray-900 mt-0.5">
                  {admin.lastLogin ? new Date(admin.lastLogin).toLocaleString() : "Current session"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50">
              <Calendar className="w-4 h-4 text-[#C8102E] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-gray-500 font-medium">Member Since</p>
                <p className="font-semibold text-gray-900 mt-0.5">
                  {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-emerald-800">Full Administrative Access</p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Manage facility verifications, donor records, blood inventory, and donation drives.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-500">Finished your administrative session?</span>
            <LogoutButton variant="solid" ariaLabel="Session Logout" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfile;
