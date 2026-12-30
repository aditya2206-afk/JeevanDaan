import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/utils/api";
import {
  AUTH_CLEARED_EVENT,
  clearAuthSession,
  getUserRole,
  isTokenValid,
  logoutUser,
} from "@/utils/auth";
import { LogoutConfirmDialog } from "@/components/ui/LogoutConfirmDialog";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const requestIdRef = useRef(0);

  const [token, setToken] = useState(() =>
    isTokenValid() ? localStorage.getItem("token") : null
  );
  const [role, setRole] = useState(() => (isTokenValid() ? getUserRole() : null));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => isTokenValid());
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const resetAuthState = useCallback(() => {
    requestIdRef.current += 1;
    setToken(null);
    setRole(null);
    setUser(null);
    setIsLoading(false);
    setIsLogoutDialogOpen(false);
    setIsLoggingOut(false);
  }, []);

  const performLogout = useCallback(
    ({ silent = false, message, redirectTo = "/login" } = {}) => {
      setIsLoggingOut(true);
      logoutUser(navigate, {
        onReset: resetAuthState,
        redirectTo,
        silent,
        message,
      });
    },
    [navigate, resetAuthState]
  );

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem("token");
    if (!activeToken || !isTokenValid()) {
      clearAuthSession();
      resetAuthState();
      return null;
    }

    const currentRequestId = ++requestIdRef.current;
    setIsLoading(true);

    try {
      const res = await api.get("/api/auth/profile");
      // Ignore stale responses if the user logged out or switched accounts mid-flight
      if (currentRequestId !== requestIdRef.current) return null;
      if (localStorage.getItem("token") !== activeToken) return null;

      const profileUser = res.data?.data?.user || res.data?.user;
      if (!profileUser) {
        throw new Error("Profile missing");
      }

      const resolvedRole = profileUser.role || getUserRole();
      if (resolvedRole) {
        localStorage.setItem("role", resolvedRole);
      }

      setToken(activeToken);
      setRole(resolvedRole);
      setUser(profileUser);
      return profileUser;
    } catch {
      if (currentRequestId === requestIdRef.current) {
        performLogout({
          silent: true,
        });
      }
      return null;
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [performLogout, resetAuthState]);

  const login = useCallback(({ token: newToken, user: loginUser, role: explicitRole }) => {
    // Always wipe previous account's session & cached data before storing the new session
    clearAuthSession();
    requestIdRef.current += 1;

    const resolvedRole = explicitRole || loginUser?.role || null;
    localStorage.setItem("token", newToken);
    if (resolvedRole) {
      localStorage.setItem("role", resolvedRole);
    }

    setToken(newToken);
    setRole(resolvedRole);
    setUser(loginUser || null);
    setIsLoading(false);
    setIsLogoutDialogOpen(false);
    setIsLoggingOut(false);
  }, []);

  const updateUser = useCallback((updated) => {
    setUser((prev) => {
      if (!updated) return prev;
      const merged = prev ? { ...prev, ...updated } : { ...updated };
      if (!merged.name && merged.fullName) {
        merged.name = merged.fullName;
      }
      return merged;
    });
  }, []);

  const requestLogout = useCallback(() => {
    setIsLogoutDialogOpen(true);
  }, []);

  const cancelLogout = useCallback(() => {
    if (!isLoggingOut) {
      setIsLogoutDialogOpen(false);
    }
  }, [isLoggingOut]);

  const confirmLogout = useCallback(() => {
    performLogout();
  }, [performLogout]);

  // Initial session hydration
  useEffect(() => {
    if (isTokenValid()) {
      refreshUser();
    } else {
      if (localStorage.getItem("token") || localStorage.getItem("role")) {
        clearAuthSession();
      }
      setIsLoading(false);
    }
  }, [refreshUser]);

  // Listen for session clears outside AuthContext (e.g. axios 401 interceptor)
  useEffect(() => {
    const handleCleared = () => {
      // Only react when token is actually gone (avoids resetting during login()'s pre-wipe)
      if (!localStorage.getItem("token")) {
        resetAuthState();
      }
    };

    const handleStorage = (event) => {
      if (event.key === "token" || event.key === "role" || event.key === null) {
        if (!isTokenValid()) {
          resetAuthState();
        } else {
          const nextToken = localStorage.getItem("token");
          setToken(nextToken);
          setRole(getUserRole());
          setUser(null);
          refreshUser();
        }
      }
    };

    const handlePageShow = () => {
      if (!isTokenValid()) {
        if (localStorage.getItem("token") || localStorage.getItem("role")) {
          clearAuthSession();
        }
        resetAuthState();
      }
    };

    window.addEventListener(AUTH_CLEARED_EVENT, handleCleared);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener(AUTH_CLEARED_EVENT, handleCleared);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [refreshUser, resetAuthState]);

  const isAuthenticated = Boolean(token) && isTokenValid();

  const value = useMemo(
    () => ({
      user,
      role,
      token,
      isAuthenticated,
      isLoading,
      isLogoutDialogOpen,
      login,
      updateUser,
      refreshUser,
      requestLogout,
      cancelLogout,
      confirmLogout,
      performLogout,
    }),
    [
      user,
      role,
      token,
      isAuthenticated,
      isLoading,
      isLogoutDialogOpen,
      login,
      updateUser,
      refreshUser,
      requestLogout,
      cancelLogout,
      confirmLogout,
      performLogout,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <LogoutConfirmDialog
        isOpen={isLogoutDialogOpen}
        onConfirm={confirmLogout}
        onCancel={cancelLogout}
        isLoggingOut={isLoggingOut}
        userName={user?.name || user?.fullName}
      />
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
