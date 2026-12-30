import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Droplet,
  Lock,
  Mail,
  ShieldCheck,
  Building2,
  Heart,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { useAuth } from "../../context/AuthContext";
import { getDashboardPathForRole } from "../../utils/auth";

export default function Login() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login, isAuthenticated, role: activeRole } = useAuth();

  useEffect(() => {
    if (isAuthenticated && activeRole) {
      const target = getDashboardPathForRole(activeRole);
      if (target !== "/") {
        navigate(target, { replace: true });
      }
    }
  }, [isAuthenticated, activeRole, navigate]);

  const demoAccounts = [
    { role: "Admin", email: "admin@jeevandaan.demo", pass: "Admin@123456", icon: ShieldCheck, color: "text-purple-600 bg-purple-50" },
    { role: "Donor", email: "donor@jeevandaan.demo", pass: "Donor@123456", icon: Heart, color: "text-[#C8102E] bg-red-50" },
    { role: "Hospital", email: "hospital@jeevandaan.demo", pass: "Hospital@123456", icon: Building2, color: "text-blue-600 bg-blue-50" },
    { role: "Blood Lab", email: "bloodlab@jeevandaan.demo", pass: "BloodLab@123456", icon: Droplet, color: "text-amber-600 bg-amber-50" },
  ];

  const handleFillDemo = (acc) => {
    setFormData({ email: acc.email, password: acc.pass });
    if (error) setError("");
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!formData.email || !formData.password) {
      setError("Please enter both email and password.");
      setLoading(false);
      return;
    }

    try {
      // Use relative path to go through Vite proxy in development
      const apiUrl = "/api/auth/login";
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      let data = {};
      const contentType = res.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        data = await res.json();
      } else if (!res.ok) {
        data = { message: `Server error (${res.status})` };
      }

      if (!res.ok) {
        // Handle error response structure: { success: false, message: "...", data: {} }
        const errorMessage = data.data?.message || data.message || "Invalid credentials provided.";
        if (errorMessage?.includes("awaiting admin approval")) {
          setError("Your facility account is awaiting administrator approval. You will receive access once verified.");
          return;
        }
        if (errorMessage?.includes("rejected")) {
          setError("Your facility registration application was not approved by administration.");
          return;
        }
        throw new Error(errorMessage);
      }

      // Response structure: { success: true, message: "...", data: { token, user, redirect } }
      const responseData = data.data || data;
      const role = responseData.user?.role || "unknown";
      login({
        token: responseData.token,
        user: responseData.user,
        role,
      });

      const targetPath =
        responseData.redirect || getDashboardPathForRole(role);

      navigate(targetPath, { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8FA] text-[#202124] flex flex-col pt-16">
      <Header />

      <main className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-xl space-y-6">

          {/* Card Wrapper */}
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden">
            {/* Header Strip */}
            <div className="bg-gradient-to-r from-[#800D1B] via-[#9B1123] to-[#C8102E] p-8 text-white text-center relative">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 mb-3 shadow-inner">
                <Droplet className="w-7 h-7 text-white fill-white" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">Portal Authentication</h1>
              <p className="text-xs text-red-100/90 mt-1">
                Access your Donor, Hospital, Blood Lab, or Admin Portal
              </p>
            </div>

            <div className="p-8 space-y-6">

              {/* Demo Account Quick-Fill Palette */}
              <div className="bg-[#F8F8FA] rounded-2xl p-4 border border-gray-200/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-2.5">
                  <Sparkles className="w-4 h-4 text-[#C8102E]" />
                  <span>Quick Demo Account Helper</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {demoAccounts.map((acc) => {
                    const Icon = acc.icon;
                    return (
                      <button
                        key={acc.role}
                        type="button"
                        onClick={() => handleFillDemo(acc)}
                        className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white border border-gray-200 hover:border-[#C8102E] hover:shadow-xs transition-all text-center group"
                      >
                        <div className={`w-7 h-7 rounded-lg ${acc.color} flex items-center justify-center mb-1 group-hover:scale-105 transition-transform`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-gray-900">{acc.role}</span>
                        <span className="text-[10px] text-gray-500 truncate w-full mt-0.5">Fill Credentials</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Error Alert Banner */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-start gap-3 animate-in fade-in duration-200">
                  <AlertCircle className="w-5 h-5 text-[#C8102E] flex-shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed font-medium">{error}</div>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      name="email"
                      placeholder="e.g. donor@jeevandaan.demo"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      disabled={loading}
                      className="w-full pl-10 pr-4 py-3 bg-[#F8F8FA] border border-gray-200 rounded-xl text-sm font-medium text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#C8102E] focus:border-transparent outline-none transition disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                      Password
                    </label>
                    <span className="text-xs text-gray-400">Minimum 6 characters</span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="••••••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      disabled={loading}
                      className="w-full pl-10 pr-10 py-3 bg-[#F8F8FA] border border-gray-200 rounded-xl text-sm font-medium text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#C8102E] focus:border-transparent outline-none transition disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-[#800D1B] to-[#C8102E] hover:from-[#700B17] hover:to-[#B50E28] text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Security Reassurance */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>256-bit Encrypted SSL Session</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link to="/register/donor" className="text-[#C8102E] font-bold hover:underline">
                    New Donor? Register
                  </Link>
                </div>
              </div>

            </div>
          </div>

          {/* Facility Register CTA */}
          <div className="text-center text-xs text-gray-500">
            Representing a Hospital or Blood Testing Facility?{" "}
            <Link to="/register/facility" className="text-[#C8102E] font-bold hover:underline">
              Submit Registration for Admin Approval &rarr;
            </Link>
          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}