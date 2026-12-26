"use client";

import { createContext, useContext, type ReactNode } from "react";

/* Hides what only the gym's owner may do. The server refuses it as well (ownerOnly in lib/actions.ts); this only tidies the screen. */

const Owner = createContext(false);

export function OwnerProvider({ owner, children }: { owner: boolean; children: ReactNode }) {
  return <Owner.Provider value={owner}>{children}</Owner.Provider>;
}

export function OwnerOnly({ children }: { children: ReactNode }) {
  return useContext(Owner) ? <>{children}</> : null;
}
