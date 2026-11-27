import axios from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "@/auth/tokenStore";

const API_URL = import.meta.env.VITE_API_URL;

// Auth routes must never trigger the refresh-and-retry logic
const AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // sends the httpOnly refresh cookie
});

// Called when the session cannot be recovered (set by AuthProvider)
let authFailureHandler = null;
export const setAuthFailureHandler = (fn) => {
  authFailureHandler = fn;
};

// Only ONE refresh request may be in flight at a time. The backend rotates
// refresh tokens, so using the same one twice would log the user out everywhere.
let refreshPromise = null;

export const refreshSession = () => {
  if (!refreshPromise) {
    // Plain axios (not `api`) so this call can't trigger the interceptor below
    refreshPromise = axios
      .post(`${API_URL}/auth/refresh`, null, { withCredentials: true })
      .then((res) => {
        setAccessToken(res.data.accessToken);
        return res.data; // { accessToken, user }
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthRoute = AUTH_PATHS.some((p) => original?.url?.includes(p));

    if (status !== 401 || !original || original._retry || isAuthRoute) {
      return Promise.reject(error);
    }

    original._retry = true; // retry each request at most once

    try {
      await refreshSession();
      original.headers.Authorization = `Bearer ${getAccessToken()}`;
      return api(original);
    } catch {
      clearAccessToken();
      if (authFailureHandler) authFailureHandler();
      return Promise.reject(error);
    }
  }
);

export default api;