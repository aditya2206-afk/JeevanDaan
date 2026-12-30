import { toast } from "react-hot-toast";

export const AUTH_STORAGE_KEYS = [
  "token",
  "role",
  "user",
  "userData",
  "profile",
  "cachedUser",
  "authUser",
];

const AUTH_KEY_PREFIXES = ["jeevandaan_", "bbms_"];

export const AUTH_CLEARED_EVENT = "jeevandaan:auth-cleared";

export const decodeToken = () => {
  if (typeof localStorage === "undefined") return null;
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

export const isTokenValid = () => {
  const payload = decodeToken();
  if (!payload || !payload.exp) return false;
  return payload.exp > Date.now() / 1000;
};

export const getUserRole = () => {
  const payload = decodeToken();
  if (payload?.role) return payload.role;
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem("role") || null;
};

export const getDashboardPathForRole = (role) => {
  if (role === "donor") return "/donor";
  if (role === "hospital") return "/hospital";
  if (role === "blood-lab") return "/lab";
  if (role === "admin" || role === "superadmin") return "/admin";
  return "/";
};

export const getProfilePathForRole = (role) => {
  if (role === "donor") return "/donor/profile";
  if (role === "hospital") return "/hospital/profile";
  if (role === "blood-lab") return "/lab/profile";
  if (role === "admin" || role === "superadmin") return "/admin/profile";
  return "/";
};

/**
 * Clears all authentication tokens, cached user data, and session storage.
 * Emits a custom event so AuthContext and mounted listeners reset immediately.
 */
export const clearAuthSession = () => {
  if (typeof localStorage !== "undefined") {
    AUTH_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));

    // Remove any app-scoped cached keys without touching unrelated browser state
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && AUTH_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  }

  if (typeof sessionStorage !== "undefined") {
    sessionStorage.clear();
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CLEARED_EVENT));
  }
};

/**
 * Centralized reusable logout function.
 * Clears session data, invokes optional state reset callback, and redirects to /login.
 */
export const logoutUser = (
  navigate,
  {
    onReset,
    redirectTo = "/login",
    silent = false,
    message = "You have been logged out successfully.",
  } = {}
) => {
  clearAuthSession();

  if (typeof onReset === "function") {
    onReset();
  }

  if (!silent && message) {
    toast.success(message);
  }

  if (navigate) {
    navigate(redirectTo, { replace: true });
  } else if (typeof window !== "undefined") {
    window.location.replace(redirectTo);
  }
};

export const handleAuthError = (
  navigate,
  message = "Session expired. Please login again."
) => {
  clearAuthSession();
  if (message) toast.error(message);
  if (navigate) {
    navigate("/login", { replace: true });
  } else if (typeof window !== "undefined") {
    window.location.replace("/login");
  }
};

export const makeAuthenticatedRequest = async (url, options = {}, navigate) => {
  const token = localStorage.getItem("token");
  if (!token || !isTokenValid()) {
    handleAuthError(navigate);
    throw new Error("No valid authentication token found");
  }

  const defaultHeaders = {
    Authorization: `Bearer ${token}`,
  };
  if (!(options.body instanceof FormData)) {
    defaultHeaders["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    handleAuthError(navigate);
    throw new Error("Authentication failed");
  }

  return response;
};
