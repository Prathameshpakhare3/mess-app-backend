import { createContext, useContext, useMemo, useState } from "react";
import { SESSION_KEY } from "../api/client";

const AuthContext = createContext(null);

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  function signIn(role, payload) {
    const next = {
      token: payload.token,
      role,
      profile: role === "admin" ? payload.admin : payload.user,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setSession(next);
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }

  function updateProfile(profile) {
    setSession((current) => {
      if (!current) return current;
      const next = { ...current, profile: { ...current.profile, ...profile } };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      return next;
    });
  }

  const value = useMemo(() => ({
    session,
    role: session?.role || null,
    profile: session?.profile || null,
    isAuthenticated: Boolean(session?.token),
    signIn,
    signOut,
    updateProfile,
  }), [session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}