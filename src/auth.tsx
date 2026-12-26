import { createContext, useContext, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { api, tokenStore } from "./lib/api";

interface AuthCtx {
  authed: boolean;
  setAuthed: (v: boolean) => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<boolean>(!!tokenStore.get());
  const logout = () => {
    const token = tokenStore.get();      // already gone after a 401
    tokenStore.clear();
    if (token) api.logout(token).catch(() => {});
    setAuthed(false);
  };
  return <Ctx.Provider value={{ authed, setAuthed, logout }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { authed } = useAuth();
  if (!authed) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
