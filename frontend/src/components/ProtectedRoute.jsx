import { Navigate, useLocation } from "react-router-dom";
import { getRoleHomePath, useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  adminOnly = false,
  managerOnly = false,
  candidateOnly = false,
}) {
  const { isAuthenticated, isAdmin, isManager, claims } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to={getRoleHomePath(claims?.role)} replace />;
  }
  if (managerOnly && !isAdmin && !isManager) {
    return <Navigate to={getRoleHomePath(claims?.role)} replace />;
  }
  if (candidateOnly && (isAdmin || isManager)) {
    return <Navigate to={getRoleHomePath(claims?.role)} replace />;
  }
  return children;
}
