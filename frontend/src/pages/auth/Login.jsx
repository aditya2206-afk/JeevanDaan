import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Droplet,
  Lock,
  Mail,
  ShieldCheck,
  Building2,
  Heart,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle,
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

      <main className="flex-1 flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8">

          {/* Brand Header */}
          <div className="text-center space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-14 h-14 flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                <Droplet className="w-7 h-7 text-white fill-white" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-2xl font-bold tracking-tight text-gray-900 group-hover:text-[#C8102E] transition-colors">
                  Jeevan<span className="text-[#C8102E]">Daan</span>
                </span>
                <span className="text-[10px] tracking-wider uppercase font-semibold text-gray-500 -mt-1">
                  जीवनदान
                </span>
              </div>
            </Link>

            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
              <p className="text-gray-500 text-sm">
                Sign in to access your dashboard
              </p>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-8 space-y-6">

              {/* Error Alert */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3 animate-in fade-in duration-200">
                  <AlertCircle className="w-5 h-5 text-[#C8102E] flex-shrink-0 mt-0.5" />
                  <div className="text-sm leading-relaxed font-medium">{error}</div>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email Field */}
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-5 h-5" />
                    </div>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      autoComplete="email"
                      placeholder="Enter your email address"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      disabled={loading}
                      className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-[#C8102E] focus:border-transparent outline-none transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-300"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-5 h-5" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      name="password"
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      disabled={loading}
                      className="w-full pl-12 pr-14 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-[#C8102E] focus:border-transparent outline-none transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-[#800D1B] to-[#C8102E] hover:from-[#700B17] hover:to-[#B50E28] text-white font-semibold rounded-xl shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#C8102E] focus:ring-offset-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-400 font-medium">Or continue with</span>
                </div>
              </div>

              {/* Registration Links */}
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/register/donor"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 hover:text-[#C8102E] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#C8102E] focus:ring-offset-2"
                >
                  <Heart className="w-5 h-5" />
                  <span>Register as Donor</span>
                </Link>

                <Link
                  to="/register/facility"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 hover:text-[#C8102E] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#C8102E] focus:ring-offset-2"
                >
                  <Building2 className="w-5 h-5" />
                  <span>Register Facility</span>
                </Link>
              </div>

              {/* Security Note */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-center gap-2 text-xs text-gray-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>256-bit Encrypted SSL Session</span>
              </div>

            </div>
          </div>

          {/* Footer Note */}
          <p className="text-center text-xs text-gray-400">
            Need help? <Link to="/contact" className="text-[#C8102E] font-medium hover:underline">Contact Support</Link>
          </p>

        </div>
      </main>

      <Footer />
    </div>
  );
}