import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useLibrary } from "../hooks/useLibrary";
import { useShop } from "../hooks/useShop";

const LibraryContext = createContext<ReturnType<typeof useLibrary> | null>(
  null,
);

/** The only place that calls useLibrary(). Everything else uses useLibraryContext(). */
export function LibraryProvider({ children }: { children: ReactNode }) {
  // Buying a course changes this, which reloads the library so its video unlocks
  const { courses } = useShop();
  const ownedKeys = courses.map((c) => c.key).join(",");

  return (
    <LibraryContext.Provider value={useLibrary(ownedKeys)}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibraryContext() {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibraryContext must be used inside <LibraryProvider>");
  }
  return ctx;
}
