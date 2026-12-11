import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, adminOnly = false, managerOnly = false }) {
  const { isAuthenticated, isAdmin, isManager } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }
  if (managerOnly && !isAdmin && !isManager) {
    return <Navigate to="/" replace />;
  }
  return children;
}
