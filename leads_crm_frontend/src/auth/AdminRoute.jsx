import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./useAuth";

// Use inside <ProtectedRoute>, so a logged-in user always exists here
export default function AdminRoute() {
  const { isAdmin } = useAuth();

  if (!isAdmin) return <Navigate to="/leads" replace />;
  return <Outlet />;
}
