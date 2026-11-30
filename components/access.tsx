"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/view";

export type AccessState = {
  ready: boolean;
  role: "admin" | "viewer";
  canWrite: boolean;
  authConfigured: boolean;
  storage: "memory" | "postgres";
};

const fallback: AccessState = {
  ready: false,
  role: "viewer",
  canWrite: false,
  authConfigured: false,
  storage: "memory",
};

const AccessContext = createContext<AccessState>(fallback);

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const [access, setAccess] = useState<AccessState>(fallback);

  useEffect(() => {
    api<Omit<AccessState, "ready">>("/api/auth/session")
      .then((session) => setAccess({ ...session, ready: true }))
      .catch(() => setAccess({ ...fallback, ready: true }));
  }, []);

  return <AccessContext.Provider value={access}>{children}</AccessContext.Provider>;
}

export function useAccess() {
  return useContext(AccessContext);
}
