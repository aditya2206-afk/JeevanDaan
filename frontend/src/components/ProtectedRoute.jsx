import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  clearAuthSession,
  getDashboardPathForRole,
  getUserRole,
  isTokenValid,
} from "../utils/auth";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, role: contextRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const tokenValid = isTokenValid();
  const authorized = isAuthenticated && tokenValid;

  // Clear invalid session in an effect (never during render) and guard bfcache/back navigation
  useEffect(() => {
    const verifySession = () => {
      if (!isTokenValid()) {
        clearAuthSession();
        navigate("/login", { replace: true, state: { from: location.pathname } });
      }
    };

    if (!isLoading && !authorized) {
      clearAuthSession();
    }

    const handlePageShow = (event) => {
      if (event.persisted || !isTokenValid()) {
        verifySession();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("popstate", verifySession);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("popstate", verifySession);
    };
  }, [isLoading, authorized, location.pathname, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F8FA]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#C8102E]" />
          <p className="text-sm font-medium text-gray-500">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = contextRole || getUserRole();
    const isAllowed =
      allowedRoles.includes(role) ||
      (role === "superadmin" && allowedRoles.includes("admin"));

    if (!isAllowed) {
      const redirect = getDashboardPathForRole(role);
      return <Navigate to={redirect} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
