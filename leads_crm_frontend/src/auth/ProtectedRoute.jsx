import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import PendingApprovalPage from "@/features/auth/PendingApproval";

export default function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Signed up but not approved yet: show the waiting screen instead of the app
  if (user.isApproved === false) return <PendingApprovalPage />;

  return <Outlet />;
}
