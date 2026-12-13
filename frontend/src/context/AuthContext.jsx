import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function getRoleHomePath(role) {
  if (role === "admin") return "/admin";
  if (role === "manager") return "/manager";
  return "/dashboard";
}

function decodeToken(token) {
  try {
    const payloadSegment = token.split(".")[1];
    const normalized = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(normalized));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const claims = useMemo(() => (token ? decodeToken(token) : null), [token]);
  const isAuthenticated = Boolean(claims && claims.exp * 1000 > Date.now());
  const isAdmin = isAuthenticated && claims.role === "admin";
  const isManager = isAuthenticated && claims.role === "manager";

  useEffect(() => {
    if (token && !isAuthenticated) {
      localStorage.removeItem("token");
      setToken(null);
    }
  }, [token, isAuthenticated]);

  const login = async (
    email,
    password,
    accountType = "candidate",
    termsAccepted = false
  ) => {
    const { data } = await api.post("/auth/login", {
      email,
      password,
      account_type: accountType,
      terms_accepted: termsAccepted,
    });
    localStorage.setItem("token", data.access_token);
    setToken(data.access_token);
    return decodeToken(data.access_token);
  };

  const loginWithGoogle = async (credential) => {
    const { data } = await api.post("/auth/google", { credential });
    localStorage.setItem("token", data.access_token);
    setToken(data.access_token);
    return decodeToken(data.access_token);
  };

  const register = async (email, password, accountType) => {
    const { data } = await api.post("/auth/register", {
      email,
      password,
      account_type: accountType,
      terms_accepted: true,
    });
    if (data.manager_pending) {
      return { managerPending: true };
    }
    const claims = await login(email, password, "candidate", true);
    return { managerPending: false, homePath: getRoleHomePath(claims?.role) };
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  const value = {
    token,
    claims,
    isAuthenticated,
    isAdmin,
    isManager,
    login,
    loginWithGoogle,
    register,
    logout,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
