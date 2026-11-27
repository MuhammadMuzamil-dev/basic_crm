import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import { setAccessToken, clearAccessToken } from "./tokenStore";
import { refreshSession, setAuthFailureHandler } from "@/api/client";
import {
  loginRequest,
  registerRequest,
  logoutRequest,
  getMeRequest,
} from "@/api/auth.api";
import { queryClient } from "@/lib/queryClient";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore the session on app start using the refresh cookie
  useEffect(() => {
    let ignore = false;

    refreshSession()
      .then((data) => {
        if (!ignore) setUser(data.user);
      })
      .catch(() => {
        if (!ignore) setUser(null);
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // If a token refresh fails mid-session, sign the user out locally
  useEffect(() => {
    setAuthFailureHandler(() => {
      clearAccessToken();
      queryClient.clear();
      setUser(null);
    });
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginRequest(credentials);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const data = await registerRequest(details);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // even if the request fails, sign out locally
    } finally {
      clearAccessToken();
      queryClient.clear();
      setUser(null);
    }
  }, []);

  // Re-reads the user from the server (used by the pending-approval screen)
  const refreshUser = useCallback(async () => {
    const data = await getMeRequest();
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      isAdmin: user?.role === "admin",
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
