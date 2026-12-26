"use client";

import { createContext, useContext } from "react";
import type { Session } from "@/lib/types";

const SessionContext = createContext<Session | null>(null);
export const SessionProvider = SessionContext.Provider;

export function useSession(): Session & { can: (permission: string) => boolean } {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession outside SessionProvider");
  return { ...session, can: (permission) => session.permissions.includes(permission) };
}
